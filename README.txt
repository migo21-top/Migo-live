PLAYR — Cloudflare Worker + static site + Highlightly proxy

Cloudflare Workers Builds settings:
- Git repository: migo21-top/Migo-live
- Production branch: main
- Build command: leave empty
- Deploy command: npx wrangler deploy
- Root directory: /
- Disable builds: OFF

IMPORTANT:
1) Commit all files in this ZIP to the ROOT of the GitHub repository.
2) In Cloudflare, open the Worker Settings > Variables and Secrets.
3) Add a secret named HIGHLIGHTLY_API_KEY with your Highlightly key.
4) Save and redeploy.

Routes:
- /api/health
- /api/matches?date=YYYY-MM-DD&timezone=Africa/Cairo
- /api/players?name=PlayerName&limit=10

The API key is never placed in browser code or this ZIP.
This integration uses Highlightly direct Football API at soccer.highlightly.net.
The API plan controls data coverage and quota.
