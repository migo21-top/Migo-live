PLAYR PitchAPI integration
- Worker now uses PitchAPI with the X-API-KEY header and the Cloudflare secret PITCHAPI_KEY.
- Fixtures cover the seven configured competitions: five major European leagues, Saudi Pro League, and Egyptian Premier League.
- Local Cairo day is handled by querying adjacent UTC dates and filtering by Africa/Cairo.
- Match details, events, lineups, team stats, match-level player stats and ID-based player profiles are wired.
- Removed unsupported global player search, season/career stats, transfers, trophies and demo-only AI assistant.
- No API key is included. Live API verification requires the user's deployed secret.

إضافات الإصلاح الحالية:
- تحسين تصنيف بطولات التصفيات (qualifiers / qualification / qualifying) ضمن مجموعة مستقلة مع البطولات الدولية، مع استمرار جلب مبارياتها من فهرس PitchAPI عند توفرها.
- تحسين توزيع لاعبي التشكيلة على خطوط الملعب عبر تجميع إحداثيات الملعب المتقاربة، وتحسين عرض التشكيلة على الهاتف.
- قسم أداء اللاعبين يعرض الآن كل اللاعبين الموجودين في التشكيلة الأساسية والبدلاء، ويربط الإحصائيات المتاحة بكل لاعب؛ ويعرض بوضوح أن الإحصائيات غير منشورة عندما لا يرسلها PitchAPI.
- لا يمكن إنشاء إحصائيات غير موجودة في المصدر. PitchAPI يوفّر إحصائيات المباراة الفردية عند توفرها، ولا يوفّر ملف إحصائيات مسيرة شاملة لكل لاعب.


إضافة بحث الصفحة الرئيسية: البحث يعمل داخل تشكيلات مباريات اليوم التي يعرضها PitchAPI (حتى 32 مباراة)، وليس بحثًا عالميًا في كل اللاعبين؛ لأن PitchAPI لا يوفر endpoint للبحث العام بالاسم. صفحة team.html تعرض أسماء اللاعبين فقط، والاسم القابل للفتح ينقلك إلى ملف اللاعب.


تحديث إضافي: تم إصلاح محاذاة الحارس ليظهر في منتصف أسفل الملعب، وتحسين توزيع خطوط التشكيلة مع استخدام صفوف الإحداثيات عند غياب رموز المراكز. كما أصبح بحث الصفحة الرئيسية يشمل أسماء الفرق واللاعبين من مباريات اليوم وتشكيلاتها المتاحة.

تحديث البحث والتشكيلة:
- بحث الفرق لم يعد محصورًا في مباريات اليوم؛ يبني دليلًا من مباريات الموسم الحالي لكل البطولات الموجودة في كتالوج PitchAPI، ويعرض آخر مباراة متاحة للفريق لفتح تشكيلتها.
- PitchAPI لا يوفّر نقطة بحث عامة باسم الفريق؛ لذلك يتم تكوين الدليل من مباريات الدوريات/البطولات المتاحة وتخزين نتائج كل بطولة مؤقتًا 6 ساعات.
- بحث اللاعبين ما زال يعتمد على التشكيلات المنشورة في مباريات اليوم، لأن PitchAPI لا يوفّر بحثًا عامًا بالاسم للاعبين.
- تم تصحيح رسم التشكيلة: position_id للاعب الأساسي هو رقم خانة في التشكيل وليس نوع مركز. لذلك يعتمد ترتيب الخطوط على إحداثيات pitch_y المعيارية، ويظهر الهجوم أعلى الملعب ثم الوسط ثم الدفاع ثم الحارس أسفل الملعب.
