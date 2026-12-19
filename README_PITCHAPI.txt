PLAYR — PitchAPI integration
============================

Provider
--------
PitchAPI: https://pitchapi.dev
API base: https://api.pitchapi.dev/v1
Authentication: X-API-KEY header (server-side only).
Cloudflare Worker secret: PITCHAPI_KEY

Supported competitions configured in this build
-----------------------------------------------
- The Worker now loads the full official /v1/leagues catalogue (all competitions exposed by the provider), not only a hard-coded seven-league allowlist.
- The catalogue currently lists the big five, Saudi Pro League, Egyptian Premier League, UEFA Champions League, Europa League and Conference League.
- CAF Champions League, Egyptian Cup and several domestic cups are not in the provider's published catalogue at this time. These competitions are intentionally omitted rather than queried from API-Football.
- League IDs are resolved dynamically from the catalogue; IDs are never hard-coded.

Available features wired in this build
--------------------------------------
- Fixtures and results for a selected Cairo calendar day (the Worker queries both relevant UTC dates, then filters back to Africa/Cairo). All match data is served by PitchAPI only; API-Football is not called by match pages or match endpoints.
- Match details.
- Match events.
- Starting lineups and substitutes, including the source confirmed/predicted flag.
- Team match statistics.
- Per-match player statistics.
- Player profile by PitchAPI player ID, reached through match lineups/player stats.
- Team profile/logo lookup.
- Live snapshot endpoint is exposed by the Worker; the live page does not continuously poll it in the background.

Features supplied by API-Football rather than PitchAPI
------------------------------------------------------
- Global player search and player profiles.
- Season statistics and career totals aggregated from the available player seasons.
- Transfer history, trophies and injury/suspension history.
- PLAYR AI assistant: this project package has no connected AI inference service, so the demo-only assistant page was removed.

Free plan notes (checked December 18, 2026)
-------------------------------------------
- 15,000 requests/day.
- 600 requests/minute for normal endpoints.
- Live snapshot endpoint: 60 requests/minute.
- Current season and previous season are available for all listed competitions and data endpoints.
- Live push/SSE, webhooks and older archive are paid features.
- The API date endpoint is UTC-based; this Worker accounts for the Cairo local day.

Setup
-----
1. In Cloudflare Worker > Settings > Variables and Secrets, create/update a Secret named PITCHAPI_KEY.
2. Paste the PitchAPI key as its value. Do not put it in HTML, JavaScript served to browsers, or GitHub.
3. Deploy the Worker with the existing Cloudflare build settings.
4. Test /api/health. It should report provider=PitchAPI and configured=true.
5. Open /live.html and load today's matches. Open a match to test lineups, events, team stats and player stats.
6. API_FOOTBALL_KEY is optional for match pages; it is used only by player search/profile endpoints.

Local development
-----------------
Copy .dev.vars.example to .dev.vars and set PITCHAPI_KEY=your_key. Never commit .dev.vars.

Important verification boundary
-------------------------------
JavaScript syntax and ZIP integrity are checked when the package is built. A live provider request cannot be verified in this environment because the user's secret is not accessible here. Confirm /api/health and a real match response after deploying.


تحديث واجهة وتغطية البطولات:
- أصبح /api/leagues يعرض فهرس PitchAPI بالكامل بدل الاقتصار على سبعة دوريات ثابتة.
- صفحة المباريات تعرض كل مباريات البطولات الموجودة في فهرس المزود، ويمكن فلترتها بالبطولة والدولة.
- الفهرس المنشور حاليًا يضم الدوريات الخمسة الكبرى، الدوري المصري، الدوري السعودي، دوري أبطال أوروبا، الدوري الأوروبي ودوري المؤتمر الأوروبي.
- الفهرس المنشور لا يضم دوري أبطال أفريقيا أو كأس مصر أو الكؤوس المحلية المطلوبة؛ لذلك لا يمكن إظهار مباريات هذه المسابقات من PitchAPI حاليًا دون مصدر إضافي.
- PitchAPI لا يوفر بحثًا عامًا عن اللاعب بالاسم أو الانتقالات أو السجل المهني الكامل.
- لم يتم اختبار الاتصال المباشر بمفتاح حساب المستخدم؛ يجب التحقق بعد النشر.


Usage reduction (December 19, 2026)
-----------------------------------
- /api/leagues and /api/matches now call PitchAPI only.
- Removed API-Football league discovery, cup fixture fetching, cup match details/events/statistics and league-logo lookups.
- The match UI no longer triggers API-Football requests to fetch competition logos.
- API-Football remains optional and is used only for player search/profile/season data.
- PitchAPI catalogue and date results are cached at the Worker edge; match-date cache is 45 seconds and league catalogue cache is 24 hours.
- Competitions absent from PitchAPI (including Egypt Cup and CAF club competitions) will not appear until PitchAPI adds them or a separate source is deliberately reintroduced.


Player career data update (December 19, 2026)
--------------------------------------------
- Transfermarkt has been removed from the Worker and browser code.
- API-Football is the only source for player search, profiles, season statistics, career totals, transfers, trophies and sidelined records.
- Career totals are summed from the seasons returned by /players/seasons and /players?id=...&season=...; missing seasons are reported, never guessed.
- Match pages remain PitchAPI-only.
- Match details now request and display PitchAPI per-player statistics in addition to team statistics, events and lineups.
- Match card activation is delegated from the list container to remain functional after rerendering.
