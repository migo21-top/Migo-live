PLAYR_UPGRADED_COMPLETE — Cloudflare Worker + Static Site + Highlightly Proxy

Cloudflare Workers Builds settings:
- Production branch: main
- Build command: leave empty
- Deploy command: npx wrangler deploy
- Root directory: /
- Disable builds: OFF

Setup:
1) Commit all files from this ZIP to the ROOT of your GitHub repository.
2) In Cloudflare Worker Settings > Variables and Secrets, add secret: HIGHLIGHTLY_API_KEY
3) Save and redeploy.

API Routes:
- /api/health
- /api/matches
- /api/matches/:id
- /api/events/:id (and /api/matches/:id/events)
- /api/statistics/:id (and /api/matches/:id/statistics)
- /api/lineups/:id (and /api/matches/:id/lineups)
- /api/players
- /api/players/:id

Note: No API keys are stored in HTML, CSS, or browser JS.
