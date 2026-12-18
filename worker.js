const API = 'https://api.bigballsdata.com';
const CACHE = caches.default;

function json(data, status = 200, cache = 'no-store', extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type':'application/json; charset=utf-8', 'cache-control':cache, 'access-control-allow-origin':'*', ...extra } });
}
function isUuid(id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id||'')); }
function arr(x) { return Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : []; }
async function upstream(path, key, ttl = 60) {
  const url = `${API}${path}`;
  const req = new Request(url, { method:'GET' });
  if (ttl) { const hit = await CACHE.match(req); if (hit) return hit; }
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept:'application/json' } });
  const body = await res.text();
  try { JSON.parse(body); } catch { return json({ error:'استجابة غير صالحة من BigBallsData', detail:body.slice(0,300) }, 502); }
  const out = new Response(body, { status:res.status, headers:{'content-type':'application/json; charset=utf-8','cache-control':res.ok && ttl ? `public, max-age=${ttl}` : 'no-store','x-playr-provider':'BigBallsData'} });
  if (res.ok && ttl) await CACHE.put(req, out.clone());
  return out;
}
async function readJson(response) { const text = await response.text(); try { return { data:JSON.parse(text), status:response.status, headers:response.headers }; } catch { return { data:{error:'Invalid upstream JSON'}, status:502, headers:response.headers }; } }
function bbsMatch(m, leagueInfo = {}) {
  const status = typeof m.status === 'string' ? m.status : (m.status?.description || m.status?.name || '');
  const rawScore = m.score && typeof m.score === 'object' ? m.score : null;
  const score = rawScore && (rawScore.home != null || rawScore.away != null) ? `${rawScore.home ?? 0} - ${rawScore.away ?? 0}` : '—';
  const leagueName = leagueInfo.name || (typeof m.league === 'string' ? m.league : m.league?.name) || 'بطولة غير محددة';
  const leagueId = leagueInfo.id || (typeof m.league === 'object' ? m.league.id : null) || leagueName;
  const home = m.home || m.homeTeam || {}, away = m.away || m.awayTeam || {};
  return { ...m, date:m.kickoff_utc || m.date, status:{ description:status }, state:{ description:status, score:{ current:score } }, homeTeam:{ id:home.id || m.home_team_id, name:home.name || m.home_team_name, logo:home.logo_url || home.logo || null }, awayTeam:{ id:away.id || m.away_team_id, name:away.name || m.away_team_name, logo:away.logo_url || away.logo || null }, league:{ id:leagueId, name:leagueName }, country:{ name:m.country_name || (typeof m.country==='string'?m.country:'') || leagueInfo.countryName || '', code:m.country_code || leagueInfo.countryCode || '' }, score:{ current:score } };
}
function playerCard(p) {
  const name = p.name || p.full_name || p.display_name || p.fullName || 'لاعب';
  return { ...p, id:p.id, name, fullName:p.full_name || p.fullName || p.display_name || name, logo:p.headshot_url || p.photo_url || p.logo_url || null, position:p.position || p.primary_position || null, club:p.team_name || p.team?.name || p.current_team?.name || p.club || null, nationality:p.nationality || p.citizenship || null, number:p.jersey_number ?? p.shirt_number ?? null };
}
function profileNormalize(profileRaw, detailRaw) {
  const pRoot = profileRaw?.data ?? profileRaw ?? {};
  const dRoot = detailRaw?.data ?? detailRaw ?? {};
  const fromField = dRoot.players?.value?.[0] || dRoot.player?.value?.[0] || {};
  const fromProfile = pRoot.player || pRoot.profile || pRoot;
  const p = { ...fromField, ...fromProfile };
  const name = p.name || p.full_name || p.fullName || p.display_name || fromField.name || fromField.full_name || fromField.display_name;
  const team = p.team || p.current_team || p.club || (p.team_name ? {name:p.team_name} : null);
  const pos = p.position || p.primary_position || null;
  const logo = p.headshot_url || p.photo_url || p.logo_url || null;
  return { ...p, id:p.id || fromField.id, name, fullName:name, logo, profile:{ ...p, birthDate:p.birth_date || p.date_of_birth || p.birthDate, birthPlace:p.birth_place || p.place_of_birth || p.birthPlace, nationality:p.nationality || p.citizenship, position:pos, club:team, height:p.height_cm ? `${p.height_cm} cm` : p.height, weight:p.weight_kg ? `${p.weight_kg} kg` : p.weight, foot:p.preferred_foot || p.foot } };
}
function statsNormalize(raw) {
  const d = raw?.data ?? raw ?? {};
  let list = Array.isArray(d) ? d : Array.isArray(d.rows) ? d.rows : Array.isArray(d.data) ? d.data : Array.isArray(d.perCompetition) ? d.perCompetition : Array.isArray(d.perClub) ? d.perClub : [];
  return { perCompetition:list.map(x=>({ ...x, club:x.club || x.team || x.club_name || '', league:x.league || x.competition || '', season:x.season ?? null, goals:x.goals ?? null, assists:x.assists ?? null, gamesPlayed:x.appearances ?? x.games_played ?? x.matches ?? null, minutesPlayed:x.minutes ?? x.minutes_played ?? null, yellowCards:x.yellow_cards ?? x.yellowCards ?? null, redCards:x.red_cards ?? x.redCards ?? null, shotsOnTarget:x.shots_on ?? x.shots_on_target ?? null, keyPasses:x.passes_key ?? x.key_passes ?? null, rating:x.rating ?? null })), available:list.length>0 };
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
    if (url.pathname === '/api/health') return json({ ok:!!key, configured:!!key, provider:'BigBallsData', freeTier:'1000 requests/day (up to 2000 with GitHub)', routes:['/api/matches','/api/leagues','/api/countries','/api/matches/:id','/api/events/:id','/api/statistics/:id','/api/lineups/:id','/api/players','/api/players/:id','/api/players/:id/statistics','/api/players/:id/transfers','/api/players/:id/trophies','/api/teams/:id'] });
    if (!key) return json({error:'أضف BIGBALLSDATA_API_KEY في Cloudflare Worker Secrets.'},503);
    try {
      let m;
      if (url.pathname === '/api/matches') {
        const date = url.searchParams.get('date');
        const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 200));
        const selectedLeague = url.searchParams.get('league');
        const tz = url.searchParams.get('timezone') || url.searchParams.get('tz') || 'Africa/Cairo';
        let collected = [], pagination = null, source = 'stored-matches', warnings = [];
        if (selectedLeague) {
          const q = new URLSearchParams({sport:'football',league:selectedLeague,limit:String(limit)});
          if (date) q.set('date',date); q.set('tz',tz);
          if (url.searchParams.has('status')) q.set('status',url.searchParams.get('status'));
          const r = await readJson(await upstream(`/v1/matches?${q.toString()}`,key,90));
          if (r.status >= 400) return json(r.data,r.status);
          collected = arr(r.data); source = 'league-matches';
        } else {
          const q = new URLSearchParams({sport:'football',limit:'200',offset:'0',sort:'asc'});
          if (date) q.set('date',date); q.set('tz',tz);
          if (url.searchParams.has('status')) q.set('status',url.searchParams.get('status'));
          const first = await readJson(await upstream(`/v1/stored/matches?${q.toString()}`,key,90));
          if (first.status < 400) {
            collected.push(...arr(first.data)); pagination = first.data?.pagination || null;
            const total = Number(pagination?.total || 0);
            const pageCount = Math.min(5, Math.ceil(total / 200));
            for (let page=1; page<pageCount; page++) {
              q.set('offset',String(page*200));
              const next = await readJson(await upstream(`/v1/stored/matches?${q.toString()}`,key,90));
              if (next.status >= 400) { warnings.push(next.data?.error?.message || next.data?.error || `تعذر تحميل الصفحة ${page+1}`); break; }
              const batch = arr(next.data); collected.push(...batch); if (batch.length < 200) break;
            }
          } else {
            warnings.push(first.data?.error?.message || first.data?.error || 'stored feed unavailable');
            const fallbackQ = new URLSearchParams({sport:'football',limit:String(limit)});
            if (date) fallbackQ.set('date',date); fallbackQ.set('tz',tz);
            const fallback = await readJson(await upstream(`/v1/matches?${fallbackQ.toString()}`,key,90));
            if (fallback.status >= 400) return json({error:'تعذر جلب جدول المباريات من المصدر',details:[first.data,fallback.data]},fallback.status);
            collected = arr(fallback.data); source='matches-fallback';
          }
        }
        const leagueRes = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        const leagueList = arr(leagueRes.data);
        const leagueMap = new Map(leagueList.map(x => [String(x.name || '').toLowerCase(), {id:x.id,name:x.name,countryName:x.country || x.country_name || '',countryCode:x.country_code || x.country || ''}]));
        const seen = new Map(); for (const row of collected) if (row?.id) seen.set(String(row.id),row);
        const rows = [...seen.values()].map(row=>bbsMatch(row,leagueMap.get(String(typeof row.league==='string'?row.league:row.league?.name||'').toLowerCase()) || {}));
        rows.sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
        return json({data:rows,pagination,meta:{source,returned:rows.length,total:pagination?.total ?? rows.length,date,timezone:tz,warnings}},200,'public, max-age=60');
      }
      if (url.pathname === '/api/leagues') {
        const r = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        if (r.status >= 400) return json(r.data,r.status);
        const leagues = arr(r.data).map(x=>({ id:x.id, name:x.name || x.id, countryCode:x.country_code || x.country?.code || x.country || '', countryName:x.country_name || x.country?.name || x.country || '' }));
        return json({data:leagues,meta:r.data?.meta},200,'public, max-age=21600');
      }
      if (url.pathname === '/api/countries') {
        const r = await readJson(await upstream('/v1/leagues?sport=football',key,21600));
        if (r.status >= 400) return json(r.data,r.status);
        const map = new Map(); for (const x of arr(r.data)) { const name=x.country_name || x.country?.name || x.country || ''; const code=x.country_code || x.country?.code || x.country || name; if(name) map.set(String(code),{code:String(code),name}); }
        return json({data:[...map.values()]},200,'public, max-age=21600');
      }
      if ((m=url.pathname.match(/^\/api\/matches\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); const r=await readJson(await upstream(`/v1/matches/${m[1]}`,key,45)); if(r.status>=400)return json(r.data,r.status); const d=r.data?.data ?? r.data; return json({data:bbsMatch(d),meta:r.data?.meta},200,'public, max-age=45'); }
      if ((m=url.pathname.match(/^\/api\/events\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); return upstream(`/v1/matches/${m[1]}/events?sport=football`,key,45); }
      if ((m=url.pathname.match(/^\/api\/statistics\/([0-9a-f-]{36})$/i))) {
        if(!isUuid(m[1]))return json({error:'Invalid match ID'},400);
        const primary=await readJson(await upstream(`/v1/matches/${m[1]}/statistics`,key,300));
        const pd=primary.data?.data ?? primary.data;
        const hasStats=pd && typeof pd==='object' && Object.keys(pd).some(k=>pd[k] && typeof pd[k]==='object' && Object.keys(pd[k]).length);
        if(primary.status<400 && hasStats) return json(primary.data,200,'public, max-age=300');
        const fallback=await readJson(await upstream(`/v1/stored/matches/${m[1]}/stats`,key,300));
        if(fallback.status<400 && arr(fallback.data?.data?.players).length) return json({data:fallback.data.data,meta:{...fallback.data.meta,source:'stored-stats-fallback'}},200,'public, max-age=300');
        return json(primary.status<400?primary.data:fallback.data,primary.status<400?200:fallback.status);
      }
      if ((m=url.pathname.match(/^\/api\/lineups\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid match ID'},400); const r=await readJson(await upstream(`/v1/stored/matches/${m[1]}/lineups`,key,300)); if(r.status>=400)return json(r.data,r.status); return json({data:lineupNormalize(r.data),meta:r.data?.meta},200,'public, max-age=300'); }
      if ((m=url.pathname.match(/^\/api\/teams\/([0-9a-f-]{36})$/i))) { if(!isUuid(m[1]))return json({error:'Invalid team ID'},400); return upstream(`/v1/teams/${m[1]}?sport=football`,key,86400); }
      if (url.pathname === '/api/players') {
        const q = new URLSearchParams({sport:'football',limit:String(Math.min(200,Math.max(1,Number(url.searchParams.get('limit'))||30))),offset:String(Math.max(0,Number(url.searchParams.get('offset'))||0))});
        if(url.searchParams.get('name'))q.set('name',url.searchParams.get('name'));
        if(url.searchParams.get('league'))q.set('league',url.searchParams.get('league'));
        const r=await readJson(await upstream(`/v1/players?${q.toString()}`,key,300)); if(r.status>=400)return json(r.data,r.status);
        return json({data:arr(r.data).map(playerCard),pagination:r.data?.pagination,meta:{...(r.data?.meta||{}),headshot_note:r.data?.meta?.headshot_note || 'صور اللاعبين على BigBallsData تتطلب باقة Solo أو أعلى؛ قد تظهر الصورة فارغة على الخطة المجانية.'}},200,'public, max-age=300');
      }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})$/i))) {
        if(!isUuid(m[1]))return json({error:'Invalid player ID'},400);
        const [profile,detail]=await Promise.all([readJson(await upstream(`/v1/players/${m[1]}/profile`,key,3600)),readJson(await upstream(`/v1/players/${m[1]}?sport=football`,key,3600))]);
        if(profile.status>=400 && detail.status>=400)return json(profile.data,profile.status);
        const normalized=profileNormalize(profile.status<400?profile.data:null,detail.status<400?detail.data:null);
        return json({data:normalized,meta:{...(profile.data?.meta||{}),...(detail.data?.meta||{}),headshot_note:detail.data?.meta?.headshot_note || 'صور اللاعبين تتطلب باقة Solo أو أعلى.'}},200,'public, max-age=3600');
      }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})\/statistics$/i))) {
        if(!isUuid(m[1]))return json({error:'Invalid player ID'},400);
        const r=await readJson(await upstream(`/v1/players/${m[1]}/club-form`,key,3600)); if(r.status>=400)return json(r.data,r.status);
        const normalized=statsNormalize(r.data);
        return json({data:normalized,meta:{...(r.data?.meta||{}),available:normalized.available,note:normalized.available?'': 'لا توجد سجلات مواسم مرتبطة بهذا اللاعب في قاعدة بيانات المصدر.'}},200,'public, max-age=3600');
      }
      if ((m=url.pathname.match(/^\/api\/players\/([0-9a-f-]{36})\/(transfers|trophies)$/i))) { if(!isUuid(m[1]))return json({error:'Invalid player ID'},400); return upstream(`/v1/players/${m[1]}/${m[2]}`,key,86400); }
      return json({error:'Unknown API route'},404);
    } catch (e) { return json({error:'BigBallsData request failed',detail:String(e)},502); }
  }
};
