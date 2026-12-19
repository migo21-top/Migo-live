PLAYR – FBref / API.SH career totals integration

- Replaced FotMob as the career-total provider with FBref data accessed through API.SH.
- Uses GET https://api.api.sh/fbref/v1/search?q=<player name> with the x-api-key header, then GET /fbref/v1/player?id=<FBref player id or URL>.
- Requires Cloudflare Worker secret: APISH_KEY. The key stays server-side and is never exposed to browser code.
- Matches exact normalized player names. If more than one exact match exists, the supplied team name is used to disambiguate; ambiguous results are not guessed.
- Reads player-page footer/career totals (appearances, goals, assists) only. It does not add incomplete season rows together.
- If FBref does not provide a career footer for a player, totals remain unavailable rather than displaying misleading partial totals.
- Existing API-Football player profile lookup remains as the profile-data fallback.

Validation performed locally: node --check worker.js, node --check player-profile.js, and ZIP integrity check.
Not performed: live API.SH request (Cloudflare secret is not available in this local workspace), or Cloudflare deployment. After uploading, verify /api/player-profile?name=Erling%20Haaland&team=Manchester%20City and a second player from another club.
