PLAYR — ربط API-Football ببيانات اللاعبين

المتغير السري المطلوب في Cloudflare Worker:
API_FOOTBALL_KEY

يظل PITCHAPI_KEY مطلوبًا للمباريات والنتائج والتشكيلات. لا تحذف المفتاح القديم.

المسارات الجديدة:
GET /api/player-search?search=Haaland
GET /api/player-profile?id=1100

البحث يستخدم /players/profiles?search=...، وملف اللاعب يستخدم /players/profiles?player=...، ثم يحاول تحميل إحصائيات الموسم من /players?id=...&season=....

تخزين Cloudflare Cache:
- نتائج البحث: 6 ساعات.
- ملف اللاعب: 24 ساعة.
- إحصائيات الموسم: 6 ساعات.

مهم:
- لا يتم تحميل قاعدة بيانات كل لاعبي العالم تلقائيًا عند فتح الصفحة؛ ذلك قد يستهلك آلاف الطلبات بسبب ترقيم النتائج وحدود الخطة. البحث يجلب النتائج عند الحاجة ويخزنها مؤقتًا.
- البحث في API-Football يتطلب 4 أحرف على الأقل بحسب توثيق profiles.
- إحصائيات اللاعب قد تكون فارغة إذا لم تتوفر تغطية للمسابقة/الموسم.
- لا تشارك API key في GitHub أو الواجهة الأمامية. أضفه كـ Secret في Cloudflare بالاسم أعلاه.
- لم يتم اختبار API بمفتاح المستخدم ولم يتم نشر Worker.

التوثيق الرسمي: https://www.api-football.com/documentation-v3
