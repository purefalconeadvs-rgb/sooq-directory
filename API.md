# عقود الخدمة ونموذج البيانات

الخادم في server.py هو مصدر الحقيقة. جميع POST JSON، وكل العمليات المغيرة عبر POST فقط. في جلسة مصادق عليها، يلزم X-CSRF من bootstrap مع الكوكي HttpOnly. يقبل Origin المطابق لعنوان 127.0.0.1 والمنفذ الحالي. الأخطاء 400 للتحقق و403 للصلاحيات و409 للتعارض الفريد و429 لعدد الطلبات. الرد 500 عام لا يتضمن أسراراً. الجلسة والوسيط غير متاحين لحسابات أخرى.

## عامة

- GET /api/bootstrap: المستخدم الحالي الآمن، csrf، الدول، التصنيفات الفعالة، آخر سياسة، وعلامة local.
- GET /api/public: النسخ المعتمدة للملفات active فقط، دون حسابات البريد أو الملاحظات. التصفية المرئية تعمل في المتصفح على هذه البيانات العامة. مع زيادة البيانات، تنقل التصفية والترقيم إلى الخدمة.
- POST /api/phone: phone، يعيد phone المطبع وcountry المشتق. لا إثبات ملكية.
- POST /api/signup: email/password/confirm/phone. الدور دائماً merchant، ويتجاهل أي دور مرسل.
- POST /api/login: email/password، وfactor للمالك. يضع جلسة عشوائية لمدة 8 ساعات.
- POST /api/forgot: email، رد عام ثم outbox عند وجود الحساب.
- POST /api/verify: token صالح لمرة واحدة، يؤكد البريد.
- POST /api/reset: token/password، يحدث كلمة المرور ويلغي الجلسات.
- POST /api/report: pid/reason/details/contact، البلاغ داخلي خاص.

## الحساب والتاجر

- POST /api/logout: يلغي جلسات الحساب.
- GET /api/me: ملف الحساب الحالي ونسخه وإشعاراته فقط.
- POST /api/account: current/password/confirm وfactor للمالك، ثم إنهاء الجلسات.
- POST /api/upload: data بصيغة base64/data URL لصورة. يرجع URL عشوائياً خاصاً حتى النشر. يحول إلى JPEG ويزيل metadata.
- POST /api/save: data وversion للمسودة الحالية. يرجع id. لا يسمح بوجود pending أو ملف موقوف/محذوف. لا يقبل status/role/published من العميل.
- POST /api/submit: id, policy, terms/privacy/age/rights/prohibited وكلها true حرفياً. يلزم ملكية الطلب والتحقق من البريد والمسودة والحقول الكاملة. يحفظ إصدار السياسة والوقت.

data العامة تحتوي name/merchant/description/phone/category/avatar/image/links/delivery_mode/delivery. country ناتج خادم فقط. مفاتيح links الاختيارية instagram/tiktok/snapchat/website، وكلها HTTPS. نطاقات المنصات الاجتماعية مقيدة، ولا جلب لروابط المستخدم من الخادم.

## المالك فقط

- GET /api/admin: ملخص بيانات الإدارة من قاعدة البيانات، ونسخ الطلبات والبلاغات والسياسات والتصنيفات والسجل. لا كلمات مرور.
- GET /api/local-mail: صندوق تطوير خاص بالمالك. لا مسار بريد عام.
- POST /api/admin/decision: id/version/profile_version/action/reason. action هو approve/changes/reject. السبب إلزامي للتعديل والرفض. القرار يتحقق من pending والنسخة وحالة الظهور. القبول يربط النسخة ويزيد إصدار الملف. البريد مستقل عبر outbox داخل المعاملة.
- POST /api/admin/profile: id/version/action/reason/confirm. الأفعال suspend/activate/delete/restore/purge. يشترط purge حالة deleted ومرور 30 يوماً وتأكيد «حذف نهائي».
- POST /api/admin/edit: pid/profile_version/revision/reason/data. نسخة إدارية مستقلة pending، لا تعديل تاريخي صامت. تدعم الخدمة حقول الاسم والوصف والتاجر والرقم والفئة والتوصيل والروابط. تغيير الصور نيابة عن التاجر يحتاج توسيعاً للواجهة والخدمة.
- POST /api/admin/report: id/status/note. الحالات new/reviewing/closed وملاحظة إلزامية.
- POST /api/admin/category: name/active. إضافة أو تغيير التفعيل. لا حذف تصنيف مستخدم.
- POST /api/admin/policy: version/body. إضافة إصدار فريد، دون محو القديم.

## التخزين

المخطط الفعلي في SCHEMA داخل server.py، وينشأ idempotently عند التشغيل. ليس نظام ترحيلات إنتاج مرقماً بعد.

users: البريد الفريد ومشتق كلمة المرور والدور والتحقق وحالة الحساب والرقم. sessions: مشتق رمز الجلسة والمستخدم وcsrf والانتهاء. tokens: مشتق الرمز والمستخدم والنوع والانتهاء والاستخدام. profiles: صاحب الحساب الفريد، حالة الظهور، published الذي يشير إلى revision، رقم version، وتاريخ الحذف الأولي. revisions: الملف وJSON بيانات النسخة وحالة الطلب والإصدار والسبب وتوقيت الإنشاء والتقديم وJSON الموافقات. media: معرف عشوائي ومالك، والملف خارج webroot. reports: المرجع والسبب والتفاصيل والحالة والملاحظة ووسيلة التواصل والوقت. audit: الفاعل والإجراء والهدف والسبب والوقت. outbox: المستخدم والموضوع والنص والحالة والمحاولات والوقت. policies: الإصدار والنص والوقت. categories: الاسم والتفعيل.

مرجع published يتحكم في العرض العام مع visibility=active، ولا يحول status رفض تعديل إلى إخفاء النسخة السابقة. قفل داخل عملية Python يحمي المعاملة المحلية من تداخل قرارات الطلبات، مع optimistic version في المتصفح والخادم. يلزم تطوير أقفال ومعاملات متعددة العمليات للإنتاج.
