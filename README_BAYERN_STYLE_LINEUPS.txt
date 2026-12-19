PLAYR – Bayern-style official lineups

Changes:
- Replaced the text-only grouped lineup view with a full football-pitch view for each team.
- Renders the 11 confirmed starters using PitchAPI's original pitch_x/pitch_y tactical rows.
- Keeps the official formation label and bench list.
- Does not use player-role guesses to place players on the pitch.
- If coordinate data is missing, it uses PitchAPI's existing clustered lineup rows; it does not invent player positions.
- Rejects non-confirmed or non-11-player starting lineups in the UI.

Validation performed:
- JavaScript syntax check for live.js and worker.js.
- ZIP integrity check after packaging.

Not performed:
- No live PitchAPI request and no Cloudflare deployment.
