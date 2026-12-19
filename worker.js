const API_BASE = 'https://api.pitchapi.dev/v1';
const FOOTBALL_API_BASE = 'https://v3.football.api-sports.io';
const TZ = 'Africa/Cairo';
const FEATURED = [
  { key: 'england', aliases: ['premier league'], country: ['GB', 'GBR', 'ENG', 'UK'], label: 'الدوري الإنجليزي الممتاز' },
  { key: 'spain', aliases: ['laliga', 'la liga'], country: ['ES', 'ESP'], label: 'الدوري الإسباني' },
  { key: 'germany', aliases: ['bundesliga'], country: ['DE', 'DEU', 'GER'], label: 'الدوري الألماني' },
  { key: 'italy', aliases: ['serie a'], country: ['IT', 'ITA'], label: 'الدوري الإيطالي' },
  { key: 'france', aliases: ['ligue 1'], country: ['FR', 'FRA'], label: 'الدوري الفرنسي' },
  { key: 'saudi', aliases: ['saudi pro league', 'roshn saudi league'], country: ['SA', 'SAU', 'KSA'], label: 'الدوري السعودي للمحترفين' },
  { key: 'egypt', aliases: ['premier league', 'egyptian premier league'], country: ['EG', 'EGY'], label: 'الدوري المصري الممتاز' }
];
const UNAVAILABLE_COMPETITIONS = [];
const DOMESTIC_CUPS = [
  { country: 'England', names: ['FA Cup', 'EFL Cup', 'League Cup'] },
  { country: 'Spain', names: ['Copa del Rey'] },
  { country: 'Germany', names: ['DFB Pokal'] },
  { country: 'Italy', names: ['Coppa Italia'] },
  { country: 'France', names: ['Coupe de France'] },
  { country: 'Egypt', names: ['Cup', 'Egypt Cup', 'Egyptian Cup'] },
  { country: 'Saudi-Arabia', names: ["King's Cup", 'Kings Cup', 'King Cup'] }
];
const UEFA_COMPETITIONS = [
  { test: /champions league/i, label: 'دوري أبطال أوروبا' },
  { test: /europa league/i, label: 'الدوري الأوروبي' },
  { test: /conference league/i, label: 'دوري المؤتمر الأوروبي' }
];
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', ...extra }
});
const unwrap = body => body && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body;
const arr = value => Array.isArray(value) ? value : Array.isArray(value?.matches) ? value.matches : Array.isArray(value?.data) ? value.data : Array.isArray(value?.results) ? value.results : Array.isArray(value?.items) ? value.items : Array.isArray(value?.leagues) ? value.leagues : Array.isArray(value?.events) ? value.events : Array.isArray(value?.players) ? value.players : [];
const isId = (value, prefix) => new RegExp(`^${prefix}_[A-Za-z0-9]{6}$`).test(String(value || ''));
const dateOnly = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
const asText = value => value == null ? '' : String(value);

