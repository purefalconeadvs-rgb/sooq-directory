#!/usr/bin/env python3
import os,json,sqlite3,secrets,hashlib,hmac,time,re,base64,io,sys,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from urllib.parse import urlparse,parse_qs
from PIL import Image,ImageOps
ROOT=Path(__file__).parent; DATA=Path(os.environ.get('SOUQ_DATA',ROOT/'data')); DATA.mkdir(exist_ok=True); (DATA/'media').mkdir(exist_ok=True)
DB=DATA/'souq.sqlite'; LOCK=threading.RLock(); PORT=int(os.environ.get('PORT','8765')); BASE=f'http://127.0.0.1:{PORT}'
COUNTRIES={'AE':'الإمارات','SA':'السعودية','QA':'قطر','KW':'الكويت','BH':'البحرين','OM':'عُمان'}
CATS=['عبايات','فساتين','مستحضرات تجميل','عقارات','سيارات','أخرى']
POLICY='يحظر التبغ والتدخين ومستلزماته والإلكتروني والكحول والأسلحة والذخائر والأسلحة البيضاء والأدوات الحادة وأي نشاط مخالف للقوانين ذات الصلة. يلزم امتلاك حقوق الصور واحترام الخصوصية وعدم نشر هويات أو بيانات دفع أو محادثات خاصة. التواصل والبيع والتوصيل مباشرة مع التاجر. التسجيل والإدراج مجانيان عند الإطلاق. دولة الإدراج حسب رمز واتساب ولا تثبت الجنسية أو الإقامة. البريد خاص. تحفظ بيانات الحساب والمراجعة لأغراض التشغيل. هذه نصوص تجربة تحتاج مراجعة قانونية قبل الإطلاق.'
def conn():
 c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c
def now(): return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
def digest(s): return hashlib.sha256(s.encode()).hexdigest()
def password(p,s=None):
 s=s or secrets.token_hex(16); return s+':'+hashlib.scrypt(p.encode(),salt=s.encode(),n=16384,r=8,p=1).hex()
def phone(p):
 p=re.sub(r'[\s()-]','',str(p)); patterns=[('971',r'5[024568]\d{7}','AE'),('966',r'5\d{8}','SA'),('974',r'[3567]\d{7}','QA'),('965',r'[569]\d{7}','KW'),('973',r'[36]\d{7}','BH'),('968',r'[79]\d{7}','OM')]
 for pre,pat,c in patterns:
  if re.fullmatch(r'\+'+pre+pat,p): return p,c
 raise ValueError('أدخل رقم جوال خليجي صحيحاً بالصيغة الدولية')
def audit(c,uid,action,target,reason=''): c.execute('insert into audit(actor,action,target,reason,created) values(?,?,?,?,?)',(uid,action,str(target),reason,now()))
def mail(c,uid,subject,body): c.execute('insert into outbox(uid,subject,body,created) values(?,?,?,?)',(uid,subject,body,now()))
def token(c,uid,kind):
 t=secrets.token_urlsafe(32); c.execute('insert into tokens values(?,?,?,?,?)',(digest(t),uid,kind,time.time()+1800,0)); mail(c,uid,'تأكيد البريد' if kind=='verify' else 'استعادة الحساب',BASE+'/#'+kind+'?token='+t); return t
