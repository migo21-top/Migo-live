PLAYR – fixes based on the user's latest screenshot

1) Lineups
- Removed the old four-line fallback that generated the incorrect label "خط إضافي".
- Uses normalized pitch_y coordinates and groups close rows with a wider tolerance.
- Reads the formation counts to determine which end is the goalkeeper when the row counts match.
- Displays only four sections: حراسة المرمى، الدفاع، الوسط، الهجوم.
- Combines multiple midfield rows (e.g. 4-2-3-1) into one الوسط section.
- If provider coordinates do not establish a goalkeeper row reliably, it does not falsely label a striker as goalkeeper.

2) Team search
- Scans all catalogued competitions using current-season default plus up to two season labels returned by the catalogue.
- Uses bounded concurrency (8 requests at a time) and 6-hour cache per league-season.
- Does not depend on today's fixtures.
- PitchAPI has no direct team-name search endpoint, so only teams represented in covered league-season match data can be found.

3) Player data
- Added the missing Worker route for GET /api/matches/{matchId}/players/{playerId}; the frontend was calling this path but the Worker did not implement it.
- Profile endpoint remains GET /api/players/{playerId}.
- PitchAPI documents player profiles by ID and per-match player statistics; it does not provide global player-name search or career totals.

Checks: JavaScript syntax checks and ZIP integrity. No real PitchAPI request or Cloudflare deployment was performed.
