PLAYR BigBallsData - إصلاحات شاملة

1) المباريات: الاعتماد على GET /v1/stored/matches?sport=football&date=...&tz=Africa/Cairo&limit=200&offset=... مع متابعة pagination.total. هذا يجمع كل المباريات المخزنة لليوم عبر البطولات، وليس قائمة أولية صغيرة.
2) إذا اختيرت بطولة بعينها، يستخدم /v1/matches?sport=football&league=<league-code>.
3) أسماء البطولات وأكوادها موحدة كي تعمل قوائم التصفية.
4) اللاعبون: البحث يستخدم /v1/players?sport=football&name=...، والملف يقرأ /v1/players/{id}/profile مع /v1/players/{id}?sport=football.
5) الإحصائيات الموسمية من /v1/players/{id}/club-form، والانتقالات والبطولات من مساراتها.
6) واجهة اللاعب تعرض كل الإحصائيات التي يعيدها المصدر. إذا لا توجد سجلات مرتبطة باللاعب فسيظهر ذلك بدل أرقام مصطنعة.
7) صور اللاعبين: توثيق BigBallsData يذكر أن headshot_url فارغ على الخطة الأقل من Solo؛ لذلك لا يمكن للكود توليد صور غير موجودة في المصدر.
8) API key يظل في Cloudflare Worker Secret باسم BIGBALLSDATA_API_KEY ولا يُرفع إلى GitHub.

النشر: استبدل ملفات المشروع في GitHub على main وانتظر Cloudflare Workers Builds.