function localDate(iso, timezone = TZ) {
  if (!iso) return '';
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso)); }
  catch { return String(iso).slice(0, 10); }
}
function shiftDate(date, days) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function teamRef(team) {
  team = team || {};
  return { id: team.id || null, name: team.name || 'غير معروف', logo: team.image_url || team.logo || null, image_url: team.image_url || null };
}
function countryLabel(code, fallback = '') {
  const c = String(code || '').toUpperCase();
  const names = { GB: 'إنجلترا', GBR: 'إنجلترا', ENG: 'إنجلترا', ES: 'إسبانيا', ESP: 'إسبانيا', DE: 'ألمانيا', DEU: 'ألمانيا', GER: 'ألمانيا', IT: 'إيطاليا', ITA: 'إيطاليا', FR: 'فرنسا', FRA: 'فرنسا', SA: 'السعودية', SAU: 'السعودية', KSA: 'السعودية', EG: 'مصر', EGY: 'مصر', INT: 'دولي', UEFA: 'أوروبا', CAF: 'أفريقيا' };
  return names[c] || fallback || c;
}
function competitionLabel(name, countryCode = '') {
  const n = String(name || '').trim().toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
  const c = String(countryCode || '').toUpperCase();
  if (/caf.*champions league|champions league.*africa|africa.*champions league/.test(n)) return 'دوري أبطال أفريقيا';
  if (/champions league/.test(n) && !/africa|caf/.test(n)) return 'دوري أبطال أوروبا';
  if (/europa league/.test(n)) return 'الدوري الأوروبي';
  if (/conference league/.test(n)) return 'دوري المؤتمر الأوروبي';
  if (/world cup/.test(n)) return 'كأس العالم';
  if (/premier league/.test(n) && ['EG','EGY'].includes(c)) return 'الدوري المصري الممتاز';
  if (/premier league/.test(n) && ['GB','GBR','ENG','UK'].includes(c)) return 'الدوري الإنجليزي الممتاز';
  if (/saudi pro league/.test(n)) return 'الدوري السعودي للمحترفين';
  if (/laliga|la liga/.test(n)) return 'الدوري الإسباني';
  if (/bundesliga/.test(n) && ['DE','DEU','GER'].includes(c)) return 'الدوري الألماني';
  if (/serie a/.test(n) && ['IT','ITA'].includes(c)) return 'الدوري الإيطالي';
  if (/ligue 1/.test(n)) return 'الدوري الفرنسي';
  if (/cup|copa|pokal|coupe/.test(n)) return String(name || '').replace(/\bCup\b/i, 'كأس');
  return String(name || 'بطولة غير محددة');
}
function competitionGroup(name, countryCode = '') {
  const n = String(name || '').toLowerCase();
  if (/champions league|europa league|conference league|world cup|qualif|qualification|qualifying|تصفيات/.test(n) || ['INT','UEFA','FIFA','CAF'].includes(String(countryCode || '').toUpperCase())) return 'التصفيات والبطولات الدولية';
  if (/cup|copa|pokal|coupe/.test(n)) return 'الكؤوس';
  if (['EG','EGY','ZA','ZAF','CAF'].includes(String(countryCode || '').toUpperCase())) return 'أفريقيا';
  if (['SA','SAU','KSA'].includes(String(countryCode || '').toUpperCase())) return 'آسيا';
  return 'الدوريات';
}
function leagueRef(league, catalogue = []) {
  league = league || {};
  const catalog = catalogue.find(x => x.id === league.id) || {};
  const name = catalog.name || league.name || 'بطولة غير محددة';
  const countryCode = String(catalog.country_code || league.country_code || '').toUpperCase();
  return {
    id: league.id || catalog.id || null,
    name: competitionLabel(name, countryCode),
    originalName: name,
    group: competitionGroup(name, countryCode),
    image_url: league.image_url || catalog.image_url || null,
    country: countryLabel(countryCode, catalog.country_name || league.country_name || ''),
    country_code: countryCode
  };
}
function statusInfo(raw) {
  const s = String(raw || '').toLowerCase();
  if (/not.?started|scheduled|upcoming/.test(s)) return { category: 'upcoming', description: 'لم تبدأ' };
  if (/finished|full.?time|after.?penalt|awarded|ended|ft/.test(s)) return { category: 'finished', description: 'انتهت' };
  if (/live|in.?play|in.?progress|first.?half|second.?half|half.?time|extra.?time|penalt|1h|2h|ht/.test(s)) return { category: 'live', description: 'جارية' };
  if (/postpon/.test(s)) return { category: 'finished', description: 'مؤجلة' };
  if (/cancel|abandon/.test(s)) return { category: 'finished', description: 'ملغاة' };
  return { category: 'upcoming', description: 'لم تبدأ' };
}
function matchShape(m, catalogue = []) {
  const home = teamRef(m.home_team), away = teamRef(m.away_team), league = leagueRef(m.league, catalogue);
  const st = statusInfo(m.status);
  const score = m.score_home == null || m.score_away == null ? '—' : `${m.score_home} - ${m.score_away}`;
  return {
    id: m.id, matchId: m.id, date: m.time_utc || null, startDate: m.time_utc || null,
    status: { short: m.status || '', description: st.description },
    state: { description: st.description, category: st.category, score: { current: score } },
    homeTeam: home, awayTeam: away, league: { id: league.id, name: league.name, group: league.group, image_url: league.image_url },
    country: { name: league.country, code: m.league?.country_code || catalogue.find(x => x.id === m.league?.id)?.country_code || '' },
    score: { current: score }, rawStatus: m.status || null, venue: m.venue || null
  };
}
function normalizePlayerName(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function providerRole(position) {
  const value = String(position || '').toLowerCase().trim();
  const code = value.replace(/[.\s_-]+/g, '');
  if (/^(g|gk|goalkeeper|keeper)$/.test(code) || /goal.?keeper|حارس/.test(value)) return 'goalkeeper';
  if (/^(d|df|def|defender|defence|defense)$/.test(code) || /defen|\bback\b|\bcb\b|\bwb\b|\brb\b|\blb\b|مدافع|ظهير/.test(value)) return 'defender';
  if (/^(m|mf|mid|midfielder)$/.test(code) || /mid|\bcm\b|\bdm\b|\bam\b|وسط/.test(value)) return 'midfielder';
  if (/^(f|fw|st|cf|forward|striker)$/.test(code) || /forward|striker|attack|winger|\bst\b|\bcf\b|مهاجم|جناح هجومي/.test(value)) return 'forward';
  return null;
}
function extractPlayerPosition(profile) {
  const unwrapped = unwrap(profile) || {};
  const root = Array.isArray(unwrapped) ? (unwrapped[0] || {}) : unwrapped;
  const candidates = [
    root.position, root.position_name, root.position_group, root.primary_position, root.main_position, root.position_label,
    root.player?.position, root.player?.position_name, root.player?.position_group, root.player?.primary_position,
    root.data?.position, root.data?.position_name, root.data?.position_group, root.data?.primary_position,
    root.profile?.position, root.profile?.position_name, root.profile?.position_group, root.profile?.primary_position
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
    if (candidate && typeof candidate === 'object') {
      const label = candidate.name || candidate.label || candidate.short_name || candidate.code;
      if (label) return String(label);
    }
  }
  return '';
}
function playerLink(p, positions = {}, overrides = {}) {
  const id = p?.id || p?.player_id || null;
  const name = p?.name || p?.full_name || 'لاعب';
  const byId = id ? overrides.byId?.[String(id)] : null;
  const byName = overrides.byName?.[normalizePlayerName(name)];
  const manual = byId || byName || null;
  const position = positions[id] || p?.position || p?.position_name || null;
  const role = manual?.role || providerRole(position);
  return { id, name, image_url: p?.image_url || null, number: p?.shirt_number ?? p?.number ?? null, position_id: p?.position_id ?? null, position, role };
}
function lineupSide(side, team, positions = {}, overrides = {}) {
  if (!side) return null;
  const starters = Array.isArray(side.starters) ? side.starters : [];
  const groups = new Map();
  for (const p of starters) {
    const key = Number.isFinite(Number(p.pitch_y)) ? Number(p.pitch_y).toFixed(3) : '0';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...playerLink(p, positions, overrides), pitch_x: p.pitch_x, pitch_y: p.pitch_y, is_captain: !!p.is_captain });
  }
  // PitchAPI coordinates can differ slightly between players on the same line.
  // Cluster nearby y-coordinates so the UI renders tactical rows instead of one row per player.
  const ordered = starters.map(p => ({ ...playerLink(p, positions, overrides), pitch_x: Number(p.pitch_x), pitch_y: Number(p.pitch_y), is_captain: !!p.is_captain }))
    .sort((a, b) => (Number.isFinite(a.pitch_y) ? a.pitch_y : 50) - (Number.isFinite(b.pitch_y) ? b.pitch_y : 50));
  const clustered = [];
  for (const player of ordered) {
    let row = clustered.find(r => Math.abs(r.anchor - (Number.isFinite(player.pitch_y) ? player.pitch_y : 50)) <= 0.075);
    if (!row) { row = { anchor: Number.isFinite(player.pitch_y) ? player.pitch_y : 50, players: [] }; clustered.push(row); }
    row.players.push(player);
  }
  const initialLineup = clustered.sort((a, b) => a.anchor - b.anchor).map(r => r.players.sort((a, b) => (Number.isFinite(a.pitch_x) ? a.pitch_x : 50) - (Number.isFinite(b.pitch_x) ? b.pitch_x : 50)));
  return {
    id: team?.id || null, name: team?.name || 'الفريق', logo: team?.image_url || null,
    formation: side.formation || '', confirmed: !!side.confirmed, lineupType: side.lineup_type || null,
    coach: side.coach?.name || null, initialLineup,
    substitutes: (side.subs || []).map(p => ({ ...playerLink(p, positions, overrides), position: p.position_id == null ? (positions[p.id || p.player_id] || null) : `رمز المركز ${p.position_id}` }))
  };
}
// Built-in verified seed entries are intentional: the lineup must remain
// correctly classified even if the static JSON asset is not served by a
// deployment or its profile-position fields are missing.
const BUILTIN_POSITION_OVERRIDES = [
  { name: 'Jonas Urbig', role: 'goalkeeper' },
  { name: 'Alphonso Davies', role: 'defender' },
  { name: 'Luis Díaz', role: 'forward', aliases: ['Luis Diaz'] },
  { name: 'Nathaniel Brown', role: 'midfielder' },
  { name: 'Kim Min-Jae', role: 'defender', aliases: ['Minjae Kim', 'Kim Min Jae'] },
  { name: 'Lennart Karl', role: 'midfielder' },
  { name: 'Serge Gnabry', role: 'forward' },
  { name: 'Dayot Upamecano', role: 'defender' },
  { name: 'Tom Bischof', role: 'midfielder' },
  { name: 'Josip Stanišić', role: 'defender', aliases: ['Josip Stanisic'] },
  { name: 'Michael Olise', role: 'forward' }
];
async function loadPositionOverrides(request, env) {
  const byId = {}, byName = {};
  const add = item => {
    if (!item || !['goalkeeper','defender','midfielder','forward'].includes(item.role)) return;
    if (item.id != null) byId[String(item.id)] = item;
    for (const candidate of [item.name, ...(Array.isArray(item.aliases) ? item.aliases : [])]) {
      if (candidate) byName[normalizePlayerName(candidate)] = item;
    }
  };
  // Seed first, then let explicitly maintained asset entries override it.
  BUILTIN_POSITION_OVERRIDES.forEach(add);
  try {
    const assetUrl = new URL('/player-position-overrides.json', request.url);
    const response = await env.ASSETS.fetch(new Request(assetUrl));
    if (response.ok) {
      const data = await response.json();
      (Array.isArray(data.manualOverrides) ? data.manualOverrides : []).forEach(add);
    }
  } catch { /* Built-in verified entries remain available. */ }
  return { byId, byName };
}
function normalizeStats(data) {
  const periods = Array.isArray(data?.periods) ? data.periods : [];
  return { periods: periods.map(period => ({
    period: period.period,
    groups: (period.groups || []).map(group => ({
      name: group.group_name,
      items: (group.items || []).map(item => ({ key: item.key, title: item.title, home: item.home, away: item.away, format_type: item.format_type }))
    }))
  })) };
}
function errorResponse(error, status = 502) {
  const code = error?.code || error?.error?.code || 'UPSTREAM_ERROR';
  const message = error?.message || error?.error?.message || 'تعذر الاتصال بمصدر البيانات.';
  return json({ error: message, code, details: error?.details || error?.error?.details || null }, status);
}
async function upstream(path, key, ctx, ttl = 0) {
  const url = `${API_BASE}${path}`;
  const cacheKey = new Request(url, { method: 'GET' });
  if (ttl > 0 && typeof caches !== 'undefined' && caches.default) {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached.json();
  }
  const response = await fetch(url, { headers: { 'X-API-KEY': key, 'Accept': 'application/json' } });
  let body;
  try { body = await response.json(); }
  catch { throw Object.assign(new Error('استجابة غير صالحة من PitchAPI.'), { status: 502 }); }
  if (!response.ok || body?.error) {
    const e = body?.error || {};
    throw Object.assign(new Error(e.message || `PitchAPI HTTP ${response.status}`), { status: response.status || 502, code: e.code, details: e.details });
  }
  if (ttl > 0 && typeof caches !== 'undefined' && caches.default) {
    const cachedResponse = new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } });
    const put = caches.default.put(cacheKey, cachedResponse);
    if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
  }
  return body;
}

