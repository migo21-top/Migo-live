const API = 'https://api.bigballsdata.com';
const CACHE = caches.default;

function json(data, status = 200, cache = 'no-store', extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type':'application/json; charset=utf-8', 'cache-control':cache, 'access-control-allow-origin':'*', ...extra } });
}
function isUuid(id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id||'')); }
function arr(x) { return Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : []; }
function cacheKey(path, qs) { return new Request(`https://playr-cache.invalid${path}${qs ? `?${qs}` : ''}`); }
async function upstream(path, key, ttl = 60) {
  const url = `${API}${path}`;
  const cacheReq = cacheKey(path, '');
  if (ttl) { const hit = await CACHE.match(new Request(url)); if (hit) return hit; }
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept:'application/json' } });
  const body = await res.text();
  let data; try { data = JSON.parse(body); } catch { return json({ error:'استجابة غير صالحة من BigBallsData', detail:body.slice(0,300) }, 502); }
  const headers = { 'x-playr-provider':'BigBallsData', 'x-playr-cache':'MISS' };
  const out = json(data, res.status, res.ok ? `public, max-age=${ttl}` : 'no-store', headers);
  if (res.ok && ttl) { const store = new Response(body, { status:res.status, headers:{'content-type':'application/json; charset=utf-8','cache-control':`public, max-age=${ttl}`} }); await CACHE.put(new Request(url), store); }
  return out;
}
async function readJson(response) { const text = await response.text(); try { return { data:JSON.parse(text), status:response.status, headers:response.headers }; } catch { return { data:{error:'Invalid upstream JSON'}, status:502, headers:response.headers }; } }
function bbsMatch(m, leagueInfo = {}) {
  const status = typeof m.status === 'string' ? m.status : (m.status?.description || m.status?.name || '');
  const score = m.score && (m.score.home != null || m.score.away != null) ? `${m.score.home ?? 0} - ${m.score.away ?? 0}` : '—';
  return { ...m, date:m.kickoff_utc, status:{ description:status }, state:{ description:status, score:{ current:score } }, homeTeam:{ id:m.home?.id, name:m.home?.name, logo:m.home?.logo_url }, awayTeam:{ id:m.away?.id, name:m.away?.name, logo:m.away?.logo_url }, league:{ id:m.league, name:m.league }, country:{ name:m.country || m.country_name || leagueInfo.countryName || '', code:m.country_code || leagueInfo.countryCode || leagueInfo.countryName || '' }, score: { current:score } };
}
function playerCard(p) { return { ...p, id:p.id, name:p.name || p.full_name || p.fullName || 'لاعب', fullName:p.name || p.full_name || p.fullName || 'لاعب', logo:p.headshot_url || p.photo_url || p.logo_url || null }; }
function profileNormalize(raw) {
  const d = raw?.data ?? raw ?? {};
  const p = d.player || d.players?.value?.[0] || d.profile || d;
  return { ...p, id:p.id, name:p.name || p.full_name || p.fullName, fullName:p.name || p.full_name || p.fullName, logo:p.headshot_url || p.photo_url || p.logo_url || null, profile:{ ...p, birthDate:p.birth_date || p.date_of_birth || p.birthDate, birthPlace:p.birth_place || p.birthPlace, nationality:p.nationality || p.citizenship, position:p.position, club:p.team || p.club || p.current_team } };
}
function statsNormalize(raw) {
  const d = raw?.data ?? raw ?? {};
  const list = Array.isArray(d) ? d : Array.isArray(d.rows) ? d.rows : Array.isArray(d.data) ? d.data : Array.isArray(d.perCompetition) ? d.perCompetition : [];
  return { perCompetition:list.map(x=>({ club:x.club || x.team || x.club_name || '', league:x.league || x.competition || '', season:x.season ?? '', goals:x.goals ?? null, assists:x.assists ?? null, gamesPlayed:x.appearances ?? x.games_played ?? x.matches ?? null, minutesPlayed:x.minutes ?? x.minutes_played ?? null, yellowCards:x.yellow_cards ?? null, redCards:x.red_cards ?? null, shotsOnTarget:x.shots_on ?? null, keyPasses:x.passes_key ?? null, rating:x.rating ?? null })) };
}
function lineupNormalize(raw) {
  const d = raw?.data ?? raw ?? {};
  const make = (side, label) => {
    const players = Array.isArray(d[side]) ? d[side] : [];
    const starters = players.filter(p => p.starter !== false);
    const bench = players.filter(p => p.starter === false);
    const groups = new Map();
    for (const p of starters) { const pos = p.position || 'لاعب'; if (!groups.has(pos)) groups.set(pos, []); groups.get(pos).push({ name:p.name, number:p.jersey_number, position:pos, playerId:p.player_id }); }
    return { name:label, formation:d[`${side}_formation`] || '', initialLineup:[...groups.values()], substitutes:bench.map(p=>({name:p.name,number:p.jersey_number,position:p.position,playerId:p.player_id})) };
  };
  return { homeTeam:make('home','صاحب الأرض'), awayTeam:make('away','الفريق الضيف'), available:raw?.meta?.available !== false, coverage_note:raw?.meta?.coverage_note };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return json({error:'Method not allowed'},405);
    const key = env.BIGBALLSDATA_API_KEY;
    if (url.pathname === '/api/health') return json({ ok:!!key, configured:!!key, provider:'BigBallsData', freeTier:'1000 requests/day (up to 2000 with GitHub)', routes:['/api/matches','/api/leagues','/api/countries','/api/matches/:id','/api/events/:id','/api/statistics/:id','/api/lineups/:id','/api/players','/api/players/:id','/api/players/:id/statistics','/api/teams/:id'] });
    if (!key) return json({error:'أضف BIGBALLSDATA_API_KEY في Cloudflare Worker Secrets.'},503);
    try {
      let path = '', ttl = 60;
      if (url.pathname === '/api/matches') {
        const date = url.searchParams.get('date');
        const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 200));
        const selectedLeague = url.searchParams.get('league');
        const base = new URLSearchParams({ sport:'football', limit:String(limit) });
        if (date) base.set('date', date);
        if (url.searchParams.has('timezone')) base.set('tz', url.searchParams.get('timezone'));
        if (url.searchParams.has('status')) base.set('status', url.searchParams.get('status'));
        // Football is multi-league: the provider's all-league stored feed is only a small
        // fallback. Query each canonical league key to obtain its actual schedule.
        let leagueRows = [];
        if (selectedLeague) {
          base.set('league', selectedLeague);
          const r = await readJson(await upstream(`/v1/matches?${base}`, key, 300));
          if (r.status >= 400) return json(r.data, r.status);
          leagueRows = arr(r.data).map(x=>({...x,_leagueKey:selectedLeague}));
        } else {
          const lr = await readJson(await upstream('/v1/leagues?sport=football', key, 21600));
          if (lr.status >= 400) return json(lr.data, lr.status);
          const keys = [...new Set(arr(lr.data).map(x => x.id || x.key || x.slug || x.code).filter(Boolean).map(String))];
          // Keep concurrency below the provider's 100-request/minute Free ceiling.
          for (let i = 0; i < keys.length; i += 10) {
            const batch = keys.slice(i, i + 10);
            const results = await Promise.all(batch.map(async leagueKey => {
              const q = new URLSearchParams(base); q.set('league', leagueKey);
              const response = await readJson(await upstream(`/v1/matches?${q}`, key, 300));
              if (response.status >= 400) return [];
              return arr(response.data).map(x=>({...x,_leagueKey:leagueKey}));
            }));
            for (const rows of results) leagueRows.push(...rows);
          }
        }
        const leagueRes = await readJson(await upstream('/v1/leagues?sport=football', key, 21600));
        const leagueMap = new Map(arr(leagueRes.data).map(x => [String(x.name || x.display_name || x.league || '').toLowerCase(), {countryName:x.country_name || x.country?.name || (typeof x.country==='string'?x.country:''), countryCode:x.country_code || x.country?.code || ''}]));
        const seen = new Map();
        for (const m of leagueRows) if (m?.id) seen.set(String(m.id), m);
        const rows = [...seen.values()].map(m => bbsMatch(m, leagueMap.get(String(m.league || '').toLowerCase()) || {}));
        rows.sort((a,b) => String(a.date || '').localeCompare(String(b.date || '')));
        return json({data:rows, meta:{source:'league_scoped', leagues_queried:selectedLeague ? 1 : leagueMap.size, returned:rows.length, date}}, 200, 'public, max-age=300');
      }
      if (url.pathname === '/api/leagues') {
        const r = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        if (r.status >= 400) return json(r.data,r.status);
        const leagues = arr(r.data).map(x=>({ id:x.id || x.key || x.slug || x.code || x.name, name:x.name || x.display_name || x.league || x.id, countryCode:x.country_code || x.country?.code || x.country || '', countryName:x.country_name || x.country?.name || x.country || '' }));
        return json({data:leagues,meta:r.data?.meta},200,'public, max-age=21600');
      }
      if (url.pathname === '/api/countries') {
        const r = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        if (r.status >= 400) return json(r.data,r.status);
        const map = new Map(); for (const x of arr(r.data)) { const name=x.country_name || x.country?.name || (typeof x.country==='string'?x.country:''); const code=x.country_code || x.country?.code || name; if(name) map.set(String(code),{code:String(code),name}); }
        return json({data:[...map.values()]},200,'public, max-age=21600');
      }
      let m;
      if ((m=url.pathname.match(/^\/api\/matches\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); const r=await readJson(await upstream(`/v1/matches/${m[1]}`,key,45)); if(r.status>=400)return json(r.data,r.status); const d=r.data?.data ?? r.data; return json({data:bbsMatch(d),meta:r.data?.meta},200,'public, max-age=45'); }
      if ((m=url.pathname.match(/^\/api\/events\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); return upstream(`/v1/matches/${m[1]}/events`,key,45); }
      if ((m=url.pathname.match(/^\/api\/statistics\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); return upstream(`/v1/matches/${m[1]}/statistics`,key,300); }
      if ((m=url.pathname.match(/^\/api\/lineups\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); const r=await readJson(await upstream(`/v1/stored/matches/${m[1]}/lineups`,key,300)); if(r.status>=400)return json(r.data,r.status); return json({data:lineupNormalize(r.data),meta:r.data?.meta},200,'public, max-age=300'); }
      if ((m=url.pathname.match(/^\/api\/teams\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid team ID'},400); return upstream(`/v1/teams/${m[1]}?sport=football`,key,86400); }
      if (url.pathname === '/api/players') {
        const q = new URLSearchParams({sport:'football',limit:String(Math.min(100,Math.max(1,Number(url.searchParams.get('limit'))||30))),offset:String(Math.max(0,Number(url.searchParams.get('offset'))||0))});
        if(url.searchParams.get('name'))q.set('name',url.searchParams.get('name'));
        if(url.searchParams.get('league'))q.set('league',url.searchParams.get('league'));
        const r=await readJson(await upstream(`/v1/players?${q}`,key,1800)); if(r.status>=400)return json(r.data,r.status);
        return json({data:arr(r.data).map(playerCard),pagination:r.data?.pagination,meta:r.data?.meta},200,'public, max-age=1800');
      }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); const r=await readJson(await upstream(`/v1/players/${m[1]}/profile`,key,3600)); if(r.status>=400)return json(r.data,r.status); return json({data:profileNormalize(r.data),meta:r.data?.meta},200,'public, max-age=3600'); }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})\/statistics$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); const r=await readJson(await upstream(`/v1/players/${m[1]}/club-form`,key,3600)); if(r.status>=400)return json(r.data,r.status); return json({data:statsNormalize(r.data),meta:r.data?.meta},200,'public, max-age=3600'); }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})\/(transfers|trophies)$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); return upstream(`/v1/players/${m[1]}/${m[2]}`,key,86400); }
      return json({error:'Unknown API route'},404);
    } catch (e) { return json({error:'BigBallsData request failed',detail:String(e)},502); }
  }
};
