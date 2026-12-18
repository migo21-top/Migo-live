PLAYR - Official lineups update

Changes:
- Match lineups are now fetched from PitchAPI only.
- API-Football is no longer used as a lineup provider or fallback.
- A team's lineup is exposed only when PitchAPI returns confirmed === true.
- A confirmed starting XI must contain exactly 11 starters; incomplete lineups are not padded or guessed.
- Home and away confirmation are evaluated independently, so one team can show its official XI while the other shows that it has not been announced.
- The match UI labels displayed XIs as official and shows a not-announced message when no eligible XI is available.
- Player/profile API-Football integrations elsewhere in the Worker are unchanged.

Validation performed:
- Node syntax check passed for worker.js and live.js.
- Static checks confirm the lineup endpoint contains no API-Football lineup fallback and enforces confirmed === true and exactly 11 starters.

Not performed:
- No live API request was made (Cloudflare secrets are not available in this local package).
- No Cloudflare deployment was performed.
