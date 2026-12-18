PLAYR — Cloudflare Workers static assets

Repository layout:
- wrangler.jsonc
- package.json
- index.html and the other site files in the repository root

Cloudflare Workers Builds settings:
- Production branch: main
- Build command: leave empty
- Deploy command: npx wrangler deploy
- Root directory: /
- Disable builds: OFF

This package contains no Functions folder, no server, and no API key.
The current site is a static demo; live football data requires a separate backend/API integration.
