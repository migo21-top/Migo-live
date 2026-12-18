PLAYR - BigBallsData integration repair

Fixes in this package:
1) Football match schedule now queries each canonical league key from GET /v1/leagues?sport=football and combines/deduplicates results. The provider's cross-league stored feed is not used as the only schedule source.
2) Match queries are date-filtered, use tz for Africa/Cairo, and no longer use ignored cross-league offset pagination.
3) League filters use canonical league keys, while match display names remain human-readable.
4) Player season statistics now use the documented football club-form endpoint and normalize its actual fields: team, appearances, goals, assists, minutes, cards, shots_on, passes_key.
5) Frontend player profile and comparison parsing now correctly unwrap data arrays and recognize the documented club-form fields.

Cloudflare Worker secret remains BIGBALLSDATA_API_KEY. Do not put the key in GitHub or frontend files.

Provider coverage note: football player club-form data is only available for players/seasons that BigBallsData has linked/ingested. Missing source rows remain unavailable; this package does not fabricate statistics.

After replacing repository files and committing to main, Cloudflare should deploy automatically. Verify /api/health, then /api/matches?date=YYYY-MM-DD&timezone=Africa/Cairo&limit=200 and a known player's profile.
