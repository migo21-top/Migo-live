PLAYR — BigBallsData integration build

This ZIP switches the website API adapter from Highlightly to BigBallsData while keeping the existing Cloudflare Workers + static assets structure.

Cloudflare setup:
1. Open Workers & Pages → your PLAYR Worker → Settings → Variables and Secrets.
2. Add/confirm a Secret named BIGBALLSDATA_API_KEY and paste the BigBallsData live API key as its value.
3. Keep the secret private. Do not place it in HTML, JavaScript, GitHub, or this ZIP.
4. Keep wrangler.jsonc and the existing Workers Builds configuration. Deploy using the configured command: npx wrangler deploy.
5. Check /api/health. It should report configured:true and provider:"BigBallsData".

API routes used (free-tier surfaces):
- GET /v1/matches?sport=football — match list, dates and scores.
- GET /v1/leagues?sport=football — leagues and country options.
- GET /v1/players?sport=football&name=... — player search.
- GET /v1/players/{id}/profile — player profile.
- GET /v1/players/{id}/club-form — available football player season form.
- GET /v1/players/{id}/transfers and /trophies — career records where available.
- GET /v1/matches/{id}/events — free scoring-event view.
- GET /v1/stored/matches/{id}/lineups — stored football lineups where available.
- GET /v1/matches/{id}/statistics — team match statistics where available.
- GET /v1/teams/{id} — team crest/profile.

Important coverage notes:
- BigBallsData documents 1,000 requests/day on Free, or 2,000/day with GitHub linked. The API key is live traffic; all upstream requests count against its quota. Worker caching is enabled to reduce repeated calls.
- Free match events provide the scoring-event view; the complete minute-by-minute feed is Pro-only.
- Lineup coverage is partial. A match may legitimately have no lineup data.
- The Free football player data surfaces are not a universal all-time career-stat archive. Player totals must be read as the seasons/club rows returned, not claimed as official career totals.
- The match list schema does not guarantee venue or referee fields. These details remain unavailable when the API does not supply them.
- Player headshots and team crests depend on the source coverage; missing images use a neutral placeholder, not a fabricated image.
- This build was syntax-checked and the ZIP archive was integrity-tested. Live API authentication and data coverage must be verified after deployment using your own secret.

Suggested checks after deploy:
- /api/health
- /api/leagues
- /api/countries
- /api/matches?date=2026-12-18&timezone=Africa/Cairo&limit=100
- /api/players?name=Cristiano%20Ronaldo&limit=10


إصلاحات PLAYR النهائية (BigBallsData):
- جدول اليوم يقرأ من /v1/stored/matches مع pagination حقيقي (limit/offset) بدل طلبات كل بطولة المتعددة التي كانت تخفي أخطاء بعض البطولات.
- ربط كود البطولة واسمها الصحيح في نتائج المباريات حتى تعمل الفلاتر.
- ملف اللاعب يجمع extended profile + player field route، وإحصائيات club-form، والانتقالات والبطولات.
- واجهة اللاعب تعرض كل حقول إحصائيات المواسم المتاحة من المصدر.
- ملاحظة واضحة: BigBallsData يحجب صور اللاعبين على الخطة المجانية؛ headshot_url يكون null حتى Solo أو أعلى.
- لم يتم تضمين أي API key في الملفات؛ احتفظ بـ BIGBALLSDATA_API_KEY في Cloudflare Secrets.
