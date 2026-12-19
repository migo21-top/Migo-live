PLAYR — CAF, competition exclusion, Saudi Cup and player-data fixes

Implemented in this package:
1. Excludes Israeli domestic competitions from the PitchAPI catalogue and match feed using country codes and country-name matching.
2. Keeps UEFA Champions League classified as a European competition and gives CAF Champions League precedence in name normalization, so it is not mislabeled as UEFA.
3. Keeps the two API-Football discovery lookups (search=Cup and search=CAF), but no longer pins league discovery to a single calendar year. The worker chooses a season actually returned by API-Football for each discovered cup/CAF competition, preferring the current or immediately previous season. Fixture requests use that competition-specific season. Saudi King's Cup name matching accepts King's/Kings/King/Custodian variants with Saudi country validation.
4. Adds API-Football fixture player statistics retrieval through /fixtures/players for API-Football cup fixtures. Normalizes nested team/player payloads for the match player-stat cards.
5. Makes match events render API-Football minute/extra-time/team/detail fields and match statistics render the API-Football team/statistics response shape.
6. Keeps PitchAPI lineups and the existing rotated pitch rendering unchanged; does not invent player positions or lineups.
7. Player profiles continue to load season statistics from /players?id=...&season=..., and the profile page renders the returned nested goals, games, shots, passing, and defensive metrics.

Validation performed:
- node --check worker.js
- node --check live.js
- node --check home-search.js
- node --check player-profile.js
- node --check team.js
- ZIP integrity test

Not performed:
- No live API calls (Cloudflare secrets are not available in this local runtime).
- No Cloudflare deployment or live website verification.
- API-Football only returns player/fixture statistics where its coverage for that competition, fixture, player and season provides them. Missing provider data is not fabricated.
