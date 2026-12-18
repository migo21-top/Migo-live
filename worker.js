export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
      if (url.pathname === "/api/health") {
        return json({ ok: true, configured: Boolean(env.HIGHLIGHTLY_API_KEY), provider: "Highlightly" });
      }
      if (!env.HIGHLIGHTLY_API_KEY) return json({ error: "API key is not configured. Add HIGHLIGHTLY_API_KEY in Cloudflare Worker secrets." }, 503);
      let endpoint;
      if (url.pathname === "/api/matches") endpoint = "/matches";
      else if (url.pathname === "/api/players") endpoint = "/players";
      else if (/^\/api\/players\/\d+$/.test(url.pathname)) endpoint = url.pathname.replace("/api", "");
      else return json({ error: "Unknown API route" }, 404);

      const params = new URLSearchParams();
      for (const [key, value] of url.searchParams) {
        if (["date","timezone","limit","offset","name","leagueName","countryCode","homeTeamName","awayTeamName"].includes(key)) params.set(key, value);
      }
      const upstream = `https://soccer.highlightly.net${endpoint}${params.size ? `?${params}` : ""}`;
      try {
        const response = await fetch(upstream, {
          headers: { "x-rapidapi-key": env.HIGHLIGHTLY_API_KEY, "accept": "application/json" },
          cf: { cacheTtl: endpoint === "/matches" ? 45 : 300, cacheEverything: true }
        });
        const body = await response.text();
        return new Response(body, {
          status: response.status,
          headers: {
            "content-type": response.headers.get("content-type") || "application/json; charset=utf-8",
            "cache-control": "public, max-age=30",
            "access-control-allow-origin": "*"
          }
        });
      } catch (error) {
        return json({ error: "Unable to reach Highlightly", detail: String(error) }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
