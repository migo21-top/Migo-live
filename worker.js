const API = 'https://api.bigballsdata.com';
const CACHE = caches.default;

function json(data, status = 200, cache = 'no-store', extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type':'application/json; charset=utf-8', 'cache-control':cache, 'access-control-allow-origin':'*', ...extra } });
}
function isUuid(id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id||'')); }
function arr(x) {
  if (Array.isArray(x)) return x;
  if (Array.isArray(x?.data)) return x.data;
  if (Array.isArray(x?.data?.matches)) return x.data.matches;
  if (Array.isArray(x?.matches)) return x.matches;
  if (Array.isArray(x?.results)) return x.results;
  return [];
}
async function upstream(path, key, ttl = 60) {
  const url = `${API}${path}`;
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
  const status = typeof m.status === 'string' ? m.status : (m.status?.description || m.status?.name || m.status?.short || '');
  const rawScore = m.score;
  const homeScore = rawScore && typeof rawScore === 'object' ? (rawScore.home ?? rawScore.home_score ?? rawScore.homeScore) : null;
  const awayScore = rawScore && typeof rawScore === 'object' ? (rawScore.away ?? rawScore.away_score ?? rawScore.awayScore) : null;
  const scoreText = homeScore != null || awayScore != null ? `${homeScore ?? '—'} - ${awayScore ?? '—'}` : (typeof rawScore === 'string' ? rawScore : '—');
  const home = m.home || m.home_team || {}, away = m.away || m.away_team || {};
  const leagueName = typeof m.league === 'string' ? m.league : (m.league?.name || m.competition?.name || '');
  const leagueId = typeof m.league === 'object' ? (m.league.id || m.league.name) : m.league;
  return { ...m, date:m.kickoff_utc || m.date || m.start_time || m.startDate,
    status:{ description:status }, state:{ description:status, score:{ current:scoreText } },
    homeTeam:{ ...home, id:home.id || m.home_team_id, name:home.name || home.full_name || 'صاحب الأرض', logo:home.logo_url || home.logo || null },
    awayTeam:{ ...away, id:away.id || m.away_team_id, name:away.name || away.full_name || 'الفريق الضيف', logo:away.logo_url || away.logo || null },
    league:{ id:leagueId, name:leagueName },
    country:{ name:m.country || m.country_name || leagueInfo.countryName || '', code:m.country_code || leagueInfo.countryCode || '' },
    score:{ current:scoreText },
  };
}
function playerCard(p) { return { ...p, id:p.id, name:p.name || p.full_name || p.fullName || 'لاعب', fullName:p.name || p.full_name || p.fullName || 'لاعب', logo:p.headshot_url || p.photo_url || p.logo_url || null }; }
function profileNormalize(raw) {
  const d = raw?.data ?? raw ?? {};
  const p = d.player || d.players?.value?.[0] || d.profile || d;
  return { ...p, id:p.id, name:p.name || p.full_name || p.fullName, fullName:p.name || p.full_name || p.fullName, logo:p.headshot_url || p.photo_url || p.logo_url || null, profile:{ ...p, birthDate:p.birth_date || p.date_of_birth || p.birthDate, birthPlace:p.birth_place || p.birthPlace, nationality:p.nationality || p.citizenship, position:p.position, club:p.team || p.club || p.current_team } };
}
function statsNormalize(raw) {
  const root = raw?.data ?? raw ?? {};
  const list = Array.isArray(root) ? root : Array.isArray(root.rows) ? root.rows : Array.isArray(root.statistics) ? root.statistics : Array.isArray(root.stats) ? root.stats : Array.isArray(root.seasons) ? root.seasons : [root];
  const rows = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const team = item.team || item;
    const stats = item.statistics || item.stats || item.values || item;
    if (Array.isArray(stats)) {
      rows.push({ team:{name:team.name || item.team_name || ''}, statistics:stats.map(x=>({displayName:x.display_name || x.name || x.type || x.key || 'إحصائية',value:x.value ?? x.home ?? x.total ?? null})) });
    } else if (stats && typeof stats === 'object') {
      rows.push({ team:{name:team.name || item.team_name || ''}, statistics:Object.entries(stats).filter(([k,v])=>v!==null && v!==undefined && typeof v!=='object').map(([k,v])=>({displayName:k.replaceAll('_',' '),value:v})) });
    }
  }
  if (!rows.length && root && typeof root === 'object') {
    const sides = ['home','away'].filter(k=>root[k]);
    for (const side of sides) {
      const value = root[side];
      const stats = Array.isArray(value) ? value : (value.statistics || value.stats || value);
      const entries = Array.isArray(stats) ? stats.map(x=>({displayName:x.display_name||x.name||x.type||x.key||'إحصائية',value:x.value??x.total??null})) : Object.entries(stats||{}).filter(([k,v])=>v!==null&&v!==undefined&&typeof v!=='object').map(([k,v])=>({displayName:k.replaceAll('_',' '),value:v}));
      if(entries.length) rows.push({team:{name:value?.team?.name || value?.name || side},statistics:entries});
    }
  }
  return { home:root.home, away:root.away, rows, raw:root };
}
function hasStats(raw) { const d=raw?.data??raw??{}; if(Array.isArray(d)) return d.length>0; return !!(d.home||d.away||d.statistics||d.stats||d.rows||d.data); }
function lineupNormalize(raw) {
  const d = raw?.data ?? raw ?? {};
  const asPlayers = (v) => Array.isArray(v) ? v : Array.isArray(v?.players) ? v.players : Array.isArray(v?.lineup) ? v.lineup : Array.isArray(v?.starting) ? v.starting : [];
  const make = (side, label) => {
    const obj = d[side] || d[`${side}_team`] || {};
    const all = asPlayers(obj).length ? asPlayers(obj) : asPlayers(d[`${side}_lineup`]);
    const starters = all.filter(p => p.is_substitute !== true && p.substitute !== true && p.starter !== false && p.type !== 'substitute');
    const bench = all.filter(p => p.is_substitute === true || p.substitute === true || p.starter === false || p.type === 'substitute');
    const groups = new Map();
    for (const p of starters) { const pos = p.position?.name || p.position || p.pos || 'لاعب'; if (!groups.has(pos)) groups.set(pos, []); groups.get(pos).push({ name:p.name || p.player?.name || p.player_name || 'لاعب', number:p.jersey_number ?? p.number ?? p.shirt_number, position:pos, playerId:p.player_id || p.player?.id || p.id }); }
    return { name:obj.name || label, logo:obj.logo_url || obj.logo || null, formation:obj.formation || d[`${side}_formation`] || '', initialLineup:[...groups.values()], substitutes:bench.map(p=>({name:p.name || p.player?.name || p.player_name || 'لاعب',number:p.jersey_number ?? p.number ?? p.shirt_number,position:p.position?.name || p.position || p.pos,playerId:p.player_id || p.player?.id || p.id})) };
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
        const requestedLimit = Number(url.searchParams.get('limit')) || 200;
        const q = new URLSearchParams({sport:'football',limit:String(Math.min(200,Math.max(1,requestedLimit)))});
        for (const k of ['date','status','league']) if (url.searchParams.has(k) && url.searchParams.get(k)) q.set(k,url.searchParams.get(k));
        if (url.searchParams.has('league') && url.searchParams.has('page')) q.set('page',String(Math.max(1,Number(url.searchParams.get('page'))||1)));
        // BigBallsData expects the IANA parameter name `timezone`, not `tz`.
        if (url.searchParams.has('timezone')) q.set('timezone',url.searchParams.get('timezone'));
        const r = await readJson(await upstream(`/v1/matches?${q}`,key,45));
        if (r.status >= 400) return json(r.data,r.status);
        const leagueRes = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        const leagueMap = new Map(arr(leagueRes.data).map(x=>[String(x.name || x.display_name || x.league || '').toLowerCase(),{countryName:x.country_name || x.country?.name || (typeof x.country==='string'?x.country:''),countryCode:x.country_code || x.country?.code || ''}]));
        const rows = arr(r.data).map(m=>bbsMatch(m,leagueMap.get(String(m.league||'').toLowerCase())||{}));
        const unique = [...new Map(rows.filter(x=>x.id).map(x=>[String(x.id),x])).values()];
        return json({data:unique,meta:r.data?.meta, count:unique.length, pagination:r.data?.pagination || null},200,'public, max-age=30');
      }
      if (url.pathname === '/api/leagues') {
        const r = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        if (r.status >= 400) return json(r.data,r.status);
        const leagues = arr(r.data).map(x=>({ id:x.league || x.code || x.slug || x.name || x.display_name, name:x.name || x.display_name || x.league || x.code || x.slug, countryCode:x.country_code || x.country?.code || (typeof x.country==='string'?x.country:''), countryName:x.country_name || x.country?.name || (typeof x.country==='string'?x.country:'') })).filter(x=>x.id && x.name);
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
      if ((m=url.pathname.match(/^\/api\/statistics\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); let r=await readJson(await upstream(`/v1/matches/${m[1]}/statistics`,key,180)); let source='match-statistics'; if(r.status>=400 || !hasStats(r.data)){ r=await readJson(await upstream(`/v1/stored/matches/${m[1]}/stats`,key,300)); source='stored-match-stats'; } if(r.status>=400)return json({data:{rows:[],available:false,message:'إحصائيات هذه المباراة غير متاحة من المصدر حالياً'},providerError:r.data},200,'public, max-age=60'); return json({data:statsNormalize(r.data),source,available:hasStats(r.data)},200,'public, max-age=180'); }
      if ((m=url.pathname.match(/^\/api\/lineups\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); const r=await readJson(await upstream(`/v1/stored/matches/${m[1]}/lineups`,key,300)); if(r.status>=400)return json({data:{homeTeam:null,awayTeam:null,available:false},message:'التشكيلات غير متاحة لهذه المباراة'},200,'public, max-age=120'); return json({data:lineupNormalize(r.data),meta:r.data?.meta},200,'public, max-age=300'); }
      if ((m=url.pathname.match(/^\/api\/teams\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid team ID'},400); return upstream(`/v1/teams/${m[1]}?sport=football`,key,86400); }
      if (url.pathname === '/api/players') {
        const q = new URLSearchParams({sport:'football',limit:String(Math.min(100,Math.max(1,Number(url.searchParams.get('limit'))||30))),offset:String(Math.max(0,Number(url.searchParams.get('offset'))||0))});
        if(url.searchParams.get('name'))q.set('name',url.searchParams.get('name'));
        if(url.searchParams.get('league'))q.set('league',url.searchParams.get('league'));
        const r=await readJson(await upstream(`/v1/players?${q}`,key,1800)); if(r.status>=400)return json(r.data,r.status);
        return json({data:arr(r.data).map(playerCard),pagination:r.data?.pagination,meta:r.data?.meta},200,'public, max-age=1800');
      }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); const r=await readJson(await upstream(`/v1/players/${m[1]}?sport=football`,key,3600)); if(r.status>=400)return json(r.data,r.status); return json({data:profileNormalize(r.data),meta:r.data?.meta},200,'public, max-age=3600'); }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})\/statistics$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); let r=await readJson(await upstream(`/v1/players/${m[1]}/stats?sport=football`,key,3600)); if(r.status>=400 || !hasStats(r.data)) r=await readJson(await upstream(`/v1/players/${m[1]}/club-form`,key,3600)); if(r.status>=400)return json({data:{perCompetition:[]},available:false,message:'إحصائيات اللاعب غير متاحة من المصدر'},200,'public, max-age=600'); return json({data:statsNormalize(r.data),meta:r.data?.meta},200,'public, max-age=3600'); }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})\/(transfers|trophies)$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); return upstream(`/v1/players/${m[1]}/${m[2]}`,key,86400); }
      return json({error:'Unknown API route'},404);
    } catch (e) { return json({error:'BigBallsData request failed',detail:String(e)},502); }
  }
};
