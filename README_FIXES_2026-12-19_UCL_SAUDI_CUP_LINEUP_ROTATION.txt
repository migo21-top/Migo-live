PLAYR - targeted fixes

1) Competition filters now load from the complete /api/leagues catalogue, not only competitions with matches on the selected date. This keeps UEFA Champions League and domestic cups visible in the selector even on dates without fixtures.
2) Saudi King's Cup matching is more tolerant of API-Football naming variants and checks the country name/code before labeling it as the Saudi cup.
3) PitchAPI lineup coordinates are rotated 90 degrees before rendering. The provider's depth axis is now vertical and the wide axis is horizontal; players remain in their exact provider-supplied slots. No player positions are inferred or reassigned.

Validation performed:
- node --check worker.js
- node --check live.js
- ZIP integrity check

Not performed:
- No live API request was made because deployment secrets are not available in this local package.
- No Cloudflare deployment was performed.
