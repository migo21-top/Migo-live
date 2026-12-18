const dict = {
  ar: {
    home: 'الرئيسية', players: 'اللاعبون', ai: 'المساعد الذكي',
    eyebrow: 'منصة كرة القدم الشاملة',
    headline: 'كل لاعب. كل موسم.<br><span style="color:var(--green)">كل الحكاية.</span>',
    sub: 'اكتشف مسيرة لاعبي كرة القدم وإحصائياتهم عبر Highlightly، أو اسأل مساعدك الذكي.',
    search: 'ابحث باسم اللاعب...', searchBtn: 'ابحث عن لاعب',
    featured: 'بحث سريع عن اللاعبين', playersTitle: 'استكشف اللاعبين',
    playersSub: 'ابحث في قاعدة بيانات Highlightly.',
    empty: 'لا توجد نتائج أو البيانات غير متاحة.',
    aiTitle: 'PLAYR AI ✦', aiSub: 'مساعد متخصص في كرة القدم متصل ببيانات Highlightly الحية.',
    question: 'مثلاً: احكيلي عن Mohamed Salah...',
    send: 'إرسال السؤال', goals: 'الأهداف', apps: 'المشاركات', assists: 'التمريرات الحاسمة',
    age: 'العمر', career: 'المسيرة والأندية', club: 'النادي الحالي', pos: 'المركز',
    back: 'العودة للاعبين', foot: 'PLAYR — البيانات تُجلب من Highlightly عبر Cloudflare Worker.'
  },
  en: {
    home: 'Home', players: 'Players', ai: 'AI Assistant',
    eyebrow: 'THE FOOTBALL KNOWLEDGE PLATFORM',
    headline: 'Every player. Every season.<br><span style="color:var(--green)">Every story.</span>',
    sub: 'Explore football careers and stats via Highlightly, or ask your AI assistant.',
    search: 'Search by player name...', searchBtn: 'Find player',
    featured: 'Quick player search', playersTitle: 'Explore players',
    playersSub: 'Search the Highlightly database.',
    empty: 'No results or data unavailable.',
    aiTitle: 'PLAYR AI ✦', aiSub: 'A football-specialist assistant connected to Highlightly.',
    question: 'Example: Tell me about Mohamed Salah...',
    send: 'Send question', goals: 'Goals', apps: 'Appearances', assists: 'Assists',
    age: 'Age', career: 'Career & clubs', club: 'Current club', pos: 'Position',
    back: 'Back to players', foot: 'PLAYR — Data is fetched from Highlightly via Cloudflare Worker.'
  }
};

let lang = localStorage.getItem('playr-lang') || 'ar';
function T(k) { return (dict[lang] && dict[lang][k]) || k; }

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.innerHTML = T(e.dataset.t); });
  document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = T(e.dataset.ph); });
  document.querySelectorAll('[data-lang]').forEach(e => { e.textContent = lang === 'ar' ? 'English' : 'العربية'; });
}

function toggleLang() {
  lang = lang === 'ar' ? 'en' : 'ar';
  localStorage.setItem('playr-lang', lang);
  location.reload();
}

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function extractRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.players)) return payload.players;
  if (Array.isArray(payload?.matches)) return payload.matches;
  return [];
}

