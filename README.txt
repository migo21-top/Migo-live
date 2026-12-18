PLAYR - Cloudflare Workers static assets

All website files are in the repository root.

Cloudflare Workers Builds:
- Production branch: main
- Build command: leave empty
- Deploy command: npx wrangler deploy
- Root directory: /
- Disable builds: OFF

The Wrangler configuration deploys static assets without an assets binding.
This package has no Functions folder, no server, and no API key.
Live football data requires a separate backend/API integration.
