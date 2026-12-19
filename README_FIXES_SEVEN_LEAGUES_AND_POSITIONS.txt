PLAYR – Seven leagues and player-position resolution

League visibility is now restricted at the Worker API layer to exactly these competitions:
- Premier League (England)
- La Liga (Spain)
- Bundesliga (Germany)
- Serie A (Italy)
- Ligue 1 (France)
- Egyptian Premier League
- Saudi Pro League

All other competitions are excluded from /api/leagues, /api/countries, /api/matches, and team discovery that uses supportedLeagues().

Position handling:
- Each player in an official PitchAPI lineup is resolved from their PitchAPI player profile.
- Multiple profile field shapes are accepted (position, position_name, position_group, primary_position, and nested player/data/profile variants).
- Verified manual overrides take precedence.
- Unknown positions are not guessed; the UI continues to show the incomplete-position warning.
- Formation-slot position_id is never treated as a real player position.

Validation performed: JavaScript syntax checks and static logic tests. No live PitchAPI request or Cloudflare deployment was performed.
