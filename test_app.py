import unittest,tempfile,os,json,sqlite3,base64,io
from pathlib import Path
_tmp=tempfile.TemporaryDirectory();os.environ['SOUQ_DATA']=_tmp.name
import server as s
class Tests(unittest.TestCase):
 def setUp(self):
  if s.DB.exists():s.DB.unlink()
  s.init(False);self.c=s.conn();self.h=object.__new__(s.Handler)
  for email,role in [('owner@test.local','owner'),('one@test.local','merchant'),('two@test.local','merchant')]:
   uid=self.c.execute('insert into users(email,pw,role,verified,phone,created) values(?,?,?,?,?,?)',(email,s.password('Long-test-secret-123'),role,1,'+971501234567',s.now())).lastrowid
   if role=='merchant':self.c.execute('insert into profiles(uid) values(?)',(uid,))
  self.user(2);self.d=dict(name='مشروع التجربة',merchant='تاجر تجريبي',description='هذا وصف مشروع تجريبي كامل لاختبار الوظائف الفعلية',phone='+971501234567',country='SA',category='عبايات',avatar='/assets/avatar.jpg',image='/assets/project.jpg',delivery_mode='home_only',delivery=['US'],links={})
 def tearDown(self):self.c.close()
 def user(self,id):self.h.user=dict(self.c.execute('select * from users where id=?',(id,)).fetchone()) if id else None
 def api(self,path,b={},post=True):return self.h.api(self.c,'/api/'+path,b,post)
 def submit(self):
  rid=self.api('save',{'data':self.d})['id'];self.api('submit',dict(id=rid,policy='1.0',terms=True,privacy=True,age=True,rights=True,prohibited=True));return rid
 def decision(self,rid,action='approve',reason=''):
  r=self.c.execute('select * from revisions where id=?',(rid,)).fetchone();p=self.c.execute('select * from profiles where id=?',(r['pid'],)).fetchone();self.user(1);return self.api('admin/decision',dict(id=rid,version=r['version'],profile_version=p['version'],action=action,reason=reason))
 def test_phone_six_countries(self):
  for n,c in [('+971501234567','AE'),('+966501234567','SA'),('+97455123456','QA'),('+96555123456','KW'),('+97336123456','BH'),('+96892123456','OM')]:self.assertEqual(s.phone(n)[1],c)
 def test_invalid_phone(self):
  for n in ['+12025550123','+971123','+966001234567','+96812345678']:
   with self.assertRaises(ValueError):s.phone(n)
 def test_country_derived_not_client(self):self.assertEqual(self.h.validate(self.c,self.d,True)['country'],'AE')
 def test_home_delivery_tracks_phone(self):
  self.d['phone']='+966501234567';self.assertEqual(self.h.validate(self.c,self.d,True)['delivery'],['SA'])
 def test_selected_delivery(self):
  self.d.update(delivery_mode='selected',delivery=['QA','QA']);self.assertEqual(self.h.validate(self.c,self.d,True)['delivery'],['QA'])
 def test_invalid_delivery(self):
  for x in [[],['US']]:
   self.d.update(delivery_mode='selected',delivery=x)
   with self.assertRaises(ValueError):self.h.validate(self.c,self.d,True)
 def test_all_delivery(self):
  self.d['delivery_mode']='all_gcc';self.assertEqual(set(self.h.validate(self.c,self.d,True)['delivery']),set(s.COUNTRIES))
 def test_draft_not_public(self):self.api('save',{'data':self.d});self.assertEqual(self.api('public',post=False),[])
 def test_pending_not_public(self):self.submit();self.assertEqual(self.api('public',post=False),[])
 def test_publish_outbox(self):
  rid=self.submit();self.decision(rid);self.assertEqual(len(self.api('public',post=False)),1);self.assertEqual(self.c.execute('select count(*) from outbox').fetchone()[0],2)
 def test_requires_consent(self):
  rid=self.api('save',{'data':self.d})['id']
  with self.assertRaises(ValueError):self.api('submit',dict(id=rid,policy='1.0',terms=True))
 def test_requires_verified(self):
  self.h.user['verified']=0
  with self.assertRaises(ValueError):self.submit()
 def test_idor_submit(self):
  rid=self.api('save',{'data':self.d})['id'];self.user(3)
  with self.assertRaises(PermissionError):self.api('submit',dict(id=rid))
 def test_owner_access_only(self):
  with self.assertRaises(PermissionError):self.api('admin',post=False)
 def test_public_cannot_admin(self):
  self.user(None)
  with self.assertRaises(PermissionError):self.api('admin',post=False)
 def test_reject_requires_reason(self):
  rid=self.submit()
  with self.assertRaises(ValueError):self.decision(rid,'reject')
 def test_old_revision_stale(self):
  rid=self.submit();self.decision(rid)
  with self.assertRaises(ValueError):self.decision(rid)
  self.c.execute("update revisions set status='pending' where id=?",(rid,));self.c.execute("insert into revisions(pid,data,status,created) values(1,?,'pending',?)",(json.dumps(self.d),s.now()))
  with self.assertRaises(ValueError):self.decision(rid)
 def test_new_revision_keeps_published(self):
  rid=self.submit();self.decision(rid);self.user(2);self.d['name']='اسم معدل';self.submit();self.assertEqual(self.api('public',post=False)[0]['name'],'مشروع التجربة')
 def test_suspend_blocks_approval(self):
  rid=self.submit();self.user(1);self.api('admin/profile',dict(id=1,version=1,action='suspend',reason='اختبار'))
  with self.assertRaises(ValueError):self.decision(rid)
  self.assertEqual(self.api('public',post=False),[])
 def test_suspend_cannot_self_publish(self):
  self.user(1);self.api('admin/profile',dict(id=1,version=1,action='suspend',reason='اختبار'));self.user(2)
  with self.assertRaises(PermissionError):self.api('save',{'data':self.d})
 def test_deleted_restore_suspended(self):
  rid=self.submit();self.decision(rid);p=self.c.execute('select version from profiles where id=1').fetchone()[0];self.api('admin/profile',dict(id=1,version=p,action='delete',reason='اختبار'));self.assertEqual(self.api('public',post=False),[]);self.api('admin/profile',dict(id=1,version=p+1,action='restore',reason='اختبار'));self.assertEqual(self.c.execute('select visibility from profiles where id=1').fetchone()[0],'suspended')
 def test_purge_retention(self):
  self.user(1);self.api('admin/profile',dict(id=1,version=1,action='delete',reason='اختبار'))
  with self.assertRaises(ValueError):self.api('admin/profile',dict(id=1,version=2,action='purge',reason='اختبار',confirm='حذف نهائي'))
 def test_unsafe_links(self):
  for x in ['javascript:alert(1)','https://instagram.com.evil.test/user','http://instagram.com/user']:
   self.d['links']={'instagram':x}
   with self.assertRaises(ValueError):self.h.validate(self.c,self.d,True)
 def test_media_owner(self):
  self.d['image']='/media/not-owned.jpg'
  with self.assertRaises(PermissionError):self.h.validate(self.c,self.d,True)
 def test_invalid_image(self):
  with self.assertRaises(ValueError):self.api('upload',dict(data=base64.b64encode(b'<svg></svg>').decode()))
 def test_image_metadata_stripped(self):
  im=s.Image.new('RGB',(180,180));exif=im.getexif();exif[270]='private location';buf=io.BytesIO();im.save(buf,format='JPEG',exif=exif);url=self.api('upload',dict(data=base64.b64encode(buf.getvalue()).decode()))['url'];out=s.Image.open(s.DATA/'media'/Path(url).name);self.assertFalse(out.getexif());out.close()
 def test_restore_backup(self):
  self.c.commit();target=s.DATA/'backup.sqlite';dest=sqlite3.connect(target);self.c.backup(dest);dest.close();restored=sqlite3.connect(target);self.assertEqual(restored.execute('select count(*) from users').fetchone()[0],3);restored.close()
 def test_password_hash(self):
  h=s.password('secret');self.assertNotIn('secret',h);self.assertEqual(h,s.password('secret',h.split(':')[0]))
if __name__=='__main__':unittest.main(verbosity=2)
