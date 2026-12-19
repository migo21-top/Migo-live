PLAYR — Player data and date-specific competition index

Changes made in this package:

1) Player data
- Player search now checks API-Football player profiles and falls back to the player statistics search endpoint when profile search omits indexed players.
- Player profile shaping now preserves birth date/place/country and position when supplied by the provider.
- Season statistics remain loaded from the provider's available seasons and displayed without inventing missing values.

2) Daily competition index
- The competitions and countries selectors are now built only from matches returned for the currently selected Cairo calendar date.
- Selecting another date reloads the matches and rebuilds both selectors from that date only.
- Israeli competitions are excluded server-side from the PitchAPI catalogue and again from the returned match/index data.

Validation performed:
- Node syntax checks passed for worker.js, live.js, and player-profile.js.
- ZIP integrity check passed.

Not performed:
- No live API request was made because Cloudflare secrets are not available in this local runtime.
- No Cloudflare deployment was performed.
