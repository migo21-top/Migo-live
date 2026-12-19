PLAYR unified home page update

- index.html now places player/team search above the match center and match list below it.
- The home page loads the existing PitchAPI match center and player/team search together.
- Clicking a player in the match lineup opens a compact player information panel inside that same lineup, without navigating away.
- Player details use the existing API-Football basic profile endpoint only; no career totals or per-match player statistics are added.
- Player profile fields are shown only when returned by the provider. Missing values are not guessed.
- Existing live.html and players.html remain available as separate legacy routes.

Required Cloudflare Worker secrets remain:
- PITCHAPI_KEY
- API_FOOTBALL_KEY (for basic player profile details)

Validation performed: JavaScript syntax checks and ZIP integrity. No live provider or browser-hosted test was performed.
