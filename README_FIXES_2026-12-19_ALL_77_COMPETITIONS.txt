PLAYR — Full PitchAPI competition catalogue + two cached API-Football discovery requests

Changes
- /api/leagues now includes every competition returned by PitchAPI GET /v1/leagues. No seven-league allowlist or tier/women's-league exclusion remains.
- The PitchAPI catalogue is cached for 24 hours. PitchAPI's published coverage page currently states 77 competitions.
- Daily fixtures still use the two PitchAPI date requests needed to cover the Cairo local day across UTC boundaries; each date response contains fixtures across the catalogue, so there is no per-competition request loop.
- API-Football competition discovery is reduced to exactly two cached requests per season: search=Cup (domestic cups, including Egypt and Saudi when returned by the provider) and search=CAF (CAF Champions League and Confederation Cup).
- API-Football discovery responses are cached for 24 hours. Cup fixture retrieval remains a separate on-demand operation for the selected local date and only runs for discovered cup IDs.
- Competition IDs remain provider-generated; no league IDs are hard-coded.

Validation
- node --check passed for worker.js, live.js, home-search.js, player-profile.js and team.js.
- ZIP integrity checked after packaging.
- No live API request was run: the user's Cloudflare secrets are not available in this environment. Actual visibility depends on the providers returning the competitions for the selected season and the deployed Worker having PITCHAPI_KEY and API_FOOTBALL_KEY configured.

Official coverage/reference
- https://pitchapi.dev/leagues
- https://pitchapi.dev/docs/leagues
