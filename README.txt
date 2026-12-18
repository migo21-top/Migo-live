PLAYR - Updated build

This archive is based on the supplied PLAYR_UPGRADED_COMPLETE.zip and preserves the existing Cloudflare Worker deployment structure.

Implemented:
- Rebuilt live match filtering using Highlightly's actual match, league and country data shapes.
- Loads all league pages (within a safety cap), country list, and paginated match results.
- Filters by league ID and country code; team search; status tabs and counts; date navigation; sorting; load-more batches.
- Match detail modal uses documented match, events, statistics and lineups endpoints.
- Rebuilt player search against /api/players, dynamic profile pages via /api/players/{id}, and player statistics via /api/players/{id}/statistics.
- Added player comparison from available season/competition statistics.
- Removed hard-coded demo player cards from the home page and linked to live player/match sections.
- Added Cloudflare Worker routes for /api/leagues, /api/countries and /api/players/{id}/statistics.

Cloudflare setup:
- Keep the existing HIGHLIGHTLY_API_KEY secret configured in Worker settings.
- Keep the existing Workers Builds configuration and wrangler.jsonc.
- Deploy with the existing command: npx wrangler deploy

Important:
- No API key is included in this archive.
- API plan coverage and actual availability can vary by account and match/player. Missing source data is displayed as unavailable rather than fabricated.
- After deployment, test /api/health, /api/leagues, /api/countries, /api/matches?date=YYYY-MM-DD&timezone=Africa/Cairo&limit=100, and a known player search.
