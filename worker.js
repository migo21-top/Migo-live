const ALLOWED_MATCH_PARAMS = new Set([
  "date", "timezone", "limit", "offset", "name",
  "leagueName", "leagueId", "countryCode", "countryName", "homeTeamName", "awayTeamName", "homeTeamId", "awayTeamId"
]);

const ALLOWED_PLAYER_PARAMS = new Set([
  "name", "limit", "offset"
]);

const ALLOWED_LEAGUE_PARAMS = new Set(["limit", "offset", "season", "leagueName", "countryCode", "countryName"]);

function isValidId(val) {
  return /^\d{1,12}$/.test(String(val || ""));
}

function jsonResponse(data, status = 200, cacheControl = "no-store") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
      "access-control-allow-origin": "*"
    }
  });
}

async function fetchHighlightly(path, searchParams, apiKey, ttlSeconds, ctx) {
  const base = "https://soccer.highlightly.net";
  const qs = searchParams && searchParams.toString() ? `?${searchParams.toString()}` : "";
  const upstreamUrl = `${base}${path}${qs}`;

  const cache = caches.default;
  const cacheKey = new Request(`https://cache.playr.local${path}${qs}`, { method: "GET" });

  if (ctx && ttlSeconds > 0) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("x-playr-cache", "HIT");
      return new Response(cached.body, { status: cached.status, headers });
    }
  }

  const response = await fetch(upstreamUrl, {
    headers: {
      "x-rapidapi-key": apiKey,
      "accept": "application/json"
    },
    cf: {
      cacheTtl: ttlSeconds,
      cacheEverything: ttlSeconds > 0
    }
  });

  const bodyText = await response.text();
  const contentType = response.headers.get("content-type") || "application/json; charset=utf-8";

  const outHeaders = new Headers({
    "content-type": contentType,
    "cache-control": response.ok
      ? `public, max-age=${Math.min(ttlSeconds, 60)}, stale-while-revalidate=${ttlSeconds}`
      : "no-store",
    "access-control-allow-origin": "*",
    "x-playr-cache": "MISS"
  });

  const outResponse = new Response(bodyText, { status: response.status, headers: outHeaders });

  if (response.ok && ctx && ttlSeconds > 0) {
    ctx.waitUntil(cache.put(cacheKey, outResponse.clone()));
  }
  return outResponse;
}