function pickPlayerFields(raw) {
  const p = raw?.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : (raw || {});
  const stats = p.statistics || p.stats || {};
  const dob = p.dateOfBirth || p.birthDate || null;
  const age = p.age ?? (dob ? Math.max(0, Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000))) : null);
  const club = p.team?.name || p.club?.name || p.currentTeam?.name || (typeof p.club === 'string' ? p.club : '');
  const nat = p.nationality?.name || p.country?.name || (typeof p.nationality === 'string' ? p.nationality : '') || (typeof p.country === 'string' ? p.country : '');
  const pos = p.position?.name || p.position || '';
  const goals = p.goals ?? stats.goals ?? stats.totalGoals ?? null;
  const apps = p.appearances ?? p.matches ?? stats.appearances ?? stats.matches ?? null;
  const assists = p.assists ?? stats.assists ?? null;
  const career = Array.isArray(p.career) ? p.career : (Array.isArray(p.transfers) ? p.transfers : []);
  const trophies = Array.isArray(p.trophies) ? p.trophies : (Array.isArray(p.achievements) ? p.achievements : []);
  return {
    id: p.id ?? p.playerId ?? '',
    name: p.name || p.fullName || '',
    fullName: p.fullName || '',
    logo: p.logo || p.photo || p.image || '',
    nationality: nat, age, position: pos, club, goals, apps, assists, career, trophies
  };
}

async function fetchPlayerById(id) {
  const r = await fetch(`/api/players/${encodeURIComponent(id)}`);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error || d?.message || `HTTP ${r.status}`);
  const info = pickPlayerFields(d);
  if (info.goals == null && info.apps == null && info.assists == null) {
    try {
      const sr = await fetch(`/api/players/${encodeURIComponent(id)}/statistics`);
      if (sr.ok) {
        const sd = await sr.json().catch(() => ({}));
        const s = sd?.data && typeof sd.data === 'object' ? sd.data : sd;
        info.goals = s?.goals ?? s?.totalGoals ?? info.goals;
        info.apps = s?.appearances ?? s?.matches ?? info.apps;
        info.assists = s?.assists ?? info.assists;
      }
    } catch {}
  }
  return info;
}

