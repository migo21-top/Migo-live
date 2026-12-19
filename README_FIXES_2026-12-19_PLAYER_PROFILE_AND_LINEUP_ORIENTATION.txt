PLAYR — Player profiles and lineup orientation

Changes:
1) Lineup orientation
- Corrected the coordinate mapping to use PitchAPI's native pitch_x as horizontal position and pitch_y as depth.
- Removed the accidental x/y swap that rotated the entire formation and made teams appear upside down.
- Mirrors only the depth axis when needed so the goalkeeper remains at the bottom of each team's individual pitch.
- Player links from lineups now carry the player name as well as the PitchAPI ID.

2) Player profiles
- PitchAPI player links now attempt a cautious API-Football profile match using the player's last name.
- A match is used only when the full name matches or the last-name result is unique; ambiguous matches are not assigned to avoid showing another player's data.
- API-Football profile retrieval now checks the provider's object-shaped `errors` response as well as array-shaped errors, rather than silently treating an error payload as an empty profile.
- Versioned the API-Football cache key to avoid reusing previously cached empty/error payloads.
- If the player seasons index is empty, the worker checks a short recent season range (current season and the prior three seasons).
- Profile fields are merged from the profiles endpoint and season-statistics endpoint; transfer, trophy, team-career and sidelined data are loaded independently.
- If the provider returns no profile or statistics, the page shows a clear diagnostic rather than silently implying that the player has no career data.

Validation:
- `node --check` passed for worker.js, live.js, player-profile.js, home-search.js and team.js.
- Coordinate-orientation sanity check passed for goalkeepers at either end of the source pitch.
- ZIP integrity test passed.

Not performed:
- No live API request was made because Cloudflare secrets are not present in this local runtime.
- No Cloudflare deployment was performed. Actual player coverage still depends on API-Football returning data for the selected player and season.
