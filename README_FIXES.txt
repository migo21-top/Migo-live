PLAYR PitchAPI integration
- Worker now uses PitchAPI with the X-API-KEY header and the Cloudflare secret PITCHAPI_KEY.
- Fixtures cover the seven configured competitions: five major European leagues, Saudi Pro League, and Egyptian Premier League.
- Local Cairo day is handled by querying adjacent UTC dates and filtering by Africa/Cairo.
- Match details, events, lineups, team stats, match-level player stats and ID-based player profiles are wired.
- Removed unsupported global player search, season/career stats, transfers, trophies and demo-only AI assistant.
- No API key is included. Live API verification requires the user's deployed secret.