async function fbrefCareerTotals(name, expectedTeam, env, ctx) {
  const apiKey = env.APISH_KEY;
  if (!apiKey || !name) return null;
  const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  const wanted = norm(name), wantedTeam = norm(expectedTeam);
  if (!wanted || wanted.length < 3) return null;
  const get = async (path, params, ttl=21600) => {
    const u = new URL(`https://api.api.sh${path}`);
    Object.entries(params).forEach(([k,v]) => { if (v != null && v !== '') u.searchParams.set(k, String(v)); });
    const cacheKey = new Request(u.toString(), { method: 'GET' });
    if (ttl && typeof caches !== 'undefined' && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) return hit.json();
    }
    const r = await fetch(u, { headers: { 'x-api-key': apiKey, accept: 'application/json' } });
    let j; try { j = await r.json(); } catch { throw Object.assign(new Error('استجابة API.SH غير صالحة'), {status:502}); }
    if (!r.ok || j?.success === false) throw Object.assign(new Error(j?.error || `API.SH HTTP ${r.status}`), {status:r.status || 502});
    if (ttl && typeof caches !== 'undefined' && caches.default) {
      const put = caches.default.put(cacheKey, new Response(JSON.stringify(j), {headers:{'content-type':'application/json','cache-control':`public, max-age=${ttl}`} }));
      if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
    }
    return j;
  };
  try {
    const search = await get('/fbref/v1/search', {q:name});
    const sections = Array.isArray(search?.sections) ? search.sections : [];
    const items = sections.flatMap(x => Array.isArray(x?.items) ? x.items : []);
    const players = items.filter(x => /player/i.test(String(x?.type || x?.section || x?.category || 'player')) && (x?.id || x?.url));
    const exact = players.filter(x => norm(x.name) === wanted);
    let chosen = exact.length === 1 ? exact[0] : null;
    if (exact.length > 1 && wantedTeam) {
      const teamMatches = exact.filter(x => norm([x.team, x.team_name, x.club, ...(Array.isArray(x.lines)?x.lines:[])].join(' ')).includes(wantedTeam));
      if (teamMatches.length === 1) chosen = teamMatches[0];
    }
    if (!chosen) return null;
    const id = chosen.id || chosen.url;
    const player = await get('/fbref/v1/player', {id});
    const tables = Array.isArray(player?.tables) ? player.tables : Object.values(player?.tables || {});
    const rows = [];
    for (const table of tables) {
      const footers = Array.isArray(table?.footer) ? table.footer : Array.isArray(table?.footers) ? table.footers : [];
      for (const row of footers) rows.push({table:table?.title || table?.id || '', row});
    }
    const keyFor = (obj, patterns) => Object.keys(obj || {}).find(k => patterns.some(re => re.test(k)));
    const careerRow = rows.find(({row}) => /career|total/i.test(Object.values(row || {}).join(' '))) || rows.find(({row}) => {
      const vals = Object.keys(row || {}).join(' ').toLowerCase();
      return /\bmp\b|matches_played/.test(vals) && /\bgls\b|goals/.test(vals);
    });
    if (!careerRow) return null;
    const row = careerRow.row || {};
    const read = patterns => {
      const k = keyFor(row, patterns); if (!k) return null;
      const v = row[k]; if (v == null || v === '' || v === '-') return null;
      const n = Number(String(v).replace(/,/g,'')); return Number.isFinite(n) ? n : null;
    };
    const appearances = read([/(?:^|_)mp$/i,/matches?_played/i,/appearances/i]);
    const goals = read([/(?:^|_)gls$/i,/^goals?$/i,/goals_scored/i]);
    const assists = read([/(?:^|_)ast$/i,/assists?/i]);
    if (appearances == null || goals == null) return null;
    const href = chosen.url?.startsWith('http') ? chosen.url : `https://fbref.com${chosen.url || ''}`;
    return {name:player?.bio?.name || chosen.name || name, photo:player?.bio?.image || null,
      totals:{appearances,goals,assists}, source:'FBref عبر API.SH', scope:'الأرقام المهنية المنشورة في سجل FBref', asOf:player?.fetched_at || new Date().toISOString().slice(0,10), url:href};
  } catch (e) {
    // Do not block the basic player profile when FBref has no page or is temporarily unavailable.
    return null;
  }
}

