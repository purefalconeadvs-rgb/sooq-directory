"""Offline administration. Never expose this module over HTTP."""
import argparse,sqlite3,getpass,secrets,os,smtplib,json
from pathlib import Path
from email.message import EmailMessage
import server as s
p=argparse.ArgumentParser();p.add_argument('action',choices=['backup','restore','rotate-owner','mail']);p.add_argument('--file');args=p.parse_args();s.init()
if args.action=='backup':
 if not args.file: p.error('--file required')
 with s.conn() as src,sqlite3.connect(args.file) as dest:src.backup(dest)
 print('Database backup complete. Back up data/media separately while server is stopped.')
elif args.action=='restore':
 if not args.file:p.error('--file required')
 if input('Stop server first. Type RESTORE: ')!='RESTORE':raise SystemExit('Cancelled')
 with sqlite3.connect(args.file) as src,s.conn() as dest:
  if src.execute('pragma integrity_check').fetchone()[0]!='ok':raise SystemExit('Invalid backup')
  src.backup(dest)
 print('Restored. Restart server. Media must match this snapshot.')
elif args.action=='rotate-owner':
 pw=getpass.getpass('New owner password (12+): ')
 if len(pw)<12 or pw!=getpass.getpass('Confirm: '):raise SystemExit('Invalid password')
 factor=secrets.token_urlsafe(24)
 with s.conn() as c:c.execute("update users set pw=? where role='owner'",(s.password(pw),));c.execute("delete from sessions where uid in (select id from users where role='owner')")
 (s.DATA/'owner-factor').write_text(s.digest(factor));(s.DATA/'owner-factor').chmod(0o600);(s.DATA/'owner-access.txt').write_text('Credentials rotated. Store new password privately.\nSecond factor: '+factor);(s.DATA/'owner-access.txt').chmod(0o600);print('Rotated. Second factor saved locally in data/owner-access.txt')
else:
 # Explicit operator invocation. No external message is sent unless SMTP is configured and this command is run.
 host=os.environ.get('SMTP_HOST');sender=os.environ.get('SMTP_FROM')
 if not host or not sender:raise SystemExit('Local preview only. Configure SMTP_HOST / SMTP_FROM / SMTP_USER / SMTP_PASSWORD before retrying.')
 with s.conn() as c:
  rows=c.execute("select o.*,u.email from outbox o join users u on u.id=o.uid where o.status in ('local_preview','retry') and o.attempts<5").fetchall()
  for r in rows:
   try:
    msg=EmailMessage();msg['Subject']=r['subject'];msg['From']=sender;msg['To']=r['email'];msg['Message-ID']=f'<souq-{r["id"]}@{sender.split("@")[-1]}>';msg.set_content(r['body'])
    with smtplib.SMTP_SSL(host,int(os.environ.get('SMTP_PORT','465')),timeout=20) as smtp:
     if os.environ.get('SMTP_USER'):smtp.login(os.environ['SMTP_USER'],os.environ['SMTP_PASSWORD'])
     smtp.send_message(msg)
    c.execute("update outbox set status='sent',attempts=attempts+1 where id=?",(r['id'],))
   except Exception:c.execute("update outbox set status='retry',attempts=attempts+1 where id=?",(r['id'],))
  print('Outbox processed. Failed items retain retry state; maximum five attempts. Delivery is at least once, not exactly once.')
