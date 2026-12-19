const API_BASE = 'https://api.pitchapi.dev/v1';
const TV_GUIDE_BASE = 'https://api.tvguideapi.com/v1';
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
  const raw = String(name || '').trim();
  const n = raw.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
  const c = String(countryCode || '').toUpperCase();
  if (/\b(segunda|laliga\s*2|la liga 2|segunda division|segunda división|laliga hypermotion|segunda federacion|primera federacion)\b/.test(n)) return 'الدوري الإسباني · الدرجة الثانية';
  if (/\b(bundesliga\s*2|2\.?\s*bundesliga|zweite bundesliga|2 bundesliga)\b/.test(n)) return 'الدوري الألماني · الدرجة الثانية';
  if (/\b(serie b)\b/.test(n)) return 'الدوري الإيطالي · الدرجة الثانية';
  if (/\b(ligue 2)\b/.test(n)) return 'الدوري الفرنسي · الدرجة الثانية';
  if (/\b(championship)\b/.test(n) && ['GB','GBR','ENG','UK'].includes(c)) return 'الدوري الإنجليزي · الدرجة الثانية';
  if (/\b(primera division|primera división|laliga ea sports|la liga)\b/.test(n) && ['ES','ESP'].includes(c)) return 'الدوري الإسباني · الدرجة الأولى';
  if (/\b(league one)\b/.test(n) && ['GB','GBR','ENG','UK'].includes(c)) return 'الدوري الإنجليزي · الدرجة الثالثة';
  if (/\b(league two)\b/.test(n) && ['GB','GBR','ENG','UK'].includes(c)) return 'الدوري الإنجليزي · الدرجة الرابعة';
  if (/caf.*champions league|champions league.*africa|africa.*champions league/.test(n)) return 'دوري أبطال أفريقيا';
  if (/champions league/.test(n) && !/africa|caf/.test(n)) return 'دوري أبطال أوروبا';
  if (/europa league/.test(n)) return 'الدوري الأوروبي';
  if (/conference league/.test(n)) return 'دوري المؤتمر الأوروبي';
  if (/world cup/.test(n)) return 'كأس العالم';
  if (/premier league/.test(n) && ['EG','EGY'].includes(c)) return 'الدوري المصري الممتاز';
  if (/premier league/.test(n) && ['GB','GBR','ENG','UK'].includes(c)) return 'الدوري الإنجليزي الممتاز';
  if (/saudi pro league/.test(n)) return 'الدوري السعودي للمحترفين';
  if (/laliga|la liga/.test(n)) return 'الدوري الإسباني · الدرجة الأولى';
  if (/bundesliga/.test(n) && ['DE','DEU','GER'].includes(c)) return 'الدوري الألماني · الدرجة الأولى';
  if (/serie a/.test(n) && ['IT','ITA'].includes(c)) return 'الدوري الإيطالي · الدرجة الأولى';
  if (/ligue 1/.test(n)) return 'الدوري الفرنسي · الدرجة الأولى';
  if (/cup|copa|pokal|coupe/.test(n)) return raw.replace(/\bCup\b/i, 'كأس');
  return raw || 'بطولة غير محددة';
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
  const division = catalog.division_name || catalog.division || catalog.tier_name || catalog.tier || catalog.level_name || catalog.level || catalog.stage || catalog.sub_name || '';
  const divisionText = typeof division === 'object' ? (division.name || division.label || '') : String(division || '');
  const baseName = competitionLabel(name, countryCode);
  const displayName = divisionText && !baseName.toLowerCase().includes(divisionText.toLowerCase()) ? `${baseName} · ${divisionText}` : baseName;
  return {
    id: league.id || catalog.id || null,
    name: displayName,
    originalName: name,
    group: divisionText || competitionGroup(name, countryCode),
    image_url: league.image_url || catalog.image_url || null,
    country: countryLabel(countryCode, catalog.country_name || league.country_name || ''),
    country_code: countryCode
  };
}
function statusInfo(raw, kickoffIso = '') {
  const s = String(raw || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (/postpon/.test(s)) return { category: 'upcoming', description: 'مؤجلة' };
  if (/cancel|abandon/.test(s)) return { category: 'finished', description: 'ملغاة' };
  if (/finished|full.?time|after.?penalt|awarded|ended|(^|_)ft($|_)/.test(s)) return { category: 'finished', description: 'انتهت' };
  if (/live|in.?play|in.?progress|first.?half|second.?half|half.?time|extra.?time|penalt|(^|_)(1h|2h|ht)($|_)/.test(s)) return { category: 'live', description: 'مباشرة' };
  if (/not.?started|scheduled|upcoming|pre.?match|(^|_)ns($|_)/.test(s)) {
    const kickoff = Date.parse(kickoffIso || '');
    const age = Date.now() - kickoff;
    if (Number.isFinite(kickoff) && age >= 10 * 60 * 1000 && age <= 4 * 60 * 60 * 1000) return { category: 'live', description: 'مباشرة' };
    return { category: 'upcoming', description: 'لم تبدأ' };
  }
  return { category: 'upcoming', description: 'لم تبدأ' };
}
function scorePair(source) {
  if (!source || typeof source !== 'object') return null;
  const candidates = [source, source.score, source.scores, source.result, source.current_score, source.state?.score,
    source.score?.current, source.live?.score, source.match?.score].filter(Boolean);
  for (const item of candidates) {
    if (Array.isArray(item)) {
      const home = item.find(x => /home|local/i.test(String(x?.side || x?.participant || x?.team || x?.name || '')));
      const away = item.find(x => /away|visitor|guest/i.test(String(x?.side || x?.participant || x?.team || x?.name || '')));
      const hv = home?.score?.goals ?? home?.score?.current ?? home?.score ?? home?.goals ?? home?.value;
      const av = away?.score?.goals ?? away?.score?.current ?? away?.score ?? away?.goals ?? away?.value;
      if (hv != null && av != null && Number.isFinite(Number(hv)) && Number.isFinite(Number(av))) return [Number(hv), Number(av)];
      continue;
    }
    if (typeof item !== 'object') continue;
    const h = item.score_home ?? item.home_score ?? item.home ?? item.home_team ?? item.localteam ?? item.local_score;
    const a = item.score_away ?? item.away_score ?? item.away ?? item.away_team ?? item.visitorteam ?? item.away_score;
    const hv = typeof h === 'object' ? (h.current ?? h.goals ?? h.score ?? h.value) : h;
    const av = typeof a === 'object' ? (a.current ?? a.goals ?? a.score ?? a.value) : a;
    if (hv != null && av != null && Number.isFinite(Number(hv)) && Number.isFinite(Number(av))) return [Number(hv), Number(av)];
  }
  return null;
}
function matchVenue(match) {
  const keys = ['stadium', 'venue', 'ground', 'arena', 'facility', 'stadium_name', 'venue_name', 'ground_name', 'stadiumName', 'venueName', 'groundName'];
  const seen = new Set();
  const visit = (value, depth = 0) => {
    if (value == null || depth > 4) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value !== 'object' || seen.has(value)) return '';
    seen.add(value);
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = visit(item, depth + 1);
        if (found) return found;
      }
      return '';
    }
    for (const key of ['name', 'stadium_name', 'venue_name', 'ground_name', 'title', 'label', 'display_name', 'short_name']) {
      const candidate = value[key];
      if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
    }
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const found = visit(value[key], depth + 1);
        if (found) return found;
      }
    }
    for (const key of ['match', 'fixture', 'event', 'data', 'details']) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const found = visit(value[key], depth + 1);
        if (found) return found;
      }
    }
    return '';
  };
  return visit(match);
}
function matchShape(m, catalogue = []) {
  const home = teamRef(m.home_team), away = teamRef(m.away_team), league = leagueRef(m.league, catalogue);
  const statusParts = [typeof m.status === 'string' ? m.status : '', m.status?.short, m.status?.code, m.status?.name, m.status?.description, m.status?.category, m.state?.short, m.state?.code, m.state?.name, m.state?.description, m.state?.category, m.status_code, m.status_name, m.state_code].filter(Boolean);
  const rawStatus = statusParts.join(' ');
  const stateHint = [m.state?.category, m.state?.code, m.state?.short, m.state?.name, m.state?.description, m.state_code].filter(Boolean).join(' ');
  const stateResult = statusInfo(stateHint, m.time_utc);
  const rawResult = statusInfo(rawStatus, m.time_utc);
  const st = stateResult.category === 'live' || stateResult.category === 'finished' ? stateResult : rawResult;
  const pair = scorePair(m);
  const score = st.category === 'upcoming' ? '—' : pair ? `${pair[0]} - ${pair[1]}` : '—';
  return {
    id: m.id, matchId: m.id, date: m.time_utc || null, startDate: m.time_utc || null,
    status: { short: rawStatus, description: st.description },
    state: { description: st.description, category: st.category, score: { current: score } },
    homeTeam: home, awayTeam: away, league: { id: league.id, name: league.name, group: league.group, image_url: league.image_url },
    country: { name: league.country, code: m.league?.country_code || catalogue.find(x => x.id === m.league?.id)?.country_code || '' },
    score: { current: score }, rawStatus: m.status || null, venue: matchVenue(m) || null, stadium: matchVenue(m) || null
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
function playerImageUrl(...sources) {
  const queue = [...sources].filter(Boolean), seen = new Set();
  while (queue.length) {
    const value = queue.shift();
    if (!value || typeof value !== 'object' || seen.has(value)) continue;
    seen.add(value);
    if (Array.isArray(value)) { queue.push(...value); continue; }
    for (const key of ['image_url','photo_url','photoUrl','imageUrl','avatar_url','avatar','photo','image','picture','logo','url','src','original','large','default','medium','thumbnail','profile_image','headshot','player_image']) {
      const candidate = value[key];
      if (typeof candidate === 'string' && /^https?:\/\//i.test(candidate)) return candidate;
      if (candidate && typeof candidate === 'object') queue.push(candidate);
    }
    for (const [key, child] of Object.entries(value)) {
      if (child && typeof child === 'object' && /player|profile|data|image|photo|media|avatar|picture|person|entity/i.test(key)) queue.push(child);
    }
  }
  return null;
}
function playerLink(p, positions = {}, overrides = {}, profiles = {}) {
  const person = p?.player && typeof p.player === 'object' ? p.player : p;
  const id = p?.id || p?.player_id || person?.id || person?.player_id || null;
  const name = p?.name || p?.full_name || person?.name || person?.full_name || 'لاعب';
  const byId = id ? overrides.byId?.[String(id)] : null;
  const byName = overrides.byName?.[normalizePlayerName(name)];
  const manual = byId || byName || null;
  const profile = profiles[id] || {};
  const position = positions[id] || profile.position || p?.position || p?.position_name || null;
  const role = manual?.role || providerRole(position);
  return { id, name, image_url: playerImageUrl(p, person, profile), number: p?.shirt_number ?? p?.number ?? person?.shirt_number ?? person?.number ?? null, position_id: p?.position_id ?? person?.position_id ?? null, position, role };
}
function lineupSide(side, team, positions = {}, overrides = {}, profiles = {}) {
  if (!side) return null;
  const starters = Array.isArray(side.starters) ? side.starters : [];
  const groups = new Map();
  for (const p of starters) {
    const key = Number.isFinite(Number(p.pitch_y)) ? Number(p.pitch_y).toFixed(3) : '0';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...playerLink(p, positions, overrides, profiles), pitch_x: p.pitch_x, pitch_y: p.pitch_y, is_captain: !!p.is_captain });
  }
  const ordered = starters.map(p => ({ ...playerLink(p, positions, overrides, profiles), pitch_x: Number(p.pitch_x), pitch_y: Number(p.pitch_y), is_captain: !!p.is_captain }))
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
    substitutes: (side.subs || []).map(p => ({ ...playerLink(p, positions, overrides, profiles), position: p.position_id == null ? (positions[p.id || p.player_id] || null) : `رمز المركز ${p.position_id}` }))
  };
}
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
  BUILTIN_POSITION_OVERRIDES.forEach(add);
  try {
    const assetUrl = new URL('/player-position-overrides.json', request.url);
    const response = await env.ASSETS.fetch(new Request(assetUrl));
    if (response.ok) {
      const data = await response.json();
      (Array.isArray(data.manualOverrides) ? data.manualOverrides : []).forEach(add);
    }
  } catch {  }
  return { byId, byName };
}
function normalizeStats(data) {
  const source = unwrap(data) || {};
  const rawPeriods = Array.isArray(source) ? source : Array.isArray(source.periods) ? source.periods : [];
  const periods = rawPeriods.map((period, index) => ({
    period: period.period || period.name || period.title || `الفترة ${index + 1}`,
    groups: (Array.isArray(period.groups) ? period.groups : []).map(group => ({
      name: group.group_name || group.name || group.title || 'إحصائيات',
      items: (Array.isArray(group.items) ? group.items : Array.isArray(group.stats) ? group.stats : []).map(item => ({
        key: item.key || item.type || item.name || item.title,
        title: item.title || item.name || item.type || item.key,
        home: item.home ?? item.home_value ?? item.homeTeam ?? item.values?.home ?? null,
        away: item.away ?? item.away_value ?? item.awayTeam ?? item.values?.away ?? null,
        format_type: item.format_type || item.format || null
      }))
    }))
  }));
  const stats = Array.isArray(source.stats) ? source.stats.map(item => ({
    key: item.key || item.type || item.name,
    title: item.title || item.name || item.type || item.key,
    home: item.home ?? item.home_value ?? item.values?.home ?? null,
    away: item.away ?? item.away_value ?? item.values?.away ?? null,
    format_type: item.format_type || item.format || null
  })) : [];
  return { periods, stats };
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
async function tvGuideRequest(path, key, ttl = 0) {
  const url = `${TV_GUIDE_BASE}${path}`;
  const cacheKey = new Request(url, { method: 'GET' });
  if (ttl > 0 && typeof caches !== 'undefined' && caches.default) {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached.json();
  }
  const response = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } });
  let body;
  try { body = await response.json(); }
  catch { throw Object.assign(new Error('استجابة غير صالحة من TV Guide.'), { status: 502 }); }
  if (!response.ok || body?.error) {
    const e = body?.error || {};
    throw Object.assign(new Error(e.message || `TV Guide HTTP ${response.status}`), { status: response.status || 502, code: e.code });
  }
  if (ttl > 0 && typeof caches !== 'undefined' && caches.default) {
    const cachedResponse = new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } });
    await caches.default.put(cacheKey, cachedResponse);
  }
  return body;
}
function normalizeBroadcastTeam(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(fc|cf|sc|afc|club)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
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


export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
    if (url.pathname === '/api/health') {
      const configured = !!env.PITCHAPI_KEY;
      return json({ ok: configured, configured, playerProviderConfigured: !!env.API_FOOTBALL_KEY, playerCareerProviderConfigured: false, providers: { matches: 'PitchAPI only', players: 'API-Football basic profiles only' }, provider: 'PitchAPI', plan: 'Configured provider plan', quota: '15,000 requests/day; 600/min; live snapshot 60/min', capabilities: {
        fixtures: true, liveSnapshot: true, events: true, lineups: true, matchTeamStatistics: true,
        perMatchPlayerStatistics: true, playerProfilesById: true, playerNameSearch: true,
        seasonCareerStatistics: false, transfers: false, trophies: false, aiAssistant: false
      }, featuredLeagues: FEATURED.map(x => x.key), competitions: 'all competitions returned by the PitchAPI catalogue; no API-Football requests are made for match data' });
    }
    const key = env.PITCHAPI_KEY;
    const footballKey = env.API_FOOTBALL_KEY;
    const tvGuideKey = env.TV_GUIDE_API_KEY;
    if (url.pathname.startsWith('/api/player-')) {
      if (!footballKey) return json({ error: 'مفتاح API-Football غير مضبوط. أضف Secret باسم API_FOOTBALL_KEY في Cloudflare.' }, 503);
      try {
        if (url.pathname === '/api/player-search') {
          const q = (url.searchParams.get('search') || '').trim();
          if (q.length < 2) return json({ data: [], meta: { note: 'اكتب حرفين على الأقل.' } });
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
          const normalizePlayerName = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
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
          if (!/^\d+$/.test(id)) return json({ error: `لم أجد تطابقًا موثوقًا في API-Football للاعب: ${requestedName || 'اللاعب'}. لن أعرض بيانات لاعب آخر بالخطأ.` }, 404);
          let profileRow = null;
          let profilePlayer = {};
          try {
            const profileBody = await footballUpstream(`/players/profiles?player=${encodeURIComponent(id)}`, footballKey, ctx, 86400);
            profileRow = Array.isArray(profileBody?.response) ? profileBody.response.find(x => Number((x?.player || x)?.id) === Number(id)) || profileBody.response[0] : null;
            profilePlayer = profileRow?.player || profileRow || {};
          } catch (_) {}
          if (!profileRow) {
            try {
              const baseBody = await footballUpstream(`/players?id=${encodeURIComponent(id)}&season=${new Date().getUTCFullYear()}`, footballKey, ctx, 86400);
              const baseRow = Array.isArray(baseBody?.response) ? baseBody.response.find(x => Number(x?.player?.id) === Number(id)) || baseBody.response[0] : null;
              if (baseRow) { profileRow = baseRow; profilePlayer = baseRow.player || {}; }
            } catch (_) {}
          }
          const shaped = footballPlayerShape({ player: profilePlayer, statistics: [] });
          return json({ data: { ...shaped, provider: 'API-Football', profileAvailable: !!profileRow,
            basicDataAvailable: !!(profilePlayer.age || profilePlayer.nationality || profilePlayer.height || profilePlayer.weight || profilePlayer.birth?.date) } });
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
        const seasonJobs = catalogue.flatMap(league => {
          const raw = Array.isArray(league.seasons) ? league.seasons : (league.seasons ? [league.seasons] : []);
          const seasons = [...new Set(raw.map(x => {
            if (typeof x === 'string' || typeof x === 'number') return String(x);
            return x?.season || x?.name || x?.label || x?.year || x?.value || '';
          }).map(x => String(x).trim()).filter(Boolean))].slice(0, 2);
          return [...seasons.map(season => ({ league, season })), { league, season: '' }];
        });
        const settled = [];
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
        if (url.pathname === '/api/leagues') return json({ data: selected.map(x => ({ id: x.id, name: x.label, originalName: x.name, countryCode: x.country_code || '', countryName: x.country_name, group: x.group, featured: x.featured, image_url: x.image_url || null, season: x.seasons?.[0] || x.season || null, source: 'PitchAPI' })) });
        return json({ data: [...new Map(selected.map(x => [x.country_code || x.country_name, { code: x.country_code || '', name: x.country_name }])).values()].filter(x => x.name) });
      }

      if (url.pathname === '/api/matches') {
        const selectedDate = url.searchParams.get('date') || localDate(new Date().toISOString());
        if (!dateOnly(selectedDate)) return json({ error: 'التاريخ يجب أن يكون بصيغة YYYY-MM-DD.' }, 400);
        const wantedLeague = url.searchParams.get('league') || '';
        const catalogue = await getCatalogue(key, ctx);
        const selected = supportedLeagues(catalogue);
        const allCompetitions = selected.filter(x => !isIsraeliCompetition(x));
        if (wantedLeague && !allCompetitions.some(x => x.id === wantedLeague)) return json({ error: 'البطولة المحددة غير موجودة في فهرس PitchAPI.' }, 400);
        const utcDates = [shiftDate(selectedDate, -1), selectedDate];
        const responses = await Promise.all(utcDates.map(d => upstream(`/date/${d}?status=all`, key, ctx, 45)));
        const targetIds = new Set(selected.map(x => x.id));
        const all = responses.flatMap(body => arr(unwrap(body)));
        const deduped = [...new Map(all.filter(m => targetIds.has(m.league?.id) && localDate(m.time_utc) === selectedDate && (!wantedLeague || m.league?.id === wantedLeague)).map(m => [m.id, m])).values()];
        deduped.sort((a, b) => Date.parse(a.time_utc || 0) - Date.parse(b.time_utc || 0));
        const normalized = deduped.map(m => matchShape(m, catalogue));
        const combined = normalized.filter(m => !isIsraeliCompetition({ country_code: m.country?.code, country_name: m.country?.name, name: m.league?.name }) && (!wantedLeague || String(m.league?.id) === wantedLeague))
          .sort((a,b) => Date.parse(a.date || 0) - Date.parse(b.date || 0));
        return json({ data: combined, pagination: { total: combined.length }, meta: {
          provider: 'PitchAPI', date: selectedDate, timezone: TZ, utcDatesQueried: utcDates,
          catalogueCompetitions: allCompetitions.length, featuredLeagues: FEATURED.map(x => x.label), uefaCompetitions: UEFA_COMPETITIONS.map(x => x.label), unavailableCompetitions: UNAVAILABLE_COMPETITIONS,
          note: 'بيانات المباريات والبطولات من PitchAPI فقط؛ لا يتم استدعاء API-Football في مسار المباريات.'
        } });
      }

      let match;
      if ((match = url.pathname.match(/^\/api\/matches\/([^/]+)\/broadcasts$/))) {
        const id = match[1];
        if (!isId(id, 'm')) return json({ error: 'معرّف المباراة غير صحيح.' }, 400);
        const params = new URL(request.url).searchParams;
        let matchBody = {};
        try { matchBody = unwrap(await upstream(`/matches/${id}`, key, ctx, 300)) || {}; } catch {}
        const homeName = params.get('home') || matchBody.home_team?.name || matchBody.home?.name || matchBody.home_team_name || '';
        const awayName = params.get('away') || matchBody.away_team?.name || matchBody.away?.name || matchBody.away_team_name || '';
        const matchDate = params.get('date') || matchBody.time_utc || matchBody.date || '';
        const pitchVenue = matchVenue(matchBody) || matchVenue({ venue: params.get('venue') || '' });
        if (!tvGuideKey) return json({ data: [], venue: pitchVenue ? { name: pitchVenue } : null, available: false, reason: 'TV_GUIDE_API_KEY_MISSING' });
        if (!homeName || !awayName || !matchDate) return json({ data: [], venue: pitchVenue ? { name: pitchVenue } : null, available: false, reason: 'MATCH_DATA_INCOMPLETE' });
        const dates = [...new Set([String(matchDate).slice(0, 10), localDate(matchDate, TZ)].filter(dateOnly))];
        let tvGuideFailure = '';
        const eventLists = await Promise.all(dates.map(async date => {
          try {
            const body = await tvGuideRequest(`/events?sport=football&date=${encodeURIComponent(date)}`, tvGuideKey, 120);
            return arr(unwrap(body));
          } catch (error) {
            tvGuideFailure = error.code || error.message || 'TV_GUIDE_REQUEST_FAILED';
            return [];
          }
        }));
        const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(fc|cf|sc|afc|club|the)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
        const tokens = value => normalize(value).split(' ').filter(word => word.length > 1);
        const similarity = (left, right) => {
          const a = tokens(left), b = tokens(right);
          if (!a.length || !b.length) return 0;
          if (normalize(left) === normalize(right)) return 1;
          const overlap = a.filter(word => b.some(other => word === other || (word.length > 3 && other.length > 3 && (word.includes(other) || other.includes(word))))).length;
          return overlap / Math.max(a.length, b.length);
        };
        const candidates = [...new Map(eventLists.flat().filter(event => event?.id).map(event => [event.id, event])).values()].map(event => {
          const directHome = similarity(event.home, homeName);
          const directAway = similarity(event.away, awayName);
          const reverseHome = similarity(event.home, awayName);
          const reverseAway = similarity(event.away, homeName);
          const direct = (directHome + directAway) / 2;
          const reverse = (reverseHome + reverseAway) / 2;
          const timeGap = Math.abs(Date.parse(event.start || '') - Date.parse(matchDate));
          return { event, score: Math.max(direct, reverse), timeGap };
        }).filter(row => row.score >= 0.5 && Number.isFinite(row.timeGap) && row.timeGap <= 18 * 60 * 60 * 1000);
        if (!candidates.length) return json({ data: [], venue: pitchVenue ? { name: pitchVenue } : null, available: true, reason: tvGuideFailure || 'NO_MATCHING_TV_EVENT' });
        const selectedEvent = candidates.sort((a, b) => (b.score - a.score) || (a.timeGap - b.timeGap))[0].event;
        const eventDetails = await tvGuideRequest(`/events/${encodeURIComponent(selectedEvent.id)}`, tvGuideKey, 120).catch(() => null);
        const eventData = unwrap(eventDetails) || selectedEvent;
        const broadcastsBody = await tvGuideRequest(`/events/${encodeURIComponent(selectedEvent.id)}/broadcasts?country=EG`, tvGuideKey, 120).catch(() => null);
        const eventBroadcasts = Array.isArray(eventData.broadcasts) ? eventData.broadcasts : [];
        const endpointBroadcasts = arr(unwrap(broadcastsBody));
        const broadcasts = [...new Map([...eventBroadcasts, ...endpointBroadcasts].filter(item => String(item.country || '').toUpperCase() === 'EG' && item.kind !== 'repeat').map(item => [`${item.channel?.id || item.channel || item.name || ''}:${item.country || ''}`, item])).values()];
        const channels = await Promise.all(broadcasts.map(async item => {
          try {
            if (item.name) return { name: item.name, logo: item.logo || null };
            const channelId = typeof item.channel === 'string' ? item.channel : item.channel?.id;
            if (!channelId) return null;
            const channelBody = await tvGuideRequest(`/channels/${encodeURIComponent(channelId)}`, tvGuideKey, 86400);
            const channel = unwrap(channelBody) || {};
            return channel.name ? { name: channel.name, logo: channel.logo || null } : null;
          } catch { return null; }
        }));
        const eventVenue = matchVenue({ venue: eventData.venue }) || matchVenue(eventData);
        return json({ data: [...new Map(channels.filter(Boolean).map(channel => [channel.name, channel])).values()], venue: pitchVenue ? { name: pitchVenue } : eventVenue ? { name: eventVenue } : null, available: true, matchedEvent: selectedEvent.id });
      }
      if ((match = url.pathname.match(/^\/api\/matches\/([^/]+)\/live$/))) {
        const id = match[1]; if (!isId(id, 'm')) return json({ error: 'معرّف المباراة غير صحيح.' }, 400);
        const body = await upstream(`/matches/${id}/live`, key, ctx, 0);
        return json({ data: unwrap(body) });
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
        const [body] = await Promise.all([upstream(`/matches/${id}/lineups`, key, ctx, 120)]);
        const data = unwrap(body) || {};
        const allPlayers = [...(data.home?.starters || []), ...(data.away?.starters || []), ...(data.home?.subs || []), ...(data.away?.subs || [])];
        const playerIds = [...new Set(allPlayers.map(p => p?.id || p?.player_id || p?.player?.id || p?.player?.player_id).filter(Boolean))];
        const profileRows = await Promise.all(playerIds.map(async id => {
          try {
            const raw = unwrap(await upstream(`/players/${id}`, key, ctx, 86400)) || {};
            const profile = raw.player || raw.profile || raw;
            return [id, { position: extractPlayerPosition(raw), image_url: playerImageUrl(raw, profile) }];
          } catch { return [id, { position: '', image_url: null }]; }
        }));
        const profiles = Object.fromEntries(profileRows);
        const positions = Object.fromEntries(profileRows.map(([id, profile]) => [id, profile.position]));
        const overrides = await loadPositionOverrides(request, env);
        const availableSide = (side, team) => {
          const starters = Array.isArray(side?.starters) ? side.starters : [];
          return starters.length ? lineupSide(side, team, positions, overrides, profiles) : null;
        };
        const homeTeam = availableSide(data.home, data.home_team);
        const awayTeam = availableSide(data.away, data.away_team);
        const homeStatus = homeTeam ? (homeTeam.confirmed ? 'official' : 'predicted') : 'not_announced';
        const awayStatus = awayTeam ? (awayTeam.confirmed ? 'official' : 'predicted') : 'not_announced';
        return json({ data: {
          homeTeam, awayTeam, homeStatus, awayStatus,
          homeConfirmed: homeTeam?.confirmed === true, awayConfirmed: awayTeam?.confirmed === true,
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