SCHEMA='''
create table if not exists users(id integer primary key,email text unique,pw text,role text default 'merchant',verified integer default 0,status text default 'active',phone text,created text);
create table if not exists sessions(hash text primary key,uid integer,csrf text,expires real);
create table if not exists tokens(hash text primary key,uid integer,kind text,expires real,used integer);
create table if not exists profiles(id integer primary key,uid integer unique,visibility text default 'unpublished',published integer,version integer default 1,deleted_at real);
create table if not exists revisions(id integer primary key,pid integer,data text,status text default 'draft',version integer default 1,reason text default '',created text,submitted text,consents text);
create table if not exists media(id text primary key,uid integer);
create table if not exists reports(id integer primary key,pid integer,reason text,details text,contact text,status text default 'new',note text default '',created text);
create table if not exists audit(id integer primary key,actor integer,action text,target text,reason text,created text);
create table if not exists outbox(id integer primary key,uid integer,subject text,body text,status text default 'local_preview',attempts integer default 0,created text);
create table if not exists policies(id integer primary key,version text unique,body text,created text);
create table if not exists categories(name text primary key,active integer default 1);
'''
def init(seed=True):
 with conn() as c:
  c.executescript(SCHEMA)
  c.execute('insert or ignore into policies(version,body,created) values(?,?,?)',('1.0',POLICY,now()))
  for cat in CATS:c.execute('insert or ignore into categories(name) values(?)',(cat,))
  if seed and not c.execute('select 1 from users').fetchone():
   ownerpass=secrets.token_urlsafe(16); otp=secrets.token_hex(12)
   c.execute('insert into users(email,pw,role,verified,created) values(?,?,?,?,?)',('owner@local.test',password(ownerpass),'owner',1,now()))
   (DATA/'owner-access.txt').write_text('LOCAL ONLY\nowner@local.test\nPassword: '+ownerpass+'\nSecond factor: '+otp+'\n'); os.chmod(DATA/'owner-access.txt',0o600); (DATA/'owner-factor').write_text(digest(otp)); os.chmod(DATA/'owner-factor',0o600)
   names=['عبايات الندى','دار الفساتين','لمسة جمال','دار العقار','عالم السيارات','بيت العطور']; assets=['abaya','dress','beauty','villa','car','perfume']; codes=['AE','SA','QA','KW','BH','OM']; nums=['+971501234567','+966501234567','+97455123456','+96555123456','+97336123456','+96892123456']
   for i,name in enumerate(names):
    uid=c.execute('insert into users(email,pw,verified,phone,created) values(?,?,?,?,?)',(f'demo{i}@local.test',password(secrets.token_urlsafe(24)),1,nums[i],now())).lastrowid
    pid=c.execute('insert into profiles(uid,visibility) values(?,?)',(uid,'active')).lastrowid
    d=dict(name=name,merchant='تاجر تجريبي',description='مشروع خليجي تمثيلي للتجربة، يقدم خيارات مميزة وعناية بالتفاصيل. جميع الأسماء والصور والبيانات لأغراض العرض المحلي.',phone=nums[i],country=codes[i],category=CATS[i],delivery_mode='selected',delivery=[codes[i],'QA'] if codes[i]!='QA' else ['QA'],avatar='/assets/avatar.jpg',image='/assets/'+assets[i]+'.jpg',links={})
    rid=c.execute('insert into revisions(pid,data,status,created,submitted,consents) values(?,?,?,?,?,?)',(pid,json.dumps(d),'approved',now(),now(),json.dumps({'version':'1.0','time':now(),'demo':True}))).lastrowid; c.execute('update profiles set published=? where id=?',(rid,pid))
