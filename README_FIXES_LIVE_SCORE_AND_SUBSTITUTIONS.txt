PLAYR – Live score cards and substitution details

- Live match cards now request the match live snapshot and display the current score outside the match details screen, alongside the live badge.
- The existing 30-second automatic refresh refreshes card scores as well.
- Substitution events now show the incoming player (نزل) and outgoing player (خرج) separately when those fields are provided by PitchAPI.
- Missing incoming/outgoing names remain explicitly marked as unavailable rather than guessed.

Validation: live.js passed `node --check`; ZIP integrity checked. No live provider request or Cloudflare deployment was performed. Live card scores and substitution names depend on the fields actually returned by PitchAPI for each fixture.