function initHomeSearch() {
  const input = document.getElementById('search');
  const grid = document.getElementById('players-grid');
  if (!input || !grid) return;
  grid.innerHTML = `<div class="panel muted" style="grid-column:1/-1">ابحث باسم اللاعب للوصول إلى ملفه الحقيقي من Highlightly.</div>`;
  const go = () => {
    const q = input.value.trim();
    if (q) location.href = `players.html?q=${encodeURIComponent(q)}`;
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  const btn = document.querySelector('.hero .search .btn');
  if (btn && btn.tagName === 'A') {
    btn.addEventListener('click', e => {
      const q = input.value.trim();
      if (q) { e.preventDefault(); go(); }
    });
  }
}

function initPlayersPage() {
  const grid = document.getElementById('players-api-grid');
  if (!grid) return;
  const input = document.getElementById('player-search-input');
  const btn = document.getElementById('player-search-btn');
  const status = document.getElementById('players-status');
  const comparePanel = document.getElementById('compare-panel');
  const compareContent = document.getElementById('compare-content');
  const clearCompareBtn = document.getElementById('clear-compare-btn');
  let compareList = [];
  let latestRows = [];
  let timer = null;

  function renderCompare() {
    if (!comparePanel || !compareContent) return;
    if (!compareList.length) { comparePanel.hidden = true; compareContent.innerHTML = ''; return; }
    comparePanel.hidden = false;
    const cols = compareList.slice(0, 2);
    const val = v => (v === 0 ? 0 : (v || v === false ? v : 'غير متاح'));
    compareContent.innerHTML = `<div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>البند</th>${cols.map(p => `<th><a href="player.html?id=${escHtml(p.id)}">${escHtml(p.name)}</a></th>`).join('')}</tr></thead><tbody>
      <tr><td>الجنسية</td>${cols.map(p => `<td>${escHtml(val(p.nationality))}</td>`).join('')}</tr>
      <tr><td>العمر</td>${cols.map(p => `<td>${escHtml(val(p.age))}</td>`).join('')}</tr>
      <tr><td>المركز</td>${cols.map(p => `<td>${escHtml(val(p.position))}</td>`).join('')}</tr>
      <tr><td>النادي</td>${cols.map(p => `<td>${escHtml(val(p.club))}</td>`).join('')}</tr>
      <tr><td>المشاركات</td>${cols.map(p => `<td>${escHtml(val(p.apps))}</td>`).join('')}</tr>
      <tr><td>الأهداف</td>${cols.map(p => `<td>${escHtml(val(p.goals))}</td>`).join('')}</tr>
      <tr><td>التمريرات الحاسمة</td>${cols.map(p => `<td>${escHtml(val(p.assists))}</td>`).join('')}</tr>
    </tbody></table></div>`;
  }

  async function addToCompare(id) {
    if (compareList.some(x => String(x.id) === String(id))) return;
    if (compareList.length >= 2) compareList.shift();
    const base = latestRows.find(x => String(x.id ?? x.playerId ?? '') === String(id));
    try {
      const full = await fetchPlayerById(id);
      compareList.push({ ...pickPlayerFields(base), ...full, name: full.name || base?.name || 'لاعب' });
    } catch {
      if (base) compareList.push(pickPlayerFields(base));
    }
    renderCompare();
  }

  async function search() {
    const q = (input?.value || '').trim();
    if (!q) { status.textContent = 'اكتب اسم لاعب للبحث.'; grid.innerHTML = ''; return; }
    status.textContent = 'جارٍ البحث عن اللاعبين...';
    grid.innerHTML = '';
    try {
      const r = await fetch(`/api/players?name=${encodeURIComponent(q)}&limit=24`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error || d?.message || `HTTP ${r.status}`);
      const rows = extractRows(d);
      latestRows = rows;
      if (!rows.length) { status.textContent = 'لم يتم العثور على لاعبين بهذا الاسم.'; return; }
      status.textContent = `تم العثور على ${rows.length} لاعب`;
      grid.innerHTML = rows.map(raw => {
        const p = pickPlayerFields(raw);
        return `<article class="player">
          <div class="player-top">
            <div class="avatar">${p.logo ? `<img src="${escHtml(p.logo)}" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:12px" loading="lazy">` : '⚽'}</div>
            <div><h3><a href="player.html?id=${escHtml(p.id)}">${escHtml(p.name || 'لاعب')}</a></h3><small>${escHtml(p.club || 'النادي غير متاح')} · ${escHtml(p.position || 'المركز غير متاح')}</small></div>
            <span class="tag">#${escHtml(p.id)}</span>
          </div>
          <div class="player-actions">
            <a class="btn" href="player.html?id=${escHtml(p.id)}">فتح الملف</a>
            <button class="btn compare-btn" type="button" data-id="${escHtml(p.id)}">مقارنة</button>
          </div>
        </article>`;
      }).join('');
      grid.querySelectorAll('.compare-btn').forEach(b => b.addEventListener('click', () => addToCompare(b.dataset.id)));
    } catch (e) {
      status.textContent = 'تعذر تحميل اللاعبين: ' + e.message;
    }
  }

  clearCompareBtn?.addEventListener('click', () => { compareList = []; renderCompare(); });
  btn?.addEventListener('click', search);
  input?.addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
  input?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (input.value.trim().length >= 3) search(); }, 500);
  });

  const initialQ = new URLSearchParams(location.search).get('q');
  if (initialQ && input) { input.value = initialQ; search(); }
}

async function initProfile() {
  const el = document.getElementById('profile-content');
  if (!el) return;
  const id = new URLSearchParams(location.search).get('id');
  if (!id || !/^\d+$/.test(id)) {
    el.innerHTML = `<div class="panel">${T('empty')} <a class="btn" href="players.html">${T('back')}</a></div>`;
    return;
  }
  try {
    const p = await fetchPlayerById(id);
    const na = 'غير متاح من API حاليًا';
    const careerHtml = p.career.length
      ? `<div class="timeline">${p.career.map(c => `<div class="career"><b>${escHtml(c?.team?.name || c?.club?.name || c?.team || (Array.isArray(c) ? c[0] : '') || 'نادي')}</b><small>${escHtml(c?.season || c?.period || (Array.isArray(c) ? c[1] : '') || '')}</small></div>`).join('')}</div>`
      : `<div class="muted">${na}</div>`;
    const trophiesHtml = p.trophies.length
      ? `<div class="chips" style="justify-content:flex-start">${p.trophies.map(t => `<span class="chip">${escHtml(t?.name || t?.league || t || 'بطولة')}</span>`).join('')}</div>`
      : `<div class="muted">${na}</div>`;
    el.innerHTML = `<div class="panel">
      <div class="profile-head">
        <div class="avatar">${p.logo ? `<img src="${escHtml(p.logo)}" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:16px">` : '⚽'}</div>
        <div><h1>${escHtml(p.name || 'لاعب')}</h1><div class="muted">${escHtml(p.nationality || na)} · ${escHtml(p.club || na)}</div></div>
        <span class="tag">${escHtml(p.position || na)}</span>
      </div>
      <div class="profile-grid">
        <div class="metric"><b>${escHtml(p.goals ?? na)}</b><span>${T('goals')}</span></div>
        <div class="metric"><b>${escHtml(p.apps ?? na)}</b><span>${T('apps')}</span></div>
        <div class="metric"><b>${escHtml(p.assists ?? na)}</b><span>${T('assists')}</span></div>
        <div class="metric"><b>${escHtml(p.age ?? na)}</b><span>${T('age')}</span></div>
      </div>
      <h2>${T('career')}</h2>${careerHtml}
      <h2 style="margin-top:20px">البطولات والإنجازات</h2>${trophiesHtml}
      <div class="actions"><a class="btn" href="players.html">${T('back')}</a></div>
    </div>`;
  } catch (e) {
    el.innerHTML = `<div class="panel">تعذر تحميل ملف اللاعب: ${escHtml(e.message)} <a class="btn" href="players.html">${T('back')}</a></div>`;
  }
}

function initAI() {
  const q = document.getElementById('question'), out = document.getElementById('answer'), btn = document.getElementById('ask');
  if (!btn || !q || !out) return;
  async function ask() {
    const text = q.value.trim();
    if (!text) return;
    out.style.display = 'block';
    out.textContent = 'جارٍ البحث في بيانات Highlightly...';
    try {
      const r = await fetch(`/api/players?name=${encodeURIComponent(text)}&limit=3`);
      const d = await r.json().catch(() => ({}));
      const rows = extractRows(d);
      if (!rows.length) { out.textContent = 'لم يتم العثور على لاعب مطابق في Highlightly.'; return; }
      const p = pickPlayerFields(rows[0]);
      out.textContent = `${p.name} — النادي: ${p.club || 'غير متاح'} · المركز: ${p.position || 'غير متاح'} · الجنسية: ${p.nationality || 'غير متاح'} · المعرف: ${p.id}`;
    } catch (e) {
      out.textContent = 'تعذر جلب البيانات: ' + e.message;
    }
  }
  btn.addEventListener('click', ask);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
}

document.addEventListener('DOMContentLoaded', () => {
  applyLang();
  initHomeSearch();
  initPlayersPage();
  initProfile();
  initAI();
});

async function initLiveCenter() {
  const listEl = document.getElementById('live-matches');
  if (!listEl) return;

  const dateInput = document.getElementById('live-date');
  const prevBtn = document.getElementById('prev-day');
  const nextBtn = document.getElementById('next-day');
  const todayBtn = document.getElementById('today-btn');
  const loadBtn = document.getElementById('load-matches');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const teamInput = document.getElementById('filter-team');
  const leagueSelect = document.getElementById('filter-league');
  const countrySelect = document.getElementById('filter-country');
  const sortSelect = document.getElementById('sort-matches');
  const statusEl = document.getElementById('api-status');
  const errorEl = document.getElementById('live-error');
  const pulseEl = document.getElementById('auto-pulse');
  const toggleAutoBtn = document.getElementById('toggle-auto');

  const BATCH_SIZE = 18;
  let allMatches = [];
  let activeTab = 'live';
  let visibleCount = BATCH_SIZE;
  let autoRefreshTimer = null;
  let autoRefreshEnabled = true;
  let isLoading = false;

  const esc = escHtml;

  function cairoToday() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  }

  function shiftDate(isoDate, deltaDays) {
    const base = isoDate ? new Date(isoDate + 'T12:00:00Z') : new Date();
    base.setUTCDate(base.getUTCDate() + deltaDays);
    return base.toISOString().slice(0, 10);
  }

  if (dateInput && !dateInput.value) dateInput.value = cairoToday();

  function getLeagueName(m) {
    return String(m?.league?.name || m?.competition?.name || (typeof m?.league === 'string' ? m.league : '') || '').trim();
  }

  function getCountryName(m) {
    if (typeof m?.country === 'string' && m.country.trim()) return m.country.trim();
    if (typeof m?.country?.name === 'string' && m.country.name.trim()) return m.country.name.trim();
    if (typeof m?.league?.country === 'string' && m.league.country.trim()) return m.league.country.trim();
    if (typeof m?.league?.country?.name === 'string' && m.league.country.name.trim()) return m.league.country.name.trim();
    if (typeof m?.competition?.country?.name === 'string' && m.competition.country.name.trim()) return m.competition.country.name.trim();
    if (typeof m?.countryCode === 'string' && m.countryCode.trim()) return m.countryCode.trim();
    return '';
  }

  function getTeamName(teamObj, fallbackStr) {
    if (typeof teamObj === 'string' && teamObj.trim()) return teamObj.trim();
    if (teamObj && typeof teamObj.name === 'string' && teamObj.name.trim()) return teamObj.name.trim();
    return String(fallbackStr || '').trim();
  }

  function classifyMatch(m) {
    const st = m?.state || {};
    const desc = String(st.description || m?.status?.description || m?.status?.short || m?.status || '').trim().toLowerCase();
    const report = String(st.report || '').trim().toLowerCase();
    if (
      report === 'live' ||
      (st.clock != null && !/finished|ft|aet|pen|ended|full time/.test(desc)) ||
      /^(live|1h|2h|ht|et|bt|p|int|in play|in progress)$/.test(desc) ||
      /1st half|2nd half|half time|extra time|penalties|in play|progress/.test(desc)
    ) return 'live';
    if (
      report === 'finished' ||
      /^(ft|aet|pen|awd|wo|canc|pst|abd|susp|ended)$/.test(desc) ||
      /finished|full time|ended|after pen|awarded|cancelled|postponed|abandoned|walkover/.test(desc)
    ) return 'finished';
    return 'upcoming';
  }

  function getScore(m) {
    const sc = m?.state?.score?.current ?? m?.score?.current ?? m?.score;
    if (sc && typeof sc === 'object') {
      const h = sc.home ?? sc.homeTeam ?? '';
      const a = sc.away ?? sc.awayTeam ?? '';
      if (h !== '' || a !== '') return `${h} - ${a}`;
    }
    return sc ?? 'vs';
  }

  function getKickoffTime(m) {
    const raw = m?.date || m?.startDate || m?.timestamp;
    if (!raw) return 0;
    const t = new Date(raw).getTime();
    return Number.isFinite(t) ? t : 0;
  }

  function formatKickoff(m) {
    const t = getKickoffTime(m);
    if (!t) return 'موعد غير محدد';
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit'
      }).format(new Date(t));
    } catch {
      return new Date(t).toISOString().slice(11, 16);
    }
  }

  async function apiGet(path) {
    const r = await fetch(path);
    const raw = await r.text();
    let data;
    try { data = JSON.parse(raw); }
    catch { throw new Error('تعذر الاتصال بواجهة Cloudflare Worker API.'); }
    if (!r.ok) throw new Error(data?.error || data?.message || `HTTP ${r.status}`);
    return data;
  }

  function populateFilterOptions() {
    if (!leagueSelect || !countrySelect) return;
    const leaguesMap = new Map();
    const countriesMap = new Map();
    for (const m of allMatches) {
      const lg = getLeagueName(m);
      const co = getCountryName(m);
      if (lg) leaguesMap.set(lg.toLowerCase(), lg);
      if (co) countriesMap.set(co.toLowerCase(), co);
    }
    const prevLeague = leagueSelect.value;
    const prevCountry = countrySelect.value;
    const sortedLeagues = [...leaguesMap.values()].sort((a, b) => a.localeCompare(b));
    const sortedCountries = [...countriesMap.values()].sort((a, b) => a.localeCompare(b));
    leagueSelect.innerHTML = `<option value="">كل البطولات (${sortedLeagues.length})</option>` +
      sortedLeagues.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
    countrySelect.innerHTML = `<option value="">كل الدول (${sortedCountries.length})</option>` +
      sortedCountries.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
    if (leaguesMap.has(prevLeague.toLowerCase())) leagueSelect.value = leaguesMap.get(prevLeague.toLowerCase());
    if (countriesMap.has(prevCountry.toLowerCase())) countrySelect.value = countriesMap.get(prevCountry.toLowerCase());
  }

  function getFilteredMatches() {
    const q = (teamInput?.value || '').trim().toLowerCase();
    const lg = (leagueSelect?.value || '').trim().toLowerCase();
    const co = (countrySelect?.value || '').trim().toLowerCase();

    const bucketed = { live: [], upcoming: [], finished: [] };
    for (const m of allMatches) {
      const homeName = getTeamName(m?.homeTeam, m?.home_team);
      const awayName = getTeamName(m?.awayTeam, m?.away_team);
      const mLeague = getLeagueName(m);
      const mCountry = getCountryName(m);

      if (lg && mLeague.toLowerCase() !== lg) continue;
      if (co && mCountry.toLowerCase() !== co) continue;
      if (q && !(`${homeName} ${awayName} ${mLeague} ${mCountry}`.toLowerCase().includes(q))) continue;

      bucketed[classifyMatch(m)].push(m);
    }

    const setCount = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setCount('count-live', bucketed.live.length);
    setCount('count-upcoming', bucketed.upcoming.length);
    setCount('count-finished', bucketed.finished.length);
    setCount('count-all', bucketed.live.length + bucketed.upcoming.length + bucketed.finished.length);

    let pool = activeTab === 'all'
      ? [...bucketed.live, ...bucketed.upcoming, ...bucketed.finished]
      : (bucketed[activeTab] || []);

    const sortMode = sortSelect?.value || 'kickoff-asc';
    pool = [...pool].sort((a, b) => {
      if (sortMode === 'live-first') {
        const rank = { live: 0, upcoming: 1, finished: 2 };
        const dr = rank[classifyMatch(a)] - rank[classifyMatch(b)];
        if (dr !== 0) return dr;
      }
      if (sortMode === 'kickoff-desc') return getKickoffTime(b) - getKickoffTime(a);
      return getKickoffTime(a) - getKickoffTime(b);
    });

    return pool;
  }

  function openMatchDetails(id) {
    if (!id) return;
    const baseUrl = window.PLAYR_DETAILS_BASE || 'match.html';
    const sep = baseUrl.includes('?') ? '&' : '?';
    location.href = `${baseUrl}${sep}id=${encodeURIComponent(id)}`;
  }

  function renderMatches() {
    const filtered = getFilteredMatches();
    if (!filtered.length) {
      listEl.innerHTML = `<div class="panel live-empty">لا توجد مباريات مطابقة للفلتر أو القسم المحدد.</div>`;
      if (loadMoreBtn) loadMoreBtn.hidden = true;
      return;
    }

    const slice = filtered.slice(0, visibleCount);
    listEl.innerHTML = slice.map(m => {
      const id = m.id ?? m.matchId ?? '';
      const home = m.homeTeam || {};
      const away = m.awayTeam || {};
      const cat = classifyMatch(m);
      const stateDesc = m?.state?.description || m?.status?.description || (cat === 'live' ? 'مباشرة' : cat === 'finished' ? 'انتهت' : 'قادمة');
      const clock = m?.state?.clock != null ? ` · ${esc(m.state.clock)}′` : '';
      const league = getLeagueName(m) || getCountryName(m) || 'مباراة';
      const badgeCls = cat === 'live' ? 'is-live' : cat === 'finished' ? 'is-finished' : '';

      return `
        <article class="live-match" data-match-id="${esc(id)}" tabindex="0" role="button">
          <div class="live-match-head">
            <span>${esc(league)} · ${esc(formatKickoff(m))}</span>
            <span class="live-badge ${badgeCls}">${cat === 'live' ? '● LIVE' : ''} ${esc(stateDesc)}${clock}</span>
          </div>
          <div class="live-score">
            <div class="live-team">
              ${home.logo ? `<img src="${esc(home.logo)}" alt="${esc(home.name || '')}" loading="lazy">` : ''}
              <span>${esc(home.name || 'الفريق الأول')}</span>
            </div>
            <strong>${esc(getScore(m))}</strong>
            <div class="live-team">
              ${away.logo ? `<img src="${esc(away.logo)}" alt="${esc(away.name || '')}" loading="lazy">` : ''}
              <span>${esc(away.name || 'الفريق الثاني')}</span>
            </div>
          </div>
        </article>`;
    }).join('');

    if (loadMoreBtn) {
      loadMoreBtn.hidden = filtered.length <= visibleCount;
      loadMoreBtn.textContent = `Load More (${slice.length} / ${filtered.length})`;
    }

    listEl.querySelectorAll('.live-match').forEach(cardEl => {
      const open = () => openMatchDetails(cardEl.dataset.matchId);
      cardEl.addEventListener('click', open);
      cardEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
  }

  function showSkeleton() {
    listEl.innerHTML = `<div class="live-skeleton"><div class="skel-card"></div><div class="skel-card"></div><div class="skel-card"></div></div>`;
    if (loadMoreBtn) loadMoreBtn.hidden = true;
  }

  async function loadMatches(silent = false) {
    if (isLoading) return;
    isLoading = true;
    if (loadBtn) loadBtn.disabled = true;
    if (errorEl) errorEl.hidden = true;
    if (!silent) {
      if (statusEl) { statusEl.textContent = 'جارٍ تحميل المباريات...'; statusEl.className = 'api-status'; }
      showSkeleton();
    }
    try {
      const health = await apiGet('/api/health');
      if (!health.configured) throw new Error('المتغير السري HIGHLIGHTLY_API_KEY غير مضبوط في Cloudflare Worker.');
      const qs = new URLSearchParams({
        date: dateInput?.value || cairoToday(),
        timezone: 'Africa/Cairo',
        limit: '100'
      });
      const payload = await apiGet(`/api/matches?${qs.toString()}`);
      allMatches = extractRows(payload);
      populateFilterOptions();
      if (!silent) visibleCount = BATCH_SIZE;
      renderMatches();
      const nowTime = new Date().toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (statusEl) {
        statusEl.textContent = `متصل · ${allMatches.length} مباراة · آخر تحديث ${nowTime}`;
        statusEl.className = 'api-status ok';
      }
    } catch (err) {
      if (statusEl) { statusEl.textContent = 'غير متصل'; statusEl.className = 'api-status bad'; }
      if (errorEl) { errorEl.textContent = err.message; errorEl.hidden = false; }
      if (!silent) listEl.innerHTML = `<div class="panel live-empty">تعذر تحميل المباريات من المصدر.</div>`;
    } finally {
      isLoading = false;
      if (loadBtn) loadBtn.disabled = false;
    }
  }

  function scheduleAutoRefresh() {
    clearInterval(autoRefreshTimer);
    if (!autoRefreshEnabled) { pulseEl?.classList.add('paused'); return; }
    pulseEl?.classList.remove('paused');
    autoRefreshTimer = setInterval(() => {
      if (dateInput?.value === cairoToday() && document.visibilityState === 'visible') loadMatches(true);
    }, 45000);
  }

  prevBtn?.addEventListener('click', () => { dateInput.value = shiftDate(dateInput.value, -1); loadMatches(false); });
  nextBtn?.addEventListener('click', () => { dateInput.value = shiftDate(dateInput.value, 1); loadMatches(false); });
  todayBtn?.addEventListener('click', () => { dateInput.value = cairoToday(); loadMatches(false); });
  loadBtn?.addEventListener('click', () => loadMatches(false));
  dateInput?.addEventListener('change', () => loadMatches(false));
  loadMoreBtn?.addEventListener('click', () => { visibleCount += BATCH_SIZE; renderMatches(); });

  [teamInput, leagueSelect, countrySelect, sortSelect].forEach(el => {
    el?.addEventListener('input', () => { visibleCount = BATCH_SIZE; renderMatches(); });
    el?.addEventListener('change', () => { visibleCount = BATCH_SIZE; renderMatches(); });
  });

  document.querySelectorAll('.live-tab').forEach(tabBtn => {
    tabBtn.addEventListener('click', () => {
      document.querySelectorAll('.live-tab').forEach(b => b.classList.remove('active'));
      tabBtn.classList.add('active');
      activeTab = tabBtn.dataset.tab || 'live';
      visibleCount = BATCH_SIZE;
      renderMatches();
    });
  });

  toggleAutoBtn?.addEventListener('click', () => {
    autoRefreshEnabled = !autoRefreshEnabled;
    toggleAutoBtn.textContent = autoRefreshEnabled ? 'تحديث تلقائي: مفعل' : 'تحديث تلقائي: متوقف';
    scheduleAutoRefresh();
  });

  const pInput = document.getElementById('playerName');
  const pBtn = document.getElementById('searchPlayer');
  const pStatus = document.getElementById('player-status');
  const pGrid = document.getElementById('players-search-grid');
  async function runPlayerSearch() {
    const q = (pInput?.value || '').trim();
    if (!q || !pGrid) return;
    if (pStatus) pStatus.textContent = 'جارٍ البحث عن اللاعبين...';
    pGrid.innerHTML = '';
    try {
      const res = await apiGet(`/api/players?name=${encodeURIComponent(q)}&limit=10`);
      const rows = extractRows(res);
      if (!rows.length) { if (pStatus) pStatus.textContent = 'لم يتم العثور على لاعبين.'; return; }
      if (pStatus) pStatus.textContent = `تم العثور على ${rows.length} لاعب`;
      pGrid.innerHTML = rows.map(raw => {
        const p = pickPlayerFields(raw);
        return `<article class="panel" style="margin:0;padding:18px">
          ${p.logo ? `<img src="${esc(p.logo)}" alt="" style="width:56px;height:56px;object-fit:contain" loading="lazy">` : ''}
          <h3 style="margin:8px 0 4px"><a href="player.html?id=${esc(p.id)}">${esc(p.name || 'لاعب')}</a></h3>
          <div class="muted">${esc(p.fullName || '')}</div>
        </article>`;
      }).join('');
    } catch (e) {
      if (pStatus) pStatus.textContent = `تعذر البحث: ${e.message}`;
    }
  }
  pBtn?.addEventListener('click', runPlayerSearch);
  pInput?.addEventListener('keydown', e => { if (e.key === 'Enter') runPlayerSearch(); });

  loadMatches(false);
  scheduleAutoRefresh();
}

document.addEventListener('DOMContentLoaded', initLiveCenter);
