PLAYR - Match statistics source update

- Match/team statistics are fetched from PitchAPI only through /matches/{id}/stats.
- Individual player match statistics are fetched from PitchAPI only through /matches/{id}/players.
- API-Football is not used for match statistics.
- Worker normalization now accepts PitchAPI group label variants (group_name/name/title), item label variants, and both period-grouped and flat stats responses.
- The match UI reads PitchAPI metric objects using key/type/name/title with value/total/display_value fields.
- If PitchAPI has not published a match's statistics, the UI reports that they are not available; it does not invent values.

Validation performed: node --check worker.js and node --check live.js.
Live provider validation requires the user's PITCHAPI_KEY and was not performed here.