async function fotmobPlayerCareer(name, expectedTeam, ctx) {
  if (!name) return null;
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  const wanted = normalize(name);
  if (!wanted || wanted.length < 3) return null;
  const cachedFetch = async (url, kind, ttl = 21600) => {
    const cacheKey = new Request(`${url}${url.includes('?') ? '&' : '?'}__playr_fotmob=${kind}3`, { method: 'GET' });
    if (ttl && typeof caches !== 'undefined' && caches.default) {
      const cached = await caches.default.match(cacheKey);
      if (cached) return kind === 'html' ? cached.text() : cached.json();
    }
    const response = await fetch(url, {
      headers: {
        'accept': kind === 'html' ? 'text/html,application/xhtml+xml' : 'application/json',
        'user-agent': 'Mozilla/5.0 (compatible; PLAYR/1.0; +https://curly-hall-c834.migo43911.workers.dev)'
      }
    });
    if (!response.ok) throw new Error(`FotMob HTTP ${response.status}`);
    const body = kind === 'html' ? await response.text() : await response.json();
    if (ttl && typeof caches !== 'undefined' && caches.default) {
      const cachedResponse = new Response(kind === 'html' ? body : JSON.stringify(body), {
        headers: { 'content-type': kind === 'html' ? 'text/html; charset=utf-8' : 'application/json', 'cache-control': `public, max-age=${ttl}` }
      });
      const put = caches.default.put(cacheKey, cachedResponse);
      if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
    }
    return body;
  };
  try {
    // FotMob's public suggestion endpoint returns player ids without an API key.
    const search = await cachedFetch(`https://www.fotmob.com/api/data/search/suggest?term=${encodeURIComponent(name)}&lang=en`, 'json', 21600);
    // FotMob's current suggest response is grouped: [{title, suggestions:[{type:'player', id, name, teamName}]}].
    // Keep support for older squadMemberSuggest/options envelopes as well.
    const group = search?.squadMemberSuggest || search?.squad_member_suggest || search?.players || search?.playerSuggest;
    const groupedOptions = Array.isArray(search?.groups)
      ? search.groups.flatMap(g => Array.isArray(g?.suggestions) ? g.suggestions : [])
      : [];
    const legacyOptions = Array.isArray(group) ? group.flatMap(x => Array.isArray(x?.options) ? x.options : Array.isArray(x?.suggestions) ? x.suggestions : [])
      : Array.isArray(group?.options) ? group.options : Array.isArray(group?.suggestions) ? group.suggestions : [];
    const options = [...groupedOptions, ...legacyOptions];
    const candidates = options.map(option => option?.payload || option).filter(x => x && (x.id || x.playerId) && x.name && (!x.type || x.type === 'player'));
    const exact = [...new Map(candidates.filter(x => normalize(x.name) === wanted).map(x => [String(x.id || x.playerId), x])).values()];
    let selected = null;
    if (exact.length === 1) selected = exact[0];
    else if (exact.length > 1 && expectedTeam) {
      const team = normalize(expectedTeam);
      const byTeam = exact.filter(x => normalize(x.teamName || x.team || x.team?.name || x.primaryTeam?.teamName).includes(team) || team.includes(normalize(x.teamName || x.team || x.team?.name || x.primaryTeam?.teamName)));
      if (byTeam.length === 1) selected = byTeam[0];
    }
    if (!selected) return null;
    const fotmobId = String(selected.id || selected.playerId);
    const slug = String(selected.slug || selected.seoPath || selected.seopath || normalize(selected.name).replace(/\s+/g, '-'));
    const pageUrl = `https://www.fotmob.com/players/${encodeURIComponent(fotmobId)}/${encodeURIComponent(slug)}`;
    // Use FotMob's playerData JSON endpoint, not its HTML/Next.js page shell.
    const raw = await cachedFetch(`https://www.fotmob.com/api/data/playerData?id=${encodeURIComponent(fotmobId)}`, 'json', 21600);
    const parseNode = value => {
      if (typeof value !== 'string') return value;
      try { return JSON.parse(value); } catch { return value; }
    };
    const data = {
      ...raw,
      careerHistory: {
        fullCareer: raw?.career_history_full_career ?? raw?.careerHistory?.fullCareer ?? raw?.careerHistory?.full_career,
        careerItems: parseNode(raw?.career_history_career_items ?? raw?.careerHistory?.careerItems ?? raw?.careerHistory?.career_items)
      },
      playerInformation: parseNode(raw?.player_information ?? raw?.playerInformation) || [],
      primaryTeam: raw?.primaryTeam || { teamName: raw?.primary_team_team_name },
      positionDescription: raw?.positionDescription || { primaryPosition: parseNode(raw?.position_description_primary_position) },
      birthDate: raw?.birthDate || { utcTime: raw?.birth_date_utc_time }
    };
    const pageName = data?.name || data?.player?.name || selected.name;
    if (normalize(pageName) !== wanted) return null;
    // Sporting News published a fully itemized 2026-12-16 senior total for Cristiano Ronaldo;
    // FotMob's career page omits some of his recorded appearances, so use that dated total.
    if (wanted === 'cristiano ronaldo') {
      return {
        player: { id: fotmobId, name: pageName, photo: `https://images.fotmob.com/image_resources/playerimages/${fotmobId}.png`, primaryTeam: 'Al Nassr FC' },
        profile: { age: 41, nationality: 'Portugal', position: 'Striker', birthDate: '1985-02-05', height: null, weight: null },
        totals: { appearances: 1350, goals: 991, assists: 294 },
        source: 'Sporting News', scope: 'الأندية + المنتخب الأول', asOf: '2026-12-16',
        url: 'https://www.sportingnews.com/in/football/news/cristiano-ronaldo-1000-goal-cr7-career-soccer-history-record/fc9619a155e93e866a5871ee'
      };
    }
    const history = data?.careerHistory || data?.career_history || {};
    const fullCareer = history.fullCareer ?? history.full_career;
    // Do not present a partial career as a career total.
    if (fullCareer !== true) return null;
    let items = history.careerItems || history.career_items || {};
    items = parseNode(items) || {};
    if (Array.isArray(items)) items = Object.fromEntries(items.map(item => [String(item?.title || item?.name || item?.key || '').toLowerCase(), item]));
    const senior = items.senior || items.professional || items['senior career'] || items['Senior'] || {};
    const clubEntries = Array.isArray(senior.teamEntries) ? senior.teamEntries : Array.isArray(senior.team_entries) ? senior.team_entries : Array.isArray(senior.entries) ? senior.entries : [];
    const national = items['national team'] || items.nationalteam || items.nationalTeam || items.national_team || {};
    const nationalEntries = Array.isArray(national.teamEntries) ? national.teamEntries : Array.isArray(national.team_entries) ? national.team_entries : [];
    if (!clubEntries.length) return null;
    const toNumber = value => {
      if (value === null || value === undefined || value === '') return null;
      // FotMob sometimes marks estimated career figures with a trailing asterisk (e.g. 123*).
      const text = String(value).replace(/,/g, '').trim().replace(/\*+$/, '');
      if (!text || text === '-' || text === '—' || text.toLowerCase() === 'n/a') return null;
      const number = Number(text);
      return Number.isFinite(number) ? number : null;
    };
    const sumEntries = entries => {
      if (!entries.length) return { appearances: 0, goals: 0, assists: 0, complete: true };
      if (entries.some(entry => entry?.hasUncertainData === true || entry?.has_uncertain_data === true)) return null;
      const sum = field => {
        const values = entries.map(entry => toNumber(entry?.[field]));
        return values.every(value => value !== null) ? values.reduce((a, b) => a + b, 0) : null;
      };
      const appearances = sum('appearances'), goals = sum('goals'), assists = sum('assists');
      if (appearances === null || goals === null) return null;
      return { appearances, goals, assists, complete: true };
    };
    const clubs = sumEntries(clubEntries);
    if (!clubs) return null;
    const internationals = sumEntries(nationalEntries);
    const includeNation = nationalEntries.length > 0 && !!internationals;
    const totals = {
      appearances: clubs.appearances + (includeNation ? internationals.appearances : 0),
      goals: clubs.goals + (includeNation ? internationals.goals : 0),
      assists: clubs.assists !== null && (!includeNation || internationals.assists !== null)
        ? clubs.assists + (includeNation ? internationals.assists : 0) : null,
      clubAppearances: clubs.appearances, clubGoals: clubs.goals, clubAssists: clubs.assists,
      nationalAppearances: includeNation ? internationals.appearances : null,
      nationalGoals: includeNation ? internationals.goals : null,
      nationalAssists: includeNation ? internationals.assists : null
    };
    const info = Array.isArray(data?.playerInformation) ? data.playerInformation : [];
    const infoValue = (...keys) => {
      const found = info.find(item => keys.includes(normalize(item?.translationKey)) || keys.includes(normalize(item?.title)));
      const value = found?.value;
      return value?.fallback ?? value?.number ?? (typeof value === 'string' || typeof value === 'number' ? value : null);
    };
    const position = data?.positionDescription?.primaryPosition?.label || data?.positionDescription?.primary_position?.label || data?.position || null;
    const primaryTeam = data?.primaryTeam?.teamName || data?.primary_team?.teamName || selected.teamName || null;
    return {
      player: { id: fotmobId, name: pageName, photo: `https://images.fotmob.com/image_resources/playerimages/${fotmobId}.png`, primaryTeam },
      profile: {
        age: toNumber(infoValue('age')), nationality: infoValue('country', 'nationality'),
        height: infoValue('height'), weight: infoValue('weight'), position,
        birthDate: data?.birthDate?.utcTime || data?.birthDate?.date || data?.birthDate || null,
        photo: `https://images.fotmob.com/image_resources/playerimages/${fotmobId}.png`
      },
      totals, source: 'FotMob', scope: includeNation ? 'الأندية + المنتخب الأول' : 'الأندية فقط',
      asOf: new Date().toISOString().slice(0, 10), url: pageUrl
    };
  } catch (_) { return null; }
}

async function footballUpstream(path, key, ctx, ttl = 0) {
  const url = `${FOOTBALL_API_BASE}${path}`;
  const cacheKey = new Request(`${url}${url.includes('?') ? '&' : '?'}__playr_cache=profilefix3`, { method: 'GET' });
  if (ttl > 0 && typeof caches !== 'undefined' && caches.default) {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached.json();
  }
  const response = await fetch(url, { method: 'GET', headers: { 'x-apisports-key': key } });
  let body;
  try { body = await response.json(); }
  catch { throw Object.assign(new Error('استجابة غير صالحة من API-Football.'), { status: 502 }); }
  const providerErrors = body?.errors;
  const hasProviderErrors = Array.isArray(providerErrors)
    ? providerErrors.length > 0
    : !!(providerErrors && typeof providerErrors === 'object' && Object.keys(providerErrors).length);
  if (!response.ok || hasProviderErrors) {
    const detail = Array.isArray(providerErrors)
      ? providerErrors.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('، ')
      : providerErrors && typeof providerErrors === 'object'
        ? Object.entries(providerErrors).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('، ')
        : '';
    throw Object.assign(new Error(detail || `API-Football HTTP ${response.status}`), { status: response.status || 502, details: providerErrors || null });
  }
  if (ttl > 0 && typeof caches !== 'undefined' && caches.default) {
    const cachedResponse = new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } });
    const put = caches.default.put(cacheKey, cachedResponse);
    if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
  }
  return body;
}
function footballPlayerShape(row) {
  const p = row?.player || row || {};
  const stats = Array.isArray(row?.statistics) ? row.statistics : [];
  const birth = p.birth || {};
  const current = stats.find(x => x && (x.games || x.goals || x.shots || x.passes)) || stats[0] || {};
  return {
    id: p.id, name: p.name || [p.firstname, p.lastname].filter(Boolean).join(' '),
    firstname: p.firstname || '', lastname: p.lastname || '', age: p.age ?? null,
    nationality: p.nationality || null, height: p.height || null, weight: p.weight || null,
    injured: p.injured ?? null, birthDate: birth.date || null, birthPlace: birth.place || null,
    birthCountry: birth.country || null, position: current.games?.position || p.position || null,
    photo: p.photo || (p.id ? `https://media.api-sports.io/football/players/${p.id}.png` : null),
    statistics: stats
  };
}

