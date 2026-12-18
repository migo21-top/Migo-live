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
- Premier League (England)
- LaLiga (Spain)
- Bundesliga (Germany)
- Serie A (Italy)
- Ligue 1 (France)
- Saudi Pro League
- Premier League (Egypt)

The Worker reads the official /v1/leagues catalogue and resolves the opaque league IDs by country code + competition name. It does not hard-code IDs.

Available features wired in this build
--------------------------------------
- Fixtures and results for a selected Cairo calendar day (the Worker queries both relevant UTC dates, then filters back to Africa/Cairo).
- Match details.
- Match events.
- Starting lineups and substitutes, including the source confirmed/predicted flag.
- Team match statistics.
- Per-match player statistics.
- Player profile by PitchAPI player ID, reached through match lineups/player stats.
- Team profile/logo lookup.
- Live snapshot endpoint is exposed by the Worker; the live page does not continuously poll it in the background.

Not available in PitchAPI and intentionally removed from the UI
---------------------------------------------------------------
- Search players globally by name: PitchAPI documents player profile lookup by ID, not name search.
- Season/career totals for a player: the available player statistics are match-scoped.
- Transfer history.
- Player trophy/career honours.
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

Local development
-----------------
Copy .dev.vars.example to .dev.vars and set PITCHAPI_KEY=your_key. Never commit .dev.vars.

Important verification boundary
-------------------------------
JavaScript syntax and ZIP integrity are checked when the package is built. A live provider request cannot be verified in this environment because the user's secret is not accessible here. Confirm /api/health and a real match response after deploying.
