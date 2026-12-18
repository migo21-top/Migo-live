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

PLAYR FINAL FIX PATCH (2026-12-18)
- Player career statistics now read Highlightly's perCompetition list (or perClub only as a fallback), never both. Totals are explicitly scoped to the seasons/competitions returned by the API, so they are not presented as guaranteed official all-time career records.
- Match details now use the documented /matches/{id} detail payload for events, team statistics, venue, referee, forecast and round where covered.
- Lineups are rendered as a pitch view using Highlightly's formation and 2D initialLineup rows, with substitutes listed below each pitch.
- Added a cached /api/teams/{id} fallback to retrieve missing team crests where Highlightly has a team logo available.
- Player and team images use graceful placeholders if Highlightly returns an empty/missing image URL. No fabricated stats or photos are inserted.