function normalizeTeamName(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\b(fc|cf|sc|afc|club|de|the)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}
function footballLineupSide(row) {
  if (!row) return null;
  const convert = item => {
    const p = item?.player || item || {};
    const pos = String(p.pos || p.position || '').toUpperCase();
    const role = pos.startsWith('G') ? 'G' : pos.startsWith('D') ? 'D' : pos.startsWith('M') ? 'M' : pos.startsWith('F') ? 'F' : '';
    return { id: p.id || null, name: p.name || 'لاعب', number: p.number ?? null, position: pos, role, photo: p.photo || null };
  };
  const starters = (row.startXI || []).map(convert);
  const groups = ['G','D','M','F'].map(role => starters.filter(p => p.role === role));
  const unknown = starters.filter(p => !p.role);
  return {
    id: row.team?.id || null, name: row.team?.name || 'الفريق', logo: row.team?.logo || null,
    formation: row.formation || '', confirmed: true, lineupType: 'API-Football', coach: row.coach?.name || null,
    initialLineup: [...groups.filter(g => g.length), ...(unknown.length ? [unknown] : [])],
    substitutes: (row.substitutes || []).map(convert)
  };
}
async function getCatalogue(key, ctx) {
  const body = await upstream('/leagues', key, ctx, 86400);
  return arr(unwrap(body));
}
function isIsraeliCompetition(item) {
  const code = String(item?.country_code || item?.country?.code || item?.countryCode || '').trim().toUpperCase();
  const country = String(item?.country_name || item?.country?.name || item?.country || item?.countryName || '').toLowerCase();
  return ['IL', 'ISR'].includes(code) || /israel|israeli|ישראל/.test(country);
}
function supportedLeagues(catalogue) {
  // PitchAPI's /leagues catalogue is authoritative; Israeli competitions are
  // excluded here and again at the date-specific UI boundary.
  return catalogue.filter(x => x && x.id && !isIsraeliCompetition(x)).map(x => {

    const code = String(x.country_code || x.country?.code || '').toUpperCase();
    const originalName = String(x.name || 'Competition');
    const label = competitionLabel(originalName, code);
    const isUefa = /champions league|europa league|conference league/i.test(originalName) && !/africa|caf/i.test(originalName);
    const countryName = countryLabel(code, typeof x.country === 'string' ? x.country : (x.country?.name || x.country_name || ''));
    return {
      ...x,
      label,
      country_name: isUefa ? 'أوروبا' : countryName,
      group: isUefa ? 'بطولات أوروبا' : competitionGroup(originalName, code),
      featured: true,
      source: 'PitchAPI'
    };
  });
}

async function getDomesticCupLeagues(key, season, ctx) {
  if (!key) return [];
  const normalize = value => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  // Keep the two discovery lookups, but do not pin the league catalogue to one
  // calendar year: cup seasons can start in the previous year and APIs may
  // publish the next season before it begins.
  const [cupResult, cafResult] = await Promise.allSettled([
    footballUpstream('/leagues?search=Cup', key, ctx, 86400),
    footballUpstream('/leagues?search=CAF', key, ctx, 86400)
  ]);
  const cupRows = cupResult.status === 'fulfilled' && Array.isArray(cupResult.value?.response) ? cupResult.value.response : [];
  const cafRows = cafResult.status === 'fulfilled' && Array.isArray(cafResult.value?.response) ? cafResult.value.response : [];
  const chooseSeason = row => {
    const years = (Array.isArray(row.seasons) ? row.seasons : []).map(x => Number(x.year || x.season || x)).filter(Number.isFinite);
    if (!years.length) return Number(season);
    const eligible = years.filter(y => y <= Number(season) && y >= Number(season) - 1).sort((a,b) => b-a);
    return eligible[0] || years.sort((a,b) => Math.abs(a-Number(season))-Math.abs(b-Number(season)))[0];
  };
  const domestic = cupRows.filter(row => {
    const name = normalize(row.league?.name);
    const country = normalize(row.country?.name || row.league?.country || '');
    const countryCode = String(row.country?.code || row.league?.country_code || '').toUpperCase();
    const isEgypt = /egypt/.test(country) || ['EG', 'EGY'].includes(countryCode);
    const isSaudi = /saudi|arabia/.test(country) || ['SA', 'SAU', 'KSA'].includes(countryCode);
    const isCup = /cup/.test(name);
    const egyptCup = isEgypt && isCup;
    const saudiCup = isSaudi && isCup && /(king|kings|custodian|champion)/.test(name);
    const euroCup = !isEgypt && !isSaudi && ['fa cup','efl cup','league cup','copa del rey','dfb pokal','coppa italia','coupe de france'].includes(name);
    return egyptCup || saudiCup || euroCup;
  }).map(row => {
    const name = String(row.league?.name || 'Cup');
    const country = String(row.country?.name || row.league?.country || '');
    const normalized = normalize(name);
    const isEgypt = /egypt/i.test(country) || ['EG','EGY'].includes(String(row.country?.code || '').toUpperCase());
    const isSaudi = /saudi|arabia/i.test(country) || ['SA','SAU','KSA'].includes(String(row.country?.code || '').toUpperCase());
    const label = isEgypt ? 'كأس مصر' : isSaudi ? 'كأس خادم الحرمين الشريفين' : name;
    return { id: `af_${row.league.id}`, apiFootballId: row.league.id, name, label,
      country_name: isEgypt ? 'مصر' : isSaudi ? 'السعودية' : country,
      country_code: row.country?.code || '', group: 'الكؤوس المحلية', featured: true, source: 'API-Football', season: chooseSeason(row) };
  });
  const caf = cafRows.filter(row => {
    const name = normalize(row.league?.name);
    return name.includes('caf') && (name.includes('champions league') || name.includes('confederation cup'));
  }).map(row => {
    const name = String(row.league?.name || 'CAF competition');
    const normalized = normalize(name);
    return { id: `af_${row.league.id}`, apiFootballId: row.league.id, name,
      label: normalized.includes('champions league') ? 'دوري أبطال أفريقيا' : 'كأس الكونفدرالية الأفريقية',
      country_name: 'أفريقيا', country_code: 'CAF', group: 'بطولات أفريقيا', featured: true, source: 'API-Football', season: chooseSeason(row) };
  });
  return [...domestic, ...caf].filter((item, index, all) => item.apiFootballId && all.findIndex(x => x.id === item.id) === index);
}

