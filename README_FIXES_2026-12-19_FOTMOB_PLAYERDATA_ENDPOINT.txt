PLAYR — إصلاح قراءة سجل المسيرة من FotMob

- تم استبدال قراءة HTML ووسم __NEXT_DATA__ بطلب JSON المخصص لبيانات اللاعب: /api/data/playerData?id=...
- تم تصحيح مسار البحث إلى /api/data/search/suggest.
- تم تطبيع حقول FotMob ذات أسماء snake_case وتحويل career_history_career_items وplayer_information من JSON النصي عند الحاجة.
- بقي شرط fullCareer قائمًا لمنع تقديم مسيرة جزئية كإجمالي كامل.
- لم يتم تغيير شكل صفحة اللاعب أو إضافة تفاصيل المواسم.

التحقق المحلي:
- node --check worker.js
- node --check player-profile.js
- اختبار ZIP.

مهم: بيئة التطوير الحالية لا تملك اتصال DNS خارجيًا، لذلك لم أتمكن من تنفيذ طلب حي إلى FotMob. يلزم نشر Worker واختبار استجابة اللاعب الحقيقية؛ لا أزعم أن أرقامًا حية تم التحقق منها.
