PLAYR - Egypt, CAF and domestic cup visibility fix

Changes:
- Added API-Football fallback discovery for Egypt Premier League when it is missing from the PitchAPI catalogue.
- Recognizes Egypt's national cup as the API-Football competition named "Cup" and labels it "كأس مصر" in the app.
- Added CAF Champions League and CAF Confederation Cup discovery and Arabic labels.
- Extra competitions use API-Football fixture retrieval and retain provider competition IDs; no IDs are hardcoded.
- Existing featured leagues and UEFA competitions are retained.

Validation:
- JavaScript syntax checks passed for worker.js, live.js, home-search.js, player-profile.js and team.js.
- ZIP archive integrity checked after packaging.
- Live API requests were not run here because Cloudflare/API credentials are not available in this runtime. Verify the configured API_FOOTBALL_KEY secret in Cloudflare.
