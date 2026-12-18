# PLAYR — BigBallsData Complete Merged Project

## التعديلات المدمجة
- **`worker.js`**: جلب المباريات على دفعات (`batch`, `batch_size`, `next_batch_index`, `pending_leagues_count`, `failed_leagues`) مع عدم اعتبار البطولة مكتملة لمجرد ظهورها في `stored/matches`، والحفاظ على جميع المسارات الأصلية، ومنع تحويل `null` إلى `0`.
- **`live.js`**: استدعاء الدفعات المتبقية تلقائيًا حتى انتهاء البطولات أو بلوغ حد الدفعات، مع عرض حالة التغطية الجزئية دون ادعاء الاكتمال.
- **`player-profile.js`**: ترتيب الانتقالات المتاحة من الأحدث إلى الأقدم، وعرض رسالة `"سجل الانتقالات المتاح من مصدر البيانات غير مكتمل."` عند نقص البيانات أو غياب مصدر تاريخي مرخّص متكامل.
- **الملفات الأصلية**: الإبقاء على جميع الصفحات والأنماط والوظائف (`index.html`, `live.html`, `players.html`, `player.html`, `ai.html`, `style.css`, `app.js`, `players.js`, `wrangler.jsonc`, `package.json`, `.assetsignore`).

## النشر
```bash
npx wrangler secret put BIGBALLSDATA_API_KEY
npx wrangler deploy
```

## قيود لم تُحسم
- لا يوجد مزود انتقالات تاريخية مرخّص مدمج فعليًا في هذا الأرشيف؛ الموصل الاختياري في `worker.js` لا يغني عن اشتراك فعلي.
- لم يُنفّذ اختبار API حي لعدم توفر مفتاح صالح، ولم تُتحقق حالة Cristiano Ronaldo حيًا.