LIMIT={}
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a): pass
 def reply(self,obj,status=200):
  b=json.dumps(obj,ensure_ascii=False).encode(); self.send_response(status); self.headers_common('application/json'); self.end_headers(); self.wfile.write(b)
 def headers_common(self,typ):
  self.send_header('Content-Type',typ); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Referrer-Policy','no-referrer'); self.send_header('X-Frame-Options','DENY'); self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 def session(self,c):
  cookie=self.headers.get('Cookie',''); m=re.search(r'souq=([^;]+)',cookie)
  if not m:return None
  row=c.execute('select u.*,s.csrf from sessions s join users u on u.id=s.uid where s.hash=? and expires>? and u.status=?',(digest(m[1]),time.time(),'active')).fetchone(); return dict(row) if row else None
 def require(self,role=None):
  if not self.user or (role and self.user['role']!=role):raise PermissionError('غير مصرح')
 def do_GET(self):self.run(False)
 def do_POST(self):self.run(True)
 def run(self,post):
  try:
   p=urlparse(self.path); self.pathonly=p.path
   with LOCK,conn() as c:
    self.user=self.session(c)
    if post:
     key=(self.client_address[0],p.path); t=time.time(); LIMIT[key]=[x for x in LIMIT.get(key,[]) if x>t-60]
     if len(LIMIT[key])>=30:return self.reply({'error':'طلبات كثيرة، حاول بعد دقيقة'},429)
     LIMIT[key].append(t)
     origin=self.headers.get('Origin')
     if origin and origin!=BASE:raise PermissionError('مصدر غير مسموح')
     if self.user and self.headers.get('X-CSRF')!=self.user['csrf']:raise PermissionError('أعد تحميل الصفحة')
     size=int(self.headers.get('Content-Length',0))
     if size>8*1024*1024:raise ValueError('الملف كبير')
     b=json.loads(self.rfile.read(size) or '{}'); result=self.api(c,p.path,b,True)
    elif p.path.startswith('/api/'):result=self.api(c,p.path,parse_qs(p.query),False)
    else:return self.static(c,p.path)
    self.reply(result)
  except PermissionError as e:self.reply({'error':str(e)},403)
  except (ValueError,KeyError,TypeError,json.JSONDecodeError) as e:self.reply({'error':str(e)},400)
  except sqlite3.IntegrityError:self.reply({'error':'البيانات غير متاحة أو مستخدمة مسبقاً'},409)
  except Exception as e:
   print(type(e).__name__,str(e),file=sys.stderr); self.reply({'error':'تعذر تنفيذ العملية'},500)
 def api(self,c,path,b,post):
  uid=self.user['id'] if self.user else None
  if path=='/api/bootstrap':return dict(user={k:self.user[k] for k in ['id','email','role','verified','phone','csrf']} if self.user else None,countries=COUNTRIES,categories=[r[0] for r in c.execute('select name from categories where active=1')],policy=dict(c.execute('select * from policies order by id desc limit 1').fetchone()),local=True)
  if path=='/api/phone':
   n,country=phone(b['phone']);return dict(phone=n,country=country)
  if path=='/api/public':
   rows=[]
   for r in c.execute("select p.id,r.data from profiles p join revisions r on r.id=p.published where p.visibility='active'"):
    d=json.loads(r['data']);d['id']=r['id'];rows.append(d)
   return rows
  if path=='/api/signup' and post:
   email=str(b['email']).strip().lower(); pw=b['password']; n,country=phone(b['phone'])
   if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email) or len(email)>254:raise ValueError('بريد غير صحيح')
   if len(pw)<12 or len(pw)>128:raise ValueError('كلمة المرور من 12 إلى 128 حرفاً')
   if pw!=b.get('confirm'):raise ValueError('تأكيد كلمة المرور غير مطابق')
   u=c.execute('insert into users(email,pw,phone,created) values(?,?,?,?)',(email,password(pw),n,now())).lastrowid;c.execute('insert into profiles(uid) values(?)',(u,));token(c,u,'verify'); return {'ok':True}
  if path=='/api/login' and post:
   u=c.execute('select * from users where email=? and status=?',(str(b['email']).lower().strip(),'active')).fetchone()
   if not u or not hmac.compare_digest(u['pw'],password(b['password'],u['pw'].split(':')[0])):raise ValueError('بيانات الدخول غير صحيحة')
   if u['role']=='owner' and not hmac.compare_digest(digest(b.get('factor','')), (DATA/'owner-factor').read_text()):raise ValueError('رمز المالك الإضافي غير صحيح')
   t=secrets.token_urlsafe(32);csrf=secrets.token_urlsafe(24); c.execute('insert into sessions values(?,?,?,?)',(digest(t),u['id'],csrf,time.time()+28800)); c.commit(); self.send_response(200);self.headers_common('application/json');self.send_header('Set-Cookie',f'souq={t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800');self.end_headers();self.wfile.write(b'{"ok":true}'); return_handled=True
   return {'ok':True,'_sent':True}
  if path=='/api/logout' and post:
   self.require();c.execute('delete from sessions where uid=?',(uid,));return {'ok':True}
  if path in ['/api/verify','/api/reset'] and post:
   kind=path.split('/')[-1];r=c.execute('select * from tokens where hash=? and kind=? and used=0 and expires>?',(digest(b['token']),kind,time.time())).fetchone()
   if not r:raise ValueError('الرابط منتهي أو مستخدم')
   if kind=='verify':c.execute('update users set verified=1 where id=?',(r['uid'],))
   else:
    if len(b['password'])<12:raise ValueError('كلمة المرور قصيرة')
    c.execute('update users set pw=? where id=?',(password(b['password']),r['uid']));c.execute('delete from sessions where uid=?',(r['uid'],))
   c.execute('update tokens set used=1 where hash=?',(r['hash'],));return {'ok':True}
  if path=='/api/forgot' and post:
   r=c.execute('select id from users where email=?',(str(b['email']).lower().strip(),)).fetchone()
   if r:token(c,r[0],'reset')
   return {'ok':True}
  if path=='/api/local-mail':
   # Local development inbox is intentionally owner-only, never public.
   self.require('owner');return [dict(r) for r in c.execute('select o.*,u.email from outbox o join users u on u.id=o.uid order by o.id desc')]
  if path=='/api/account' and post:
   self.require();current=b.get('current','');pw=b.get('password','')
   if not hmac.compare_digest(self.user['pw'],password(current,self.user['pw'].split(':')[0])):raise ValueError('كلمة المرور الحالية غير صحيحة')
   if self.user['role']=='owner' and not hmac.compare_digest(digest(b.get('factor','')), (DATA/'owner-factor').read_text()):raise ValueError('عامل المالك غير صحيح')
   if not 12<=len(pw)<=128 or pw!=b.get('confirm'):raise ValueError('كلمة المرور غير مطابقة أو أقصر من 12 حرفاً')
   c.execute('update users set pw=? where id=?',(password(pw),uid));c.execute('delete from sessions where uid=?',(uid,));audit(c,uid,'password_changed',uid);return {'ok':True}
  if path=='/api/me':
   self.require();p=c.execute('select * from profiles where uid=?',(uid,)).fetchone(); revs=[dict(r) for r in c.execute('select * from revisions where pid=? order by id desc',(p['id'],))] if p else []
   return dict(profile=dict(p) if p else None,revisions=revs,notifications=[dict(r) for r in c.execute('select subject,body,created from outbox where uid=? order by id desc',(uid,))])
  if path=='/api/upload' and post:
   self.require(); raw=base64.b64decode(b['data'].split(',')[-1],validate=True)
   if len(raw)>5*1024*1024:raise ValueError('الحد 5 ميغابايت')
   try:
    im=Image.open(io.BytesIO(raw))
    if im.format not in ['JPEG','PNG','WEBP'] or min(im.size)<150 or max(im.size)>10000 or im.width*im.height>25000000:raise ValueError()
    im=ImageOps.exif_transpose(im).convert('RGB');im.thumbnail((1800,1800));ident=secrets.token_hex(20);im.save(DATA/'media'/f'{ident}.jpg',quality=88)
   except Exception:raise ValueError('صورة غير مقبولة، استخدم JPG أو PNG أو WebP بأبعاد مناسبة')
   c.execute('insert into media values(?,?)',(ident,uid));return {'url':'/media/'+ident+'.jpg'}
  if path=='/api/save' and post:
   self.require('merchant');p=c.execute('select * from profiles where uid=?',(uid,)).fetchone()
   if p['visibility'] in ['suspended','deleted','purged']:raise PermissionError('الملف غير متاح للتعديل')
   if c.execute("select 1 from revisions where pid=? and status='pending'",(p['id'],)).fetchone():raise ValueError('لديك نسخة قيد المراجعة')
   d=self.validate(c,b['data'],False);r=c.execute("select * from revisions where pid=? and status='draft' order by id desc limit 1",(p['id'],)).fetchone()
   if r:
    if b.get('version')!=r['version']:raise ValueError('تغيرت المسودة، أعد التحميل')
    c.execute('update revisions set data=?,version=version+1 where id=?',(json.dumps(d),r['id']));rid=r['id']
   else:rid=c.execute('insert into revisions(pid,data,created) values(?,?,?)',(p['id'],json.dumps(d),now())).lastrowid
   return {'id':rid}
  if path=='/api/submit' and post:
   self.require('merchant')
   if not self.user['verified']:raise ValueError('أكد بريدك أولاً')
   r=c.execute('select r.*,p.uid,p.visibility from revisions r join profiles p on p.id=r.pid where r.id=?',(b['id'],)).fetchone()
   if not r or r['uid']!=uid:raise PermissionError('غير مصرح')
   if r['status']!='draft' or r['visibility'] in ['suspended','deleted','purged']:raise ValueError('الحالة لا تسمح بالإرسال')
   d=self.validate(c,json.loads(r['data']),True)
   if not all(b.get(k) is True for k in ['terms','privacy','age','rights','prohibited']):raise ValueError('كل الموافقات مطلوبة وغير محددة مسبقاً')
   pol=c.execute('select version from policies order by id desc limit 1').fetchone()[0]
   if b.get('policy')!=pol:raise ValueError('تغير إصدار السياسة، أعد قراءته')
   consent=json.dumps(dict(version=pol,time=now(),terms=True,privacy=True,age=True,rights=True,prohibited=True));c.execute("update revisions set data=?,status='pending',submitted=?,consents=?,version=version+1 where id=?",(json.dumps(d),now(),consent,r['id']));audit(c,uid,'submit',r['id']);mail(c,uid,'تم استلام طلبك','طلبك قيد المراجعة ولا يظهر للعامة قبل الموافقة');return {'ok':True}
  if path=='/api/report' and post:
   if not c.execute("select 1 from profiles where id=? and visibility='active'",(b['pid'],)).fetchone():raise ValueError('التاجر غير متاح')
   if len(b.get('details',''))<10:raise ValueError('اكتب وصفاً لا يقل عن 10 أحرف')
   c.execute('insert into reports(pid,reason,details,contact,created) values(?,?,?,?,?)',(b['pid'],str(b['reason'])[:100],b['details'][:2000],str(b.get('contact',''))[:254],now()));return {'ok':True}
  if path.startswith('/api/admin'):
   self.require('owner')
   if path=='/api/admin':return dict(profiles=[dict(r) for r in c.execute('select p.*,u.email from profiles p join users u on u.id=p.uid')],revisions=[dict(r) for r in c.execute('select * from revisions order by id desc')],reports=[dict(r) for r in c.execute('select * from reports order by id desc')],audit=[dict(r) for r in c.execute('select * from audit order by id desc')],policies=[dict(r) for r in c.execute('select * from policies order by id desc')],categories=[dict(r) for r in c.execute('select * from categories')])
   if path=='/api/admin/edit' and post:
    p=c.execute('select * from profiles where id=?',(b['pid'],)).fetchone()
    if not p or p['version']!=b.get('profile_version') or not b.get('reason'):raise ValueError('تغير الملف أو السبب مفقود')
    if p['visibility'] in ['deleted','purged']:raise ValueError('استرجع الملف أولاً')
    previous=c.execute('select * from revisions where id=? and pid=?',(b['revision'],p['id'])).fetchone()
    if not previous:raise ValueError('نسخة غير صحيحة')
    d=json.loads(previous['data']);d.update({k:b['data'][k] for k in ['name','description','merchant','phone','category','delivery_mode','delivery','links'] if k in b['data']})
    owner=self.user;self.user={'id':p['uid']};d=self.validate(c,d,True);self.user=owner
    rid=c.execute('insert into revisions(pid,data,status,created,reason) values(?,?,?,?,?)',(p['id'],json.dumps(d),'pending',now(),b['reason'])).lastrowid
    c.execute('update profiles set version=version+1 where id=?',(p['id'],));audit(c,uid,'owner_edit',rid,b['reason']);return {'id':rid}
   if path=='/api/admin/decision' and post:
    r=c.execute('select * from revisions where id=?',(b['id'],)).fetchone();p=c.execute('select * from profiles where id=?',(r['pid'],)).fetchone();action=b['action'];reason=str(b.get('reason','')).strip()
    if action not in ['approve','changes','reject']:raise ValueError('قرار غير صحيح')
    if r['status']!='pending' or b.get('version')!=r['version'] or b.get('profile_version')!=p['version']:raise ValueError('تغير الطلب أو حالة الملف، أعد التحميل')
    if c.execute("select 1 from revisions where pid=? and id>? and status in ('pending','approved')",(p['id'],r['id'])).fetchone():raise ValueError('توجد نسخة مراجعة أحدث، راجع الأحدث أولاً')
    if p['visibility'] in ['suspended','deleted','purged']:raise ValueError('أعد تفعيل الملف صراحة قبل مراجعته')
    if action!='approve' and not reason:raise ValueError('السبب إلزامي')
    status={'approve':'approved','changes':'changes','reject':'rejected'}[action];c.execute('update revisions set status=?,reason=?,version=version+1 where id=?',(status,reason,r['id']))
    if action=='approve':c.execute("update profiles set visibility='active',published=?,version=version+1 where id=?",(r['id'],p['id']))
    audit(c,uid,action,r['id'],reason);mail(c,p['uid'],{'approve':'تم قبول طلبك ونشر مشروعك','changes':'طلبك بحاجة إلى تعديل','reject':'تم رفض الطلب'}[action],reason if action!='approve' else BASE+'/#merchant/'+str(p['id']));return {'ok':True}
   if path=='/api/admin/profile' and post:
    p=c.execute('select * from profiles where id=?',(b['id'],)).fetchone();act=b['action'];reason=str(b.get('reason','')).strip()
    if not p or not reason:raise ValueError('الملف والسبب مطلوبان')
    if b.get('version')!=p['version']:raise ValueError('تغيرت الحالة، أعد التحميل')
    transitions={'suspend':'suspended','activate':'active' if p['published'] else 'unpublished','delete':'deleted','restore':'suspended','purge':'purged'}
    if act not in transitions:raise ValueError('إجراء غير صحيح')
    if act=='purge':
     if p['visibility']!='deleted' or not p['deleted_at'] or time.time()-p['deleted_at']<30*86400 or b.get('confirm')!='حذف نهائي':raise ValueError('الحذف النهائي بعد 30 يوماً وبالتأكيد النصي. سياسة محلية تجريبية تحتاج اعتماداً')
     c.execute('delete from revisions where pid=?',(p['id'],));c.execute('update profiles set published=null where id=?',(p['id'],))
    if act=='activate' and p['visibility'] in ['deleted','purged']:raise ValueError('استرجع الحذف الأولي قبل التفعيل')
    if act=='restore' and p['visibility']!='deleted':raise ValueError('الملف غير محذوف')
    c.execute('update profiles set visibility=?,version=version+1,deleted_at=? where id=?',(transitions[act],time.time() if act=='delete' else p['deleted_at'],p['id']));audit(c,uid,act,p['id'],reason);return {'ok':True}
   if path=='/api/admin/report' and post:
    if b['status'] not in ['new','reviewing','closed'] or not b.get('note'):raise ValueError('الحالة والملاحظة مطلوبتان')
    c.execute('update reports set status=?,note=? where id=?',(b['status'],b['note'][:2000],b['id']));audit(c,uid,'report',b['id'],b['note']);return {'ok':True}
   if path=='/api/admin/category' and post:
    name=str(b['name']).strip()
    if not 2<=len(name)<=50:raise ValueError('اسم غير صحيح')
    c.execute('insert into categories(name,active) values(?,?) on conflict(name) do update set active=excluded.active',(name,int(bool(b['active']))));audit(c,uid,'category',name);return {'ok':True}
   if path=='/api/admin/policy' and post:
    if not b.get('version') or len(b.get('body',''))<50:raise ValueError('الإصدار والنص مطلوبان')
    c.execute('insert into policies(version,body,created) values(?,?,?)',(b['version'][:30],b['body'][:20000],now()));audit(c,uid,'policy',b['version']);return {'ok':True}
  raise ValueError('المسار غير متاح')
 def validate(self,c,d,complete):
  out={k:str(d.get(k,''))[:1500] for k in ['name','merchant','description','phone','category','avatar','image','delivery_mode']};out['phone'],out['country']=phone(out['phone'])
  if out['category'] not in [r[0] for r in c.execute('select name from categories')]:raise ValueError('تصنيف غير صحيح')
  mode=out['delivery_mode'];delivery=d.get('delivery',[])
  if mode=='home_only':delivery=[out['country']]
  elif mode=='all_gcc':delivery=list(COUNTRIES)
  elif mode!='selected' or not isinstance(delivery,list) or not delivery or any(x not in COUNTRIES for x in delivery):raise ValueError('اختر دول توصيل خليجية صحيحة')
  out['delivery']=list(dict.fromkeys(delivery));out['links']={}
  hosts={'instagram':'instagram.com','tiktok':'tiktok.com','snapchat':'snapchat.com'}
  for k in ['instagram','tiktok','snapchat','website']:
   v=str(d.get('links',{}).get(k,'')).strip()
   if not v:continue
   u=urlparse(v); host=(u.hostname or '').lower()
   if u.scheme!='https' or not host or u.username or u.password or (k in hosts and host!=hosts[k] and not host.endswith('.'+hosts[k])):raise ValueError('رابط غير صحيح: '+k)
   if host in ['localhost','127.0.0.1'] or len(v)>500:raise ValueError('رابط غير مسموح')
   out['links'][k]=v
  for key in ['avatar','image']:
   v=out[key]
   if v.startswith('/media/'):
    ident=v.split('/')[-1].removesuffix('.jpg')
    if not c.execute('select 1 from media where id=? and uid=?',(ident,self.user['id'])).fetchone():raise PermissionError('الصورة غير مملوكة للحساب')
   elif v and v not in ['/assets/avatar.jpg','/assets/project.jpg'] and v not in ['/assets/'+x+'.jpg' for x in ['abaya','dress','beauty','villa','car','perfume']]:raise ValueError('صورة غير صحيحة')
   # seed demo assets allowed only for explicit local experience
  if complete and (not 2<=len(out['name'])<=100 or not 20<=len(out['description'])<=1500 or not out['merchant'] or not out['avatar'] or not out['image']):raise ValueError('أكمل الاسم والوصف واسم التاجر والصورتين')
  return out
 def static(self,c,path):
  if path.startswith('/media/'):
   ident=Path(path).stem
   allowed=self.user and (self.user['role']=='owner' or c.execute('select 1 from media where id=? and uid=?',(ident,self.user['id'])).fetchone())
   if not allowed:
    allowed=any(path in [json.loads(r[0]).get('avatar'),json.loads(r[0]).get('image')] for r in c.execute("select r.data from profiles p join revisions r on r.id=p.published where p.visibility='active'"))
   if not allowed:return self.reply({'error':'غير متاح'},404)
   f=DATA/'media'/(ident+'.jpg')
  else:
   f=(ROOT/'public'/path.lstrip('/')).resolve() if path!='/' else ROOT/'public/index.html'
   if not f.is_relative_to((ROOT/'public').resolve()):return self.reply({'error':'غير متاح'},404)
  if not f.is_file():return self.reply({'error':'غير متاح'},404)
  typ={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png'}.get(f.suffix,'application/octet-stream');self.send_response(200);self.headers_common(typ);self.end_headers();self.wfile.write(f.read_bytes())
# Avoid duplicate response for login cookie path.
_original_reply=Handler.reply
def _reply(self,obj,status=200):
 if isinstance(obj,dict) and obj.get('_sent'):return
 return _original_reply(self,obj,status)
Handler.reply=_reply
if __name__=='__main__':
 init();print(f'سوق دليل التجار: {BASE}\nOwner credentials: {DATA}/owner-access.txt',flush=True);ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