async function fetchFirstAvailable(candidatePaths, apiKey, ttlSeconds, ctx) {
  let lastResponse = null;
  for (const path of candidatePaths) {
    const res = await fetchHighlightly(path, null, apiKey, ttlSeconds, ctx);
    if (res.ok) {
      return res;
    }
    lastResponse = res;
    if (res.status !== 404 && res.status !== 400) {
      return res;
    }
  }
  return lastResponse || jsonResponse({ error: "Endpoint not available on Highlightly plan", available: false }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      if (request.method !== "GET") {
        return jsonResponse({ error: "Method not allowed" }, 405);
      }

      if (url.pathname === "/api/health") {
        return jsonResponse({
          ok: true,
          configured: Boolean(env.HIGHLIGHTLY_API_KEY),
          provider: "Highlightly",
          routes: [
            "/api/health",
            "/api/matches",
            "/api/matches/:id",
            "/api/events/:id",
            "/api/statistics/:id",
            "/api/lineups/:id",
            "/api/players",
            "/api/players/:id",
            "/api/players/:id/statistics",
            "/api/leagues",
            "/api/countries",
            "/api/teams/:id"
          ]
        }, 200, "no-store");
      }

      if (!env.HIGHLIGHTLY_API_KEY) {
        return jsonResponse({
          error: "API key is not configured. Add HIGHLIGHTLY_API_KEY in Cloudflare Worker secrets."
        }, 503);
      }

      try {
        // Matches list
        if (url.pathname === "/api/matches") {
          const params = new URLSearchParams();
          for (const [k, v] of url.searchParams) {
            if (ALLOWED_MATCH_PARAMS.has(k) && v !== "") params.set(k, v);
          }
          const dateVal = params.get("date");
          const today = new Date().toISOString().slice(0, 10);
          const ttl = dateVal === today ? 35 : 300;
          return await fetchHighlightly("/matches", params, env.HIGHLIGHTLY_API_KEY, ttl, ctx);
        }

        // Single match details
        const matchDetail = url.pathname.match(/^\/api\/matches\/(\d+)$/);
        if (matchDetail) {
          const id = matchDetail[1];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid match ID" }, 400);
          return await fetchFirstAvailable(
            [`/matches/${id}`],
            env.HIGHLIGHTLY_API_KEY,
            45,
            ctx
          );
        }

        // Match events / timeline
        const eventsMatch = url.pathname.match(/^\/api\/(?:events|matches\/(\d+)\/events)(?:\/(\d+))?$/);
        if (eventsMatch) {
          const id = eventsMatch[1] || eventsMatch[2];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid match ID" }, 400);
          return await fetchFirstAvailable(
            [`/events/${id}`, `/matches/${id}/events`, `/highlights/${id}`],
            env.HIGHLIGHTLY_API_KEY,
            30,
            ctx
          );
        }

        // Match statistics
        const statsMatch = url.pathname.match(/^\/api\/(?:statistics|matches\/(\d+)\/statistics)(?:\/(\d+))?$/);
        if (statsMatch) {
          const id = statsMatch[1] || statsMatch[2];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid match ID" }, 400);
          return await fetchFirstAvailable(
            [`/statistics/${id}`, `/matches/${id}/statistics`],
            env.HIGHLIGHTLY_API_KEY,
            45,
            ctx
          );
        }

        // Match lineups
        const lineupsMatch = url.pathname.match(/^\/api\/(?:lineups|matches\/(\d+)\/lineups)(?:\/(\d+))?$/);
        if (lineupsMatch) {
          const id = lineupsMatch[1] || lineupsMatch[2];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid match ID" }, 400);
          return await fetchFirstAvailable(
            [`/lineups/${id}`, `/matches/${id}/lineups`],
            env.HIGHLIGHTLY_API_KEY,
            300,
            ctx
          );
        }

        // League and country filters
        if (url.pathname === "/api/leagues") {
          const params = new URLSearchParams();
          for (const [k, v] of url.searchParams) if (ALLOWED_LEAGUE_PARAMS.has(k) && v !== "") params.set(k, v);
          return await fetchHighlightly("/leagues", params, env.HIGHLIGHTLY_API_KEY, 21600, ctx);
        }
        if (url.pathname === "/api/countries") {
          const params = new URLSearchParams();
          if (url.searchParams.get("name")) params.set("name", url.searchParams.get("name"));
          return await fetchHighlightly("/countries", params, env.HIGHLIGHTLY_API_KEY, 86400, ctx);
        }

        // Team details (used as a cached fallback when a match item has no team logo)
        const teamMatch = url.pathname.match(/^\/api\/teams\/(\d+)$/);
        if (teamMatch) {
          const id = teamMatch[1];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid team ID" }, 400);
          return await fetchHighlightly(`/teams/${id}`, null, env.HIGHLIGHTLY_API_KEY, 86400, ctx);
        }

        // Players search
        if (url.pathname === "/api/players") {
          const params = new URLSearchParams();
          for (const [k, v] of url.searchParams) {
            if (ALLOWED_PLAYER_PARAMS.has(k) && v !== "") params.set(k, v);
          }
          return await fetchHighlightly("/players", params, env.HIGHLIGHTLY_API_KEY, 600, ctx);
        }

        // Player season / competition statistics
        const playerStatsMatch = url.pathname.match(/^\/api\/players\/(\d+)\/statistics$/);
        if (playerStatsMatch) {
          const id = playerStatsMatch[1];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid player ID" }, 400);
          return await fetchHighlightly(`/players/${id}/statistics`, null, env.HIGHLIGHTLY_API_KEY, 900, ctx);
        }

        // Player details
        const playerMatch = url.pathname.match(/^\/api\/players\/(\d+)$/);
        if (playerMatch) {
          const id = playerMatch[1];
          if (!isValidId(id)) return jsonResponse({ error: "Invalid player ID" }, 400);
          return await fetchHighlightly(`/players/${id}`, null, env.HIGHLIGHTLY_API_KEY, 900, ctx);
        }

        return jsonResponse({ error: "Unknown API route" }, 404);
      } catch (error) {
        return jsonResponse({ error: "Unable to reach Highlightly", detail: String(error) }, 502);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