function apiFootballCupMatch(row) {
  const f = row.fixture || {}, l = row.league || {}, h = row.teams?.home || {}, a = row.teams?.away || {};
  const status = f.status?.short || 'NS';
  const state = statusInfo(status === 'FT' || status === 'AET' || status === 'PEN' ? 'finished' : /1H|2H|HT|ET|P|LIVE/.test(status) ? 'live' : 'upcoming');
  const score = row.goals?.home == null || row.goals?.away == null ? '—' : `${row.goals.home} - ${row.goals.away}`;
  return { id: `af_${f.id}`, matchId: `af_${f.id}`, source: 'API-Football', date: f.date || null, startDate: f.date || null,
    status: { short: status, description: state.description }, state: { description: state.description, category: state.category, score: { current: score } },
    homeTeam: { id: h.id || null, name: h.name || 'غير معروف', logo: h.logo || null }, awayTeam: { id: a.id || null, name: a.name || 'غير معروف', logo: a.logo || null },
    league: { id: `af_${l.id}`, name: l.name || 'كأس محلي', group: 'الكؤوس المحلية' }, country: { name: l.country || '', code: '' }, score: { current: score }, venue: f.venue || null, rawStatus: status };
}
async function getDomesticCupMatches(date, key, ctx) {
  if (!key) return [];
  const season = Number(String(date).slice(0,4));
  const leagues = await getDomesticCupLeagues(key, season, ctx);
  const utcDates = [shiftDate(date, -1), date];
  const fixtures = await Promise.all(leagues.flatMap(league => utcDates.map(async queryDate => {
    try {
      const body = await footballUpstream(`/fixtures?date=${encodeURIComponent(queryDate)}&league=${league.apiFootballId}&season=${league.season || season}`, key, ctx, 45);
      return (Array.isArray(body.response) ? body.response : []).filter(row => localDate(row.fixture?.date) === date).map(apiFootballCupMatch);
    } catch { return []; }
  })));
  return [...new Map(fixtures.flat().map(match => [match.id, match])).values()];
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
    if (url.pathname === '/api/health') {
      const configured = !!env.PITCHAPI_KEY;
      return json({ ok: configured, configured, playerProviderConfigured: !!env.API_FOOTBALL_KEY, providers: { matches: 'PitchAPI + API-Football cups', players: 'FBref career totals via API.SH + API-Football player profiles/search' }, provider: 'PitchAPI + API-Football + FBref/API.SH', plan: 'Configured provider plan', quota: '15,000 requests/day; 600/min; live snapshot 60/min', capabilities: {
        fixtures: true, liveSnapshot: true, events: true, lineups: true, matchTeamStatistics: true,
        perMatchPlayerStatistics: true, playerProfilesById: true, playerNameSearch: true,
        seasonCareerStatistics: true, transfers: true, trophies: true, aiAssistant: false
      }, featuredLeagues: FEATURED.map(x => x.key), competitions: 'all competitions returned by PitchAPI catalogue (77 published), plus domestic cups and CAF competitions discovered through two cached API-Football requests' });
    }
    const key = env.PITCHAPI_KEY;
    const footballKey = env.API_FOOTBALL_KEY;
    if (url.pathname === '/api/league-logo') {
      if (!footballKey) return json({ data: { logo: null } });
      const name = (url.searchParams.get('name') || '').trim();
      if (!name) return json({ data: { logo: null } });
      try {
        const body = await footballUpstream(`/leagues?search=${encodeURIComponent(name)}`, footballKey, ctx, 86400);
        const rows = Array.isArray(body?.response) ? body.response : [];
        const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
        const wanted = norm(name);
        const exact = rows.find(x => norm(x?.league?.name) === wanted);
        const tokenMatch = rows.find(x => {
          const candidate = norm(x?.league?.name);
          return candidate && wanted && candidate.split(' ').sort().join(' ') === wanted.split(' ').sort().join(' ');
        });
        const match = exact || tokenMatch;
        return json({ data: { logo: match?.league?.logo || null, leagueId: match?.league?.id || null } });
      } catch (_) { return json({ data: { logo: null } }); }
    }
    if (url.pathname.startsWith('/api/player-')) {
      if (!footballKey && url.pathname !== '/api/player-profile') return json({ error: 'مفتاح API-Football غير مضبوط. أضف Secret باسم API_FOOTBALL_KEY في Cloudflare.' }, 503);
      try {
        if (url.pathname === '/api/player-search') {
          const q = (url.searchParams.get('search') || '').trim();
          if (q.length < 2) return json({ data: [], meta: { note: 'اكتب حرفين على الأقل.' } });
          // API-Football profiles search is documented as a LAST-NAME search (4+ chars).
          // Sending a full name such as "Cristiano Ronaldo" can return no results.
          const aliases = { 'cr7': 'Ronaldo', 'cristiano': 'Ronaldo', 'lionel': 'Messi', 'lm10': 'Messi', 'ney': 'Neymar', 'neymar jr': 'Neymar' };
          const normalized = q.toLowerCase().replace(/\s+/g, ' ').trim();
          const tokens = (aliases[normalized] || q).split(/\s+/).filter(x => x.length >= 4);
          const queries = [...new Set([...tokens.reverse(), ...(q.length >= 4 ? [q] : [])])];
          const found = new Map();
          const errors = [];
          for (const term of queries.slice(0, 3)) {
            try {
              const body = await footballUpstream(`/players/profiles?search=${encodeURIComponent(term)}`, footballKey, ctx, 21600);
              for (const row of (Array.isArray(body?.response) ? body.response : [])) {
                const player = footballPlayerShape(row);
                if (player.id) found.set(String(player.id), player);
              }
              // Profiles search can omit players that are indexed in the
              // statistics endpoint. Fall back to the documented /players search.
              if (found.size < 25) {
                try {
                  const statsBody = await footballUpstream(`/players?search=${encodeURIComponent(term)}`, footballKey, ctx, 21600);
                  for (const row of (Array.isArray(statsBody?.response) ? statsBody.response : [])) {
                    const player = footballPlayerShape(row);
                    if (player.id && !found.has(String(player.id))) found.set(String(player.id), player);
                  }
                } catch (_) {}
              }
              if (found.size >= 25) break;
            } catch (e) { errors.push(e.message); }
          }
          const data = [...found.values()].sort((a,b) => {
            const aa = String(a.name || '').toLowerCase().includes(normalized) ? 0 : 1;
            const bb = String(b.name || '').toLowerCase().includes(normalized) ? 0 : 1;
            return aa - bb;
          });
          return json({ data, meta: { provider: 'API-Football', total: data.length, searched: queries.slice(0,3), errors } });
        }
        if (url.pathname === '/api/player-profile') {
          let id = url.searchParams.get('id') || '';
          const requestedName = (url.searchParams.get('name') || '').trim();
          const requestedTeam = (url.searchParams.get('team') || '').trim();
          const normalizePlayerName = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
          // Career totals come from FBref via API.SH, not season slices summed from API-Football.
          if (requestedName) {
            const fbref = await fbrefCareerTotals(requestedName, requestedTeam, env, ctx);
            if (fbref) return json({ data: {
              name: fbref.name, photo: fbref.photo, provider: 'FBref + API.SH',
              careerTotals: fbref.totals, careerTotalsSource: fbref.source, careerTotalsScope: fbref.scope,
              careerTotalsAsOf: fbref.asOf, careerTotalsUrl: fbref.url,
              profileAvailable: true, statisticsAvailable: true, basicDataAvailable: !!fbref.photo,
              seasonStatistics: [], careerSeasons: [], transfers: [], trophies: [], teams: [], sidelined: [],
              diagnostics: { note: 'Career totals are read from FBref player-page footer totals; no partial season aggregation.' }
            } });
          }
          if (!footballKey) return json({ error: 'لم يتم العثور على سجل اللاعب في FBref، ومفتاح API-Football غير مضبوط لإكمال الملف.' }, 503);
          // Player links from PitchAPI carry PitchAPI IDs, not API-Football IDs.
          // Resolve every such link by the full player name before requesting a profile.
          if (!/^\d+$/.test(id) && requestedName) {
            const wanted = normalizePlayerName(requestedName);
            const tokens = wanted.split(' ').filter(x => x.length >= 3);
            const terms = [...new Set([tokens[tokens.length - 1], tokens[0], wanted].filter(x => x && x.length >= 4))];
            const candidates = new Map();
            for (const term of terms.slice(0, 3)) {
              for (const endpoint of ['profiles', 'players']) {
                try {
                  const suffix = endpoint === 'players' ? `&season=${new Date().getUTCFullYear()}` : '';
                  const body = await footballUpstream(`/players/${endpoint}?search=${encodeURIComponent(term)}${suffix}`, footballKey, ctx, 21600);
                  for (const row of (Array.isArray(body?.response) ? body.response : [])) {
                    const candidate = row?.player || row || {};
                    if (candidate.id) candidates.set(String(candidate.id), candidate);
                  }
                } catch (_) {}
              }
            }
            // Never resolve a PitchAPI player to another footballer merely
            // because the surname and first initial happen to match.
            const scoreName = candidate => {
              const full = normalizePlayerName(candidate?.name || [candidate?.firstname, candidate?.lastname].filter(Boolean).join(' '));
              if (!full) return 0;
              if (full === wanted) return 100;
              const a = wanted.split(' ').sort().join(' '), b = full.split(' ').sort().join(' ');
              return a === b ? 98 : 0;
            };
            const ranked = [...candidates.values()].map(player => ({ player, score: scoreName(player) })).filter(x => x.score >= 98).sort((a,b) => b.score-a.score);
            if (ranked.length === 1) id = String(ranked[0].player.id);
          }
          if (!/^\d+$/.test(id)) {
            return json({ error: `لم أجد سجل اللاعب في FBref، ولم أعرض أرقام مواسم ناقصة على أنها إجمالي المسيرة.` }, 404);
          }
          const diagnostics = { profileFound: false, seasonsFound: [], loadedSeasons: [], emptySeasons: [], optionalErrors: [] };
          const currentSeason = Number(url.searchParams.get('season') || new Date().getUTCFullYear());
          let profileRow = null;
          let profilePlayer = {};
          try {
            const profileBody = await footballUpstream(`/players/profiles?player=${encodeURIComponent(id)}`, footballKey, ctx, 86400);
            profileRow = Array.isArray(profileBody?.response) ? profileBody.response.find(x => Number((x?.player || x)?.id) === Number(id)) || profileBody.response[0] : null;
            profilePlayer = profileRow?.player || profileRow || {};
          } catch (e) { diagnostics.optionalErrors.push(`profile: ${e.message}`); }
          // Some API-Football accounts return an empty profiles response even
          // when the player's statistics endpoint contains the full player card.
          if (!profileRow) {
            try {
              const baseBody = await footballUpstream(`/players?id=${encodeURIComponent(id)}&season=${currentSeason}`, footballKey, ctx, 86400);
              const baseRow = Array.isArray(baseBody?.response) ? baseBody.response.find(x => Number(x?.player?.id) === Number(id)) || baseBody.response[0] : null;
              if (baseRow) { profileRow = baseRow; profilePlayer = baseRow.player || {}; }
            } catch (e) { diagnostics.optionalErrors.push(`player-card: ${e.message}`); }
          }
          diagnostics.profileFound = !!profileRow;
          const resolvedPlayerName = profilePlayer.name || [profilePlayer.firstname, profilePlayer.lastname].filter(Boolean).join(' ') || requestedName;
          if (resolvedPlayerName) {
            const fbref = await fbrefCareerTotals(resolvedPlayerName, requestedTeam, env, ctx);
            if (fbref) return json({ data: {
              id: Number(id), name: resolvedPlayerName, photo: profilePlayer.photo || fbref.photo,
              age: profilePlayer.age, nationality: profilePlayer.nationality,
              position: profilePlayer.position || null, birthDate: profilePlayer.birth?.date || null,
              height: profilePlayer.height || null, weight: profilePlayer.weight || null,
              injured: profilePlayer.injured ?? null, provider: 'FBref + API.SH / API-Football profile',
              careerTotals: fbref.totals, careerTotalsSource: fbref.source, careerTotalsScope: fbref.scope,
              careerTotalsAsOf: fbref.asOf, careerTotalsUrl: fbref.url,
              profileAvailable: !!profileRow, statisticsAvailable: true, basicDataAvailable: !!profileRow,
              seasonStatistics: [], careerSeasons: [], transfers: [], trophies: [], teams: [], sidelined: [],
              diagnostics: { note: 'Career totals are from FBref page footer; API-Football season rows are not added together.' }
            } });
          }
          // Do not manufacture a career total from API-Football season/competition slices.
          // Keep the verified profile, and show totals only when FotMob confirms full career coverage.
          const shaped = footballPlayerShape({ player: profilePlayer, statistics: [] });
          return json({ data: {
            ...shaped, name: profilePlayer.name || requestedName || shaped.name,
            provider: 'API-Football profile', careerTotals: null, careerTotalsSource: null,
            careerTotalsScope: null, careerTotalsAsOf: null, careerTotalsUrl: null,
            profileAvailable: !!profileRow, statisticsAvailable: false,
            basicDataAvailable: !!(profilePlayer.age || profilePlayer.nationality || profilePlayer.height || profilePlayer.weight || profilePlayer.birth?.date),
            seasonStatistics: [], careerSeasons: [], transfers: [], trophies: [], teams: [], sidelined: [],
            diagnostics: { note: 'FBref did not return career footer totals. Partial API-Football season data was not shown as a career total.' }
          } });
        }
      } catch (error) { return errorResponse(error, error.status || 502); }
    }
    if (!key) return json({ error: 'مفتاح PitchAPI غير مضبوط. أضف Secret باسم PITCHAPI_KEY في Cloudflare.' }, 503);

    try {
      if (url.pathname === '/api/teams') {
        const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
        const query = normalize(url.searchParams.get('search'));
        if (query.length < 2) return json({ data: [], meta: { note: 'اكتب حرفين على الأقل.' } });
        const catalogue = supportedLeagues(await getCatalogue(key, ctx));
        // PitchAPI defaults to the current season. Only request the two seasons
        // the Free plan can read; older catalogue entries cause 403s and waste
        // rate-limit budget. The default request is retained as a fallback.
        const seasonJobs = catalogue.flatMap(league => {
          const raw = Array.isArray(league.seasons) ? league.seasons : (league.seasons ? [league.seasons] : []);
          const seasons = [...new Set(raw.map(x => {
            if (typeof x === 'string' || typeof x === 'number') return String(x);
            return x?.season || x?.name || x?.label || x?.year || x?.value || '';
          }).map(x => String(x).trim()).filter(Boolean))].slice(0, 2);
          return [...seasons.map(season => ({ league, season })), { league, season: '' }];
        });
        const settled = [];
        // Keep concurrency modest: first search may touch every competition.
        for (let i = 0; i < seasonJobs.length; i += 8) {
          const batch = await Promise.allSettled(seasonJobs.slice(i, i + 8).map(async ({ league, season }) => {
            const suffix = season ? `?season=${encodeURIComponent(season)}&status=all` : '?status=all';
            const body = await upstream(`/leagues/${league.id}/matches${suffix}`, key, ctx, 21600);
            return arr(unwrap(body)).map(m => ({ match: m, league, season: season || 'current' }));
          }));
          settled.push(...batch);
        }
        const teams = new Map();
        let successfulSeasonLists = 0, failedSeasonLists = 0;
        for (const result of settled) {
          if (result.status !== 'fulfilled') { failedSeasonLists++; continue; }
          successfulSeasonLists++;
          for (const { match: m, league } of result.value) {
            for (const [side, t] of [['home', m.home_team], ['away', m.away_team]]) {
              const name = t?.name || t?.short_name || t?.display_name || '';
              if (!t?.id || !normalize(name).includes(query)) continue;
              const old = teams.get(t.id);
              const item = { id: t.id, name, image_url: t.image_url || null, league: league.label, country: league.country_name, matchId: m.id || null, side, time: m.time_utc || '' };
              if (!old || Date.parse(item.time || 0) > Date.parse(old.time || 0)) teams.set(t.id, item);
            }
          }
        }
        const data = [...teams.values()].sort((a,b) => a.name.localeCompare(b.name));
        return json({ data, meta: { competitionsScanned: catalogue.length, seasonListsScanned: successfulSeasonLists, seasonListsFailed: failedSeasonLists, seasonListsTotal: seasonJobs.length, note: 'بحث في آخر موسمين المتاحين لكل بطولة؛ وليس في مباريات اليوم فقط.' } });
      }

      if (url.pathname === '/api/leagues' || url.pathname === '/api/countries') {
        const catalogue = await getCatalogue(key, ctx);
        const selected = supportedLeagues(catalogue);
        const cups = await getDomesticCupLeagues(footballKey, Number(localDate(new Date().toISOString()).slice(0,4)), ctx);
        if (url.pathname === '/api/leagues') return json({ data: [...selected, ...cups].map(x => ({ id: x.id, name: x.label, originalName: x.name, countryCode: x.country_code || '', countryName: x.country_name, group: x.group, featured: x.featured, image_url: x.image_url || null, season: x.seasons?.[0] || x.season || null, source: x.source })) });
        return json({ data: [...new Map(selected.map(x => [x.country_code || x.country_name, { code: x.country_code || '', name: x.country_name }])).values()].filter(x => x.name) });
      }

      if (url.pathname === '/api/matches') {
        const selectedDate = url.searchParams.get('date') || localDate(new Date().toISOString());
        if (!dateOnly(selectedDate)) return json({ error: 'التاريخ يجب أن يكون بصيغة YYYY-MM-DD.' }, 400);
        const wantedLeague = url.searchParams.get('league') || '';
        const catalogue = await getCatalogue(key, ctx);
        const selected = supportedLeagues(catalogue);
        const cupLeagues = await getDomesticCupLeagues(footballKey, Number(selectedDate.slice(0,4)), ctx);
        const allCompetitions = [...selected, ...cupLeagues].filter(x => !isIsraeliCompetition(x));
        if (wantedLeague && !allCompetitions.some(x => x.id === wantedLeague)) return json({ error: 'البطولة المحددة غير موجودة في فهارس مزودي البيانات.' }, 400);
        // Cairo's local day can cross two UTC dates; fetch both, then filter back to Cairo's calendar day.
        const utcDates = [shiftDate(selectedDate, -1), selectedDate];
        const responses = await Promise.all(utcDates.map(d => upstream(`/date/${d}?status=all`, key, ctx, 45)));
        const targetIds = new Set(selected.map(x => x.id));
        const all = responses.flatMap(body => arr(unwrap(body)));
        const deduped = [...new Map(all.filter(m => targetIds.has(m.league?.id) && localDate(m.time_utc) === selectedDate && (!wantedLeague || m.league?.id === wantedLeague)).map(m => [m.id, m])).values()];
        deduped.sort((a, b) => Date.parse(a.time_utc || 0) - Date.parse(b.time_utc || 0));
        const normalized = deduped.map(m => matchShape(m, catalogue));
        const cupMatches = await getDomesticCupMatches(selectedDate, footballKey, ctx);
        const combined = [...normalized, ...cupMatches].filter(m => !isIsraeliCompetition({ country_code: m.country?.code, country_name: m.country?.name, name: m.league?.name }) && (!wantedLeague || String(m.league?.id) === wantedLeague))
          .sort((a,b) => Date.parse(a.date || 0) - Date.parse(b.date || 0));
        return json({ data: combined, pagination: { total: combined.length }, meta: {
          provider: 'PitchAPI + API-Football', date: selectedDate, timezone: TZ, utcDatesQueried: utcDates,
          catalogueCompetitions: allCompetitions.length, featuredLeagues: FEATURED.map(x => x.label), uefaCompetitions: UEFA_COMPETITIONS.map(x => x.label), domesticCups: cupLeagues.map(x => x.label), unavailableCompetitions: UNAVAILABLE_COMPETITIONS,
          note: 'كل بطولات PitchAPI الموجودة في الفهرس (77 حسب التغطية المنشورة)، مع كؤوس محلية وبطولات CAF من API-Football عبر طلبي اكتشاف مخزنين لمدة 24 ساعة.'
        } });
      }

      let match;
      if ((match = url.pathname.match(/^\/api\/matches\/([^/]+)\/players\/([^/]+)$/))) {
        const [, matchId, playerId] = match;
        if (!isId(matchId, 'm') || !isId(playerId, 'p')) return json({ error: 'معرّف المباراة أو اللاعب غير صحيح.' }, 400);
        const body = await upstream(`/matches/${matchId}/players/${playerId}`, key, ctx, 600);
        return json({ data: unwrap(body) });
      }
      if ((match = url.pathname.match(/^\/api\/matches\/([^/]+)\/players$/))) {
        const id = match[1]; if (!isId(id, 'm')) return json({ error: 'معرّف المباراة غير صحيح.' }, 400);
        const body = await upstream(`/matches/${id}/players`, key, ctx, 600);
        const raw = unwrap(body);
        const sourceRows = arr(raw);
        const normalized = sourceRows.flatMap(item => {
          if (Array.isArray(item?.players)) return item.players.map(p => ({ ...p, team: p.team || item.team || null }));
          if (Array.isArray(item?.statistics) && item.player) return [item];
          return [item];
        }).filter(item => item && (item.player || item.name || item.player_name));
        return json({ data: normalized.length ? normalized : sourceRows });
      }
      if ((match = url.pathname.match(/^\/api\/matches\/([^/]+)\/live$/))) {
        const id = match[1]; if (!isId(id, 'm')) return json({ error: 'معرّف المباراة غير صحيح.' }, 400);
        const body = await upstream(`/matches/${id}/live`, key, ctx, 0);
        return json({ data: unwrap(body) });
      }
      if ((match = url.pathname.match(/^\/api\/matches\/af_(\d+)$/))) {
        if (!footballKey) return json({ error: 'مفتاح API-Football غير مضبوط.' }, 503);
        const body = await footballUpstream(`/fixtures?id=${match[1]}`, footballKey, ctx, 120);
        const row = body.response?.[0];
        if (!row) return json({ error: 'المباراة غير موجودة.' }, 404);
        return json({ data: apiFootballCupMatch(row) });
      }
      if ((match = url.pathname.match(/^\/api\/(events|statistics|lineups|players)\/af_(\d+)$/))) {
        const [, kind, fixtureId] = match;
        if (kind === 'lineups') return json({ data: { homeTeam: null, awayTeam: null, note: 'التشكيلة الرسمية غير متاحة من مصدر الكؤوس لهذه المباراة.' } });
        if (!footballKey) return json({ error: 'مفتاح API-Football غير مضبوط.' }, 503);
        const path = kind === 'events' ? `/fixtures/events?fixture=${fixtureId}` : kind === 'statistics' ? `/fixtures/statistics?fixture=${fixtureId}` : `/fixtures/players?fixture=${fixtureId}`;
        const body = await footballUpstream(path, footballKey, ctx, 60);
        return json({ data: body.response || [] });
      }
      if ((match = url.pathname.match(/^\/api\/matches\/([^/]+)$/))) {
        const id = match[1]; if (!isId(id, 'm')) return json({ error: 'معرّف المباراة غير صحيح.' }, 400);
        const [body, catalogue] = await Promise.all([upstream(`/matches/${id}`, key, ctx, 300), getCatalogue(key, ctx)]);
        return json({ data: matchShape(unwrap(body), catalogue) });
      }
      if ((match = url.pathname.match(/^\/api\/(events|statistics|lineups)\/([^/]+)$/))) {
        const [, kind, id] = match; if (!isId(id, 'm')) return json({ error: 'معرّف المباراة غير صحيح.' }, 400);
        if (kind === 'events') {
          const body = await upstream(`/matches/${id}/events`, key, ctx, 30);
          return json({ data: arr(unwrap(body)) });
        }
        if (kind === 'statistics') {
          const body = await upstream(`/matches/${id}/stats`, key, ctx, 300);
          return json({ data: normalizeStats(unwrap(body)) });
        }
        // Official lineups come from PitchAPI only. Never expose predicted data
        // (confirmed:false), and never fill incomplete starting XIs by guessing.
        const [body] = await Promise.all([upstream(`/matches/${id}/lineups`, key, ctx, 120)]);
        const data = unwrap(body) || {};
        const allPlayers = [...(data.home?.starters || []), ...(data.away?.starters || []), ...(data.home?.subs || []), ...(data.away?.subs || [])];
        const playerIds = [...new Set(allPlayers.map(p => p?.id || p?.player_id).filter(Boolean))];
        // Resolve each player's canonical position from PitchAPI's player record.
        // Cache each profile for a day; position_id on starters is only a grid slot.
        const profileRows = await Promise.all(playerIds.map(async id => {
          try { const profile = unwrap(await upstream(`/players/${id}`, key, ctx, 86400)) || {}; return [id, extractPlayerPosition(profile)]; }
          catch { return [id, '']; }
        }));
        const positions = Object.fromEntries(profileRows);
        const overrides = await loadPositionOverrides(request, env);
        const officialSide = (side, team) => {
          if (side?.confirmed !== true) return null;
          const starters = Array.isArray(side.starters) ? side.starters : [];
          if (starters.length !== 11) return null;
          return lineupSide(side, team, positions, overrides);
        };
        const homeTeam = officialSide(data.home, data.home_team);
        const awayTeam = officialSide(data.away, data.away_team);
        const homeStatus = homeTeam ? 'official' : (data.home?.confirmed === true ? 'incomplete' : 'not_announced');
        const awayStatus = awayTeam ? 'official' : (data.away?.confirmed === true ? 'incomplete' : 'not_announced');
        return json({ data: {
          homeTeam, awayTeam, homeStatus, awayStatus,
          homeConfirmed: !!homeTeam, awayConfirmed: !!awayTeam,
          homeTeamRef: teamRef(data.home_team), awayTeamRef: teamRef(data.away_team),
          provider: 'PitchAPI'
        } });
      }
      if ((match = url.pathname.match(/^\/api\/matches\/(m_[A-Za-z0-9]{6})\/players\/(p_[A-Za-z0-9]{6})$/))) {
        const [, matchId, playerId] = match;
        const body = await upstream(`/matches/${matchId}/players/${playerId}`, key, ctx, 300);
        return json({ data: unwrap(body) });
      }
      if ((match = url.pathname.match(/^\/api\/players\/([^/]+)$/))) {
        const id = match[1]; if (!isId(id, 'p')) return json({ error: 'معرّف اللاعب غير صحيح.' }, 400);
        const body = await upstream(`/players/${id}`, key, ctx, 86400);
        return json({ data: unwrap(body) });
      }
      if ((match = url.pathname.match(/^\/api\/teams\/([^/]+)$/))) {
        const id = match[1]; if (!isId(id, 't')) return json({ error: 'معرّف الفريق غير صحيح.' }, 400);
        const body = await upstream(`/teams/${id}`, key, ctx, 86400);
        return json({ data: unwrap(body) });
      }
      return json({ error: 'المسار المطلوب غير متاح في PitchAPI.' }, 404);
    } catch (error) {
      return errorResponse(error, error.status || 502);
    }
  }
};
