PLAYR - PitchAPI player stats rendering and career totals safety fix

- Fixed typed PitchAPI metric parsing. Metrics shaped as {key, integer}, {key, double}, or {key, fractionWithPercentage} are now rendered as one metric rather than exposing internal key/type metadata as separate chips.
- Added Arabic labels for common PitchAPI match metrics.
- Removed unverified career-total numbers from the player profile. PitchAPI match-stat endpoints do not provide a complete historical career total; summing partial API-Football season coverage must not be presented as a definitive career total.
- Match/team and individual match statistics remain sourced from PitchAPI.

Validation: node --check passed for live.js, worker.js, and player-profile.js.
No live PitchAPI request or browser test was performed; that requires the deployed PITCHAPI_KEY and a real match response.
