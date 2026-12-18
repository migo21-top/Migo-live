
const players=[
{id:'salah',name:'Mohamed Salah',ar:'محمد صلاح',club:'Liverpool',clubAr:'ليفربول',country:'Egypt 🇪🇬',pos:'Forward',posAr:'مهاجم',age:34,goals:250,apps:420,assists:115,emoji:'🇪🇬',career:[['Al Mokawloon','2010–2012'],['FC Basel','2012–2014'],['Chelsea','2014–2016'],['Roma','2016–2017'],['Liverpool','2017–Present']]},
{id:'messi',name:'Lionel Messi',ar:'ليونيل ميسي',club:'Inter Miami',clubAr:'إنتر ميامي',country:'Argentina 🇦🇷',pos:'Forward',posAr:'مهاجم',age:39,goals:850,apps:1080,assists:380,emoji:'🇦🇷',career:[['Barcelona Academy','2000–2003'],['Barcelona','2004–2021'],['Paris Saint-Germain','2021–2023'],['Inter Miami','2023–Present']]},
{id:'ronaldo',name:'Cristiano Ronaldo',ar:'كريستيانو رونالدو',club:'Al Nassr',clubAr:'النصر',country:'Portugal 🇵🇹',pos:'Forward',posAr:'مهاجم',age:41,goals:950,apps:1280,assists:250,emoji:'🇵🇹',career:[['Sporting CP','2002–2003'],['Manchester United','2003–2009'],['Real Madrid','2009–2018'],['Juventus','2018–2021'],['Al Nassr','2023–Present']]},
{id:'mbappe',name:'Kylian Mbappé',ar:'كيليان مبابي',club:'Real Madrid',clubAr:'ريال مدريد',country:'France 🇫🇷',pos:'Forward',posAr:'مهاجم',age:27,goals:350,apps:450,assists:130,emoji:'🇫🇷',career:[['Monaco','2015–2017'],['Paris Saint-Germain','2017–2024'],['Real Madrid','2024–Present']]},
{id:'haaland',name:'Erling Haaland',ar:'إيرلينغ هالاند',club:'Manchester City',clubAr:'مانشستر سيتي',country:'Norway 🇳🇴',pos:'Striker',posAr:'رأس حربة',age:26,goals:250,apps:310,assists:55,emoji:'🇳🇴',career:[['Bryne','2016–2017'],['Molde','2017–2019'],['Salzburg','2019'],['Borussia Dortmund','2020–2022'],['Manchester City','2022–Present']]},
{id:'debruyne',name:'Kevin De Bruyne',ar:'كيفن دي بروين',club:'Napoli',clubAr:'نابولي',country:'Belgium 🇧🇪',pos:'Midfielder',posAr:'وسط',age:35,goals:110,apps:600,assists:250,emoji:'🇧🇪',career:[['Genk','2008–2012'],['Chelsea','2012–2014'],['Wolfsburg','2014–2015'],['Manchester City','2015–2025'],['Napoli','2025–Present']]}
];
const dict={
ar:{home:'الرئيسية',players:'اللاعبون',ai:'المساعد الذكي',eyebrow:'منصة كرة القدم الشاملة',headline:'كل لاعب. كل موسم.<br><span style="color:var(--green)">كل الحكاية.</span>',sub:'اكتشف مسيرة لاعبي كرة القدم وإحصائياتهم، أو اسأل مساعدك الذكي عن أي لاعب.',search:'ابحث باسم اللاعب...',searchBtn:'ابحث عن لاعب',featured:'لاعبون مميزون',demo:'بيانات تجريبية',playersTitle:'استكشف اللاعبين',playersSub:'ابحث عن لاعب بالاسم أو النادي أو الجنسية.',empty:'لا توجد نتائج. جرّب اسماً آخر.',aiTitle:'PLAYR AI ✦',aiSub:'مساعد متخصص في كرة القدم. اسأله عن لاعب أو إحصائية أو اطلب مقارنة.',question:'مثلاً: احكيلي عن محمد صلاح أو قارن بين ميسي ورونالدو...',send:'إرسال السؤال',goals:'هدف',apps:'مباراة',assists:'تمريرة حاسمة',age:'العمر',career:'المسيرة الكروية',club:'النادي الحالي',pos:'المركز',back:'العودة للاعبين',foot:'PLAYR نسخة محلية تجريبية — الأرقام والسير المعروضة أمثلة وليست بيانات مباشرة أو موثقة.',notice:'تنبيه: هذه نسخة واجهة وتجربة محلية. البيانات محدودة وتجريبية، والمساعد الذكي يعمل بإجابات تجريبية وليس نموذج ذكاء اصطناعي متصلاً بالإنترنت.'},
en:{home:'Home',players:'Players',ai:'AI Assistant',eyebrow:'THE FOOTBALL KNOWLEDGE PLATFORM',headline:'Every player. Every season.<br><span style="color:var(--green)">Every story.</span>',sub:'Explore football careers and stats, or ask your AI assistant about any player.',search:'Search by player name...',searchBtn:'Find player',featured:'Featured players',demo:'Demo data',playersTitle:'Explore players',playersSub:'Search by player name, club or nationality.',empty:'No results. Try another name.',aiTitle:'PLAYR AI ✦',aiSub:'A football-specialist assistant. Ask about a player, a stat, or request a comparison.',question:'Example: Tell me about Salah or compare Messi and Ronaldo...',send:'Send question',goals:'Goals',apps:'Appearances',assists:'Assists',age:'Age',career:'Career timeline',club:'Current club',pos:'Position',back:'Back to players',foot:'PLAYR local demo — displayed numbers and careers are illustrative, not live or verified data.',notice:'Note: This is a local UI prototype. Data is limited and illustrative; the assistant uses demo responses, not a live AI model.'}
};
let lang=localStorage.getItem('playr-lang')||'ar';
function T(k){return dict[lang][k]||k}
function applyLang(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.querySelectorAll('[data-t]').forEach(e=>e.innerHTML=T(e.dataset.t));document.querySelectorAll('[data-ph]').forEach(e=>e.placeholder=T(e.dataset.ph));document.querySelectorAll('[data-lang]').forEach(e=>e.textContent=lang==='ar'?'English':'العربية');}
function toggleLang(){lang=lang==='ar'?'en':'ar';localStorage.setItem('playr-lang',lang);location.reload()}
function card(p){return `<a class="player" href="player.html?id=${p.id}"><div class="player-top"><div class="avatar">${p.emoji}</div><div><h3>${lang==='ar'?p.ar:p.name}</h3><small>${lang==='ar'?p.clubAr:p.club} · ${lang==='ar'?p.posAr:p.pos}</small></div><span class="tag">${p.emoji}</span></div><div class="stats"><div class="stat"><b>${p.goals}</b><span>${T('goals')}</span></div><div class="stat"><b>${p.apps}</b><span>${T('apps')}</span></div><div class="stat"><b>${p.assists}</b><span>${T('assists')}</span></div></div></a>`}
function renderPlayers(list, target='players-grid'){const el=document.getElementById(target);if(!el)return;el.innerHTML=list.map(card).join('');const empty=document.getElementById('empty');if(empty)empty.style.display=list.length?'none':'block'}
function initSearch(){const input=document.getElementById('search');if(!input)return;const run=()=>{const q=input.value.trim().toLowerCase();renderPlayers(players.filter(p=>(p.name+' '+p.ar+' '+p.club+' '+p.clubAr+' '+p.country).toLowerCase().includes(q)))};input.addEventListener('input',run);input.addEventListener('keydown',e=>{if(e.key==='Enter')run()});run()}
function initProfile(){const el=document.getElementById('profile-content');if(!el)return;const id=new URLSearchParams(location.search).get('id');const p=players.find(x=>x.id===id);if(!p){el.innerHTML=`<div class="panel">${T('empty')} <a class="btn" href="players.html">${T('back')}</a></div>`;return}el.innerHTML=`<div class="panel"><div class="profile-head"><div class="avatar">${p.emoji}</div><div><h1>${lang==='ar'?p.ar:p.name}</h1><div class="muted">${p.country} · ${lang==='ar'?p.clubAr:p.club}</div></div><span class="tag">${lang==='ar'?p.posAr:p.pos}</span></div><div class="profile-grid"><div class="metric"><b>${p.goals}</b><span>${T('goals')}</span></div><div class="metric"><b>${p.apps}</b><span>${T('apps')}</span></div><div class="metric"><b>${p.assists}</b><span>${T('assists')}</span></div><div class="metric"><b>${p.age}</b><span>${T('age')}</span></div></div><h2>${T('career')}</h2><div class="timeline">${p.career.map(c=>`<div class="career"><b>${c[0]}</b><small>${c[1]}</small></div>`).join('')}</div><a class="btn" href="players.html">${T('back')}</a></div>`}
function initAI(){const q=document.getElementById('question'),out=document.getElementById('answer'),btn=document.getElementById('ask');if(!btn)return;function ask(){const text=q.value.trim();if(!text)return;const p=players.find(p=>(text.toLowerCase().includes(p.name.toLowerCase())||text.includes(p.ar)));let response;if(p)response=lang==='ar'?`في بيانات العرض التجريبية، ${p.ar} يلعب مع ${p.clubAr}. الأرقام المعروضة: ${p.goals} هدفاً، ${p.apps} مباراة، و${p.assists} تمريرة حاسمة. افتح صفحة اللاعب للاطلاع على مسيرته.`:`In this demo dataset, ${p.name} plays for ${p.club}. Displayed totals: ${p.goals} goals, ${p.apps} appearances and ${p.assists} assists. Open the player page to view the career.`;else response=lang==='ar'?'أنا نسخة تجريبية محلية حالياً. جرّب السؤال عن محمد صلاح أو ميسي أو رونالدو أو مبابي أو هالاند أو دي بروين.':'I am currently a local demo. Try asking about Salah, Messi, Ronaldo, Mbappé, Haaland or De Bruyne.';out.textContent=response;out.style.display='block'}btn.addEventListener('click',ask);q.addEventListener('keydown',e=>{if(e.key==='Enter')ask()})}
document.addEventListener('DOMContentLoaded',()=>{applyLang();renderPlayers(players.slice(0,3));initSearch();initProfile();initAI()});
async function initLiveCenter() {
  const listEl = document.getElementById("live-matches");
  if (!listEl) return;

  const dateInput = document.getElementById("live-date");
  const prevBtn = document.getElementById("prev-day");
  const nextBtn = document.getElementById("next-day");
  const todayBtn = document.getElementById("today-btn");
  const loadBtn = document.getElementById("load-matches");
  const loadMoreBtn = document.getElementById("load-more-btn");
  const teamInput = document.getElementById("filter-team");
  const leagueSelect = document.getElementById("filter-league");
  const countrySelect = document.getElementById("filter-country");
  const sortSelect = document.getElementById("sort-matches");
  const statusEl = document.getElementById("api-status");
  const errorEl = document.getElementById("live-error");
  const pulseEl = document.getElementById("auto-pulse");
  const toggleAutoBtn = document.getElementById("toggle-auto");

  const modal = document.getElementById("match-modal");
  const modalClose = document.getElementById("modal-close");
  const modalBody = document.getElementById("modal-body");
  const modalTitle = document.getElementById("modal-title");
  const modalLeague = document.getElementById("modal-league");

  const BATCH_SIZE = 18;
  let allMatches = [];
  let activeTab = "live";
  let visibleCount = BATCH_SIZE;
  let autoRefreshTimer = null;
  let autoRefreshEnabled = true;
  let isLoading = false;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  function cairoToday() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
  }

  function shiftDate(isoDate, deltaDays) {
    const base = isoDate ? new Date(isoDate + "T12:00:00Z") : new Date();
    base.setUTCDate(base.getUTCDate() + deltaDays);
    return base.toISOString().slice(0, 10);
  }

  dateInput.value = cairoToday();

  function classifyMatch(m) {
    const st = m?.state || {};
    const desc = String(st.description || m?.status?.description || m?.status || "").toLowerCase();
    const report = String(st.report || "").toLowerCase();
    if (
      st.clock != null ||
      /live|1st half|2nd half|half time|ht|extra time|penalties|in play|progress/i.test(desc) ||
      report === "live"
    ) {
      return "live";
    }
    if (/finished|ft|full time|ended|after pen|aet|awarded|cancelled|postponed/i.test(desc) || report === "finished") {
      return "finished";
    }
    return "upcoming";
  }

  function getScore(m) {
    const sc = m?.state?.score?.current ?? m?.score?.current ?? m?.score;
    if (sc && typeof sc === "object") {
      const h = sc.home ?? sc.homeTeam ?? "";
      const a = sc.away ?? sc.awayTeam ?? "";
      if (h !== "" || a !== "") return `${h} - ${a}`;
    }
    return sc ?? "vs";
  }

  function getKickoffTime(m) {
    const raw = m?.date || m?.startDate || m?.timestamp;
    if (!raw) return 0;
    const t = new Date(raw).getTime();
    return Number.isFinite(t) ? t : 0;
  }

  function formatKickoff(m) {
    const t = getKickoffTime(m);
    if (!t) return "موعد غير محدد";
    try {
      return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
        timeZone: "Africa/Cairo",
        hour: "2-digit",
        minute: "2-digit"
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
    catch {
      throw new Error("تعذر الاتصال بواجهة Cloudflare Worker API. تأكد من نشر worker.js وربط المسار /api/*.");
    }
    if (!r.ok) {
      throw new Error(data?.error || data?.message || `HTTP ${r.status}`);
    }
    return data;
  }

  function populateFilterOptions() {
    const leagues = new Set();
    const countries = new Set();
    for (const m of allMatches) {
      const lg = m?.league?.name || m?.competition?.name;
      const co = m?.country?.name || m?.league?.country;
      if (lg) leagues.add(lg);
      if (co) countries.add(co);
    }
    const prevLeague = leagueSelect.value;
    const prevCountry = countrySelect.value;
    leagueSelect.innerHTML = `<option value="">كل البطولات</option>` +
      [...leagues].sort().map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
    countrySelect.innerHTML = `<option value="">كل الدول</option>` +
      [...countries].sort().map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
    if ([...leagues].includes(prevLeague)) leagueSelect.value = prevLeague;
    if ([...countries].includes(prevCountry)) countrySelect.value = prevCountry;
  }

  function getFilteredMatches() {
    const q = (teamInput.value || "").trim().toLowerCase();
    const lg = leagueSelect.value;
    const co = countrySelect.value;

    const bucketed = { live: [], upcoming: [], finished: [] };
    for (const m of allMatches) {
      const homeName = String(m?.homeTeam?.name || m?.home_team || "");
      const awayName = String(m?.awayTeam?.name || m?.away_team || "");
      const mLeague = String(m?.league?.name || m?.competition?.name || "");
      const mCountry = String(m?.country?.name || m?.league?.country || "");

      if (q && !(`${homeName} ${awayName} ${mLeague}`.toLowerCase().includes(q))) continue;
      if (lg && mLeague !== lg) continue;
      if (co && mCountry !== co) continue;

      bucketed[classifyMatch(m)].push(m);
    }

    document.getElementById("count-live").textContent = bucketed.live.length;
    document.getElementById("count-upcoming").textContent = bucketed.upcoming.length;
    document.getElementById("count-finished").textContent = bucketed.finished.length;
    document.getElementById("count-all").textContent =
      bucketed.live.length + bucketed.upcoming.length + bucketed.finished.length;

    let pool = activeTab === "all"
      ? [...bucketed.live, ...bucketed.upcoming, ...bucketed.finished]
      : bucketed[activeTab] || [];

    const sortMode = sortSelect.value;
    pool = [...pool].sort((a, b) => {
      if (sortMode === "live-first") {
        const rank = { live: 0, upcoming: 1, finished: 2 };
        const dr = rank[classifyMatch(a)] - rank[classifyMatch(b)];
        if (dr !== 0) return dr;
      }
      if (sortMode === "kickoff-desc") return getKickoffTime(b) - getKickoffTime(a);
      return getKickoffTime(a) - getKickoffTime(b);
    });

    return pool;
  }

  function renderMatches() {
    const filtered = getFilteredMatches();
    if (!filtered.length) {
      listEl.innerHTML = `<div class="panel live-empty">لا توجد مباريات مطابقة للفلتر أو القسم المحدد.</div>`;
      loadMoreBtn.hidden = true;
      return;
    }

    const slice = filtered.slice(0, visibleCount);
    listEl.innerHTML = slice.map((m) => {
      const id = m.id ?? m.matchId ?? "";
      const home = m.homeTeam || {};
      const away = m.awayTeam || {};
      const cat = classifyMatch(m);
      const stateDesc = m?.state?.description || m?.status?.description || (cat === "live" ? "مباشرة" : cat === "finished" ? "انتهت" : "قادمة");
      const clock = m?.state?.clock != null ? ` · ${esc(m.state.clock)}′` : "";
      const league = m?.league?.name || m?.competition?.name || m?.country?.name || "مباراة";
      const badgeCls = cat === "live" ? "is-live" : cat === "finished" ? "is-finished" : "";

      return `
        <article class="live-match" data-match-id="${esc(id)}" tabindex="0" role="button">
          <div class="live-match-head">
            <span>${esc(league)} · ${esc(formatKickoff(m))}</span>
            <span class="live-badge ${badgeCls}">${cat === "live" ? "● LIVE" : ""} ${esc(stateDesc)}${clock}</span>
          </div>
          <div class="live-score">
            <div class="live-team">
              ${home.logo ? `<img src="${esc(home.logo)}" alt="${esc(home.name || "")}" loading="lazy">` : ""}
              <span>${esc(home.name || "الفريق الأول")}</span>
            </div>
            <strong>${esc(getScore(m))}</strong>
            <div class="live-team">
              ${away.logo ? `<img src="${esc(away.logo)}" alt="${esc(away.name || "")}" loading="lazy">` : ""}
              <span>${esc(away.name || "الفريق الثاني")}</span>
            </div>
          </div>
        </article>`;
    }).join("");

    loadMoreBtn.hidden = filtered.length <= visibleCount;
    loadMoreBtn.textContent = `Load More (${slice.length} / ${filtered.length})`;

    listEl.querySelectorAll(".live-match").forEach((cardEl) => {
      const open = () => openMatchModal(cardEl.dataset.matchId);
      cardEl.addEventListener("click", open);
      cardEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });
  }

  function showSkeleton() {
    listEl.innerHTML = `<div class="live-skeleton"><div class="skel-card"></div><div class="skel-card"></div><div class="skel-card"></div></div>`;
    loadMoreBtn.hidden = true;
  }

  async function loadMatches(silent = false) {
    if (isLoading) return;
    isLoading = true;
    loadBtn.disabled = true;
    errorEl.hidden = true;
    if (!silent) {
      statusEl.textContent = "جارٍ تحميل المباريات...";
      statusEl.className = "api-status";
      showSkeleton();
    }

    try {
      const health = await apiGet("/api/health");
      if (!health.configured) {
        throw new Error("المتغير السري BIGBALLSDATA_API_KEY غير مضبوط في Cloudflare Worker.");
      }
      const qs = new URLSearchParams({
        date: dateInput.value || cairoToday(),
        timezone: "Africa/Cairo",
        limit: "100"
      });
      const payload = await apiGet(`/api/matches?${qs.toString()}`);
      allMatches = Array.isArray(payload?.data) ? payload.data : (Array.isArray(payload) ? payload : []);
      populateFilterOptions();
      if (!silent) visibleCount = BATCH_SIZE;
      renderMatches();
      const nowTime = new Date().toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      statusEl.textContent = `متصل · ${allMatches.length} مباراة · آخر تحديث ${nowTime}`;
      statusEl.className = "api-status ok";
    } catch (err) {
      statusEl.textContent = "غير متصل";
      statusEl.className = "api-status bad";
      errorEl.textContent = err.message;
      errorEl.hidden = false;
      if (!silent) {
        listEl.innerHTML = `<div class="panel live-empty">تعذر تحميل المباريات من المصدر.</div>`;
      }
    } finally {
      isLoading = false;
      loadBtn.disabled = false;
    }
  }

  function scheduleAutoRefresh() {
    clearInterval(autoRefreshTimer);
    if (!autoRefreshEnabled) {
      pulseEl.classList.add("paused");
      return;
    }
    pulseEl.classList.remove("paused");
    autoRefreshTimer = setInterval(() => {
      if (dateInput.value === cairoToday() && document.visibilityState === "visible") {
        loadMatches(true);
      }
    }, 45000);
  }

  async function safeFetchSub(path) {
    try {
      const res = await fetch(path);
      if (!res.ok) return { ok: false, data: null };
      const json = await res.json();
      return { ok: true, data: json?.data ?? json };
    } catch {
      return { ok: false, data: null };
    }
  }

  function renderTimelineHtml(eventsData) {
    const events = Array.isArray(eventsData) ? eventsData : (Array.isArray(eventsData?.events) ? eventsData.events : []);
    if (!events.length) {
      return `<div class="muted">أحداث المباراة غير متاحة من API حاليًا.</div>`;
    }
    return events.map((e) => {
      const type = String(e?.type || e?.eventType || "");
      const icon = /goal/i.test(type) ? "⚽" : /red/i.test(type) ? "🟥" : /yellow/i.test(type) ? "🟨" : /sub/i.test(type) ? "🔁" : "•";
      const player = e?.player?.name || e?.player || type || "حدث";
      const assist = e?.assist?.name || e?.assist ? ` (صناعة: ${e.assist?.name || e.assist})` : "";
      const time = e?.time ?? e?.minute ?? "";
      const team = e?.team?.name || "";
      return `<div class="live-event"><span>${icon} <b>${esc(player)}</b>${esc(assist)}</span><small>${esc(time ? time + "′" : "")} ${esc(team)}</small></div>`;
    }).join("");
  }

  function renderStatsHtml(statsData) {
    const rows = Array.isArray(statsData) ? statsData : (Array.isArray(statsData?.statistics) ? statsData.statistics : []);
    if (!rows.length) {
      return `<div class="muted">إحصائيات المباراة غير متاحة من API حاليًا.</div>`;
    }
    const wanted = [
      ["possession", "الاستحواذ"],
      ["shots", "التسديدات"],
      ["shots on target", "التسديدات على المرمى"],
      ["corners", "الركنيات"],
      ["fouls", "الأخطاء"]
    ];
    const normalized = rows.map((r) => ({
      label: String(r?.name || r?.type || r?.label || ""),
      home: r?.home ?? r?.homeValue ?? r?.teamA ?? "—",
      away: r?.away ?? r?.awayValue ?? r?.teamB ?? "—"
    }));

    const picked = wanted.map(([key, arLabel]) => {
      const found = normalized.find((x) => x.label.toLowerCase().includes(key));
      return found ? { label: arLabel, home: found.home, away: found.away } : null;
    }).filter(Boolean);

    const listToRender = picked.length ? picked : normalized.slice(0, 8);
    return listToRender.map((st) => {
      const hNum = parseFloat(String(st.home).replace("%", "")) || 0;
      const aNum = parseFloat(String(st.away).replace("%", "")) || 0;
      const total = hNum + aNum || 1;
      const hPct = Math.round((hNum / total) * 100);
      const aPct = 100 - hPct;
      return `
        <div class="stat-row">
          <b>${esc(st.home)}</b>
          <div>
            <div style="text-align:center;font-size:11px;color:var(--muted);margin-bottom:4px">${esc(st.label)}</div>
            <div class="stat-bars">
              <div class="stat-bar-home" style="width:${hPct}%"></div>
              <div class="stat-bar-away" style="width:${aPct}%"></div>
            </div>
          </div>
          <b style="text-align:end">${esc(st.away)}</b>
        </div>`;
    }).join("");
  }

  function renderLineupsHtml(lineupsData) {
    const teams = Array.isArray(lineupsData) ? lineupsData : (lineupsData?.teams || lineupsData?.lineups || []);
    if (!Array.isArray(teams) || !teams.length) {
      return `<div class="muted">تشكيل الفريقين وأسماء اللاعبين غير متاحين من API حاليًا.</div>`;
    }
    return `<div class="lineups-grid">` + teams.slice(0, 2).map((t, idx) => {
      const teamName = t?.team?.name || t?.name || (idx === 0 ? "الفريق الأول" : "الفريق الثاني");
      const formation = t?.formation ? ` (${t.formation})` : "";
      const starters = Array.isArray(t?.startXI) ? t.startXI : (Array.isArray(t?.players) ? t.players : []);
      const subs = Array.isArray(t?.substitutes) ? t.substitutes : (Array.isArray(t?.bench) ? t.bench : []);
      return `
        <div class="lineup-box">
          <h4 style="margin:0 0 8px">${esc(teamName)}${esc(formation)}</h4>
          ${starters.length ? starters.map((p) => {
            const pl = p?.player || p || {};
            return `<div class="lineup-player"><span>${esc(pl.name || "لاعب")}</span><small class="muted">${esc(pl.number ?? pl.position ?? "")}</small></div>`;
          }).join("") : `<div class="muted">التشكيل الأساسي غير متاح.</div>`}
          ${subs.length ? `<div style="margin-top:10px;font-size:12px;color:var(--green);font-weight:700">البدلاء</div>` + subs.map((p) => {
            const pl = p?.player || p || {};
            return `<div class="lineup-player"><span>${esc(pl.name || "بديل")}</span><small class="muted">${esc(pl.number ?? "")}</small></div>`;
          }).join("") : ""}
        </div>`;
    }).join("") + `</div>`;
  }

  async function openMatchModal(matchId) {
    const match = allMatches.find((m) => String(m.id ?? m.matchId ?? "") === String(matchId));
    if (!match) return;

    const home = match.homeTeam || {};
    const away = match.awayTeam || {};
    const league = match?.league?.name || match?.competition?.name || "بطولة";
    const venue = match?.venue?.name || match?.stadium || "";
    const city = match?.venue?.city || match?.city || "";
    const statusText = match?.state?.description || match?.status?.description || "غير محدد";

    modalLeague.textContent = league;
    modalTitle.textContent = `${home.name || "الفريق الأول"} ضد ${away.name || "الفريق الثاني"}`;
    modalBody.innerHTML = `
      <div class="modal-hero">
        <div class="modal-team">
          ${home.logo ? `<img src="${esc(home.logo)}" alt="">` : ""}
          <span>${esc(home.name || "الفريق الأول")}</span>
        </div>
        <div>
          <div class="modal-score">${esc(getScore(match))}</div>
          <div class="muted" style="font-size:12px">${esc(statusText)} · ${esc(formatKickoff(match))}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">${esc([venue, city].filter(Boolean).join(" — ") || "الملعب والمدينة غير متاحين")}</div>
        </div>
        <div class="modal-team">
          ${away.logo ? `<img src="${esc(away.logo)}" alt="">` : ""}
          <span>${esc(away.name || "الفريق الثاني")}</span>
        </div>
      </div>
      <div class="muted" style="text-align:center;padding:18px">جارٍ جلب الأحداث والإحصائيات والتشكيلات...</div>
    `;
    modal.classList.add("open");

    const [detailRes, eventsRes, statsRes, lineupsRes] = await Promise.all([
      matchId ? safeFetchSub(`/api/matches/${encodeURIComponent(matchId)}`) : { ok: false, data: null },
      matchId ? safeFetchSub(`/api/events/${encodeURIComponent(matchId)}`) : { ok: false, data: null },
      matchId ? safeFetchSub(`/api/statistics/${encodeURIComponent(matchId)}`) : { ok: false, data: null },
      matchId ? safeFetchSub(`/api/lineups/${encodeURIComponent(matchId)}`) : { ok: false, data: null }
    ]);

    const detail = detailRes.ok && detailRes.data && typeof detailRes.data === "object" ? detailRes.data : match;
    const dVenue = detail?.venue?.name || detail?.stadium || venue;
    const dCity = detail?.venue?.city || detail?.city || city;

    modalBody.innerHTML = `
      <div class="modal-hero">
        <div class="modal-team">
          ${home.logo ? `<img src="${esc(home.logo)}" alt="">` : ""}
          <span>${esc(home.name || "الفريق الأول")}</span>
        </div>
        <div>
          <div class="modal-score">${esc(getScore(detail))}</div>
          <div class="muted" style="font-size:12px">${esc(detail?.state?.description || statusText)} · ${esc(formatKickoff(detail))}</div>
          <div class="muted" style="font-size:12px;margin-top:4px">${esc([dVenue, dCity].filter(Boolean).join(" — ") || "الملعب والمدينة غير متاحين")}</div>
        </div>
        <div class="modal-team">
          ${away.logo ? `<img src="${esc(away.logo)}" alt="">` : ""}
          <span>${esc(away.name || "الفريق الثاني")}</span>
        </div>
      </div>

      <div class="modal-section" style="margin-bottom:12px">
        <h3 style="margin:0 0 10px;font-size:15px">أحداث المباراة (Timeline)</h3>
        ${eventsRes.ok ? renderTimelineHtml(eventsRes.data) : `<div class="muted">أحداث المباراة غير متاحة من API حاليًا.</div>`}
      </div>

      <div class="modal-section" style="margin-bottom:12px">
        <h3 style="margin:0 0 10px;font-size:15px">إحصائيات المباراة</h3>
        ${statsRes.ok ? renderStatsHtml(statsRes.data) : `<div class="muted">إحصائيات المباراة غير متاحة من API حاليًا.</div>`}
      </div>

      <div class="modal-section">
        <h3 style="margin:0 0 10px;font-size:15px">التشكيل والبدلاء</h3>
        ${lineupsRes.ok ? renderLineupsHtml(lineupsRes.data) : `<div class="muted">تشكيل الفريقين والبدلاء غير متاحين من API حاليًا.</div>`}
      </div>
    `;
  }

  function closeModal() { modal.classList.remove("open"); }
  modalClose?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  prevBtn?.addEventListener("click", () => { dateInput.value = shiftDate(dateInput.value, -1); loadMatches(false); });
  nextBtn?.addEventListener("click", () => { dateInput.value = shiftDate(dateInput.value, 1); loadMatches(false); });
  todayBtn?.addEventListener("click", () => { dateInput.value = cairoToday(); loadMatches(false); });
  loadBtn?.addEventListener("click", () => loadMatches(false));
  dateInput?.addEventListener("change", () => loadMatches(false));
  loadMoreBtn?.addEventListener("click", () => { visibleCount += BATCH_SIZE; renderMatches(); });

  [teamInput, leagueSelect, countrySelect, sortSelect].forEach((el) => {
    el?.addEventListener("input", () => { visibleCount = BATCH_SIZE; renderMatches(); });
    el?.addEventListener("change", () => { visibleCount = BATCH_SIZE; renderMatches(); });
  });

  document.querySelectorAll(".live-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll(".live-tab").forEach((b) => b.classList.remove("active"));
      tabBtn.classList.add("active");
      activeTab = tabBtn.dataset.tab;
      visibleCount = BATCH_SIZE;
      renderMatches();
    });
  });

  toggleAutoBtn?.addEventListener("click", () => {
    autoRefreshEnabled = !autoRefreshEnabled;
    toggleAutoBtn.textContent = autoRefreshEnabled ? "تحديث تلقائي: مفعل" : "تحديث تلقائي: متوقف";
    scheduleAutoRefresh();
  });

  // Quick player search inside live.html
  const pInput = document.getElementById("playerName");
  const pBtn = document.getElementById("searchPlayer");
  const pStatus = document.getElementById("player-status");
  const pGrid = document.getElementById("players-search-grid");
  async function runPlayerSearch() {
    const q = (pInput?.value || "").trim();
    if (!q || !pGrid) return;
    pStatus.textContent = "جارٍ البحث عن اللاعبين...";
    pGrid.innerHTML = "";
    try {
      const res = await apiGet(`/api/players?name=${encodeURIComponent(q)}&limit=10`);
      const rows = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
      if (!rows.length) { pStatus.textContent = "لم يتم العثور على لاعبين."; return; }
      pStatus.textContent = `تم العثور على ${rows.length} لاعب`;
      pGrid.innerHTML = rows.map((p) => `
        <article class="panel" style="margin:0;padding:18px">
          ${p.logo ? `<img src="${esc(p.logo)}" alt="" style="width:56px;height:56px;object-fit:contain" loading="lazy">` : ""}
          <h3 style="margin:8px 0 4px">${esc(p.name || "لاعب")}</h3>
          <div class="muted">${esc(p.fullName || "")}</div>
        </article>`).join("");
    } catch (e) {
      pStatus.textContent = `تعذر البحث: ${e.message}`;
    }
  }
  pBtn?.addEventListener("click", runPlayerSearch);
  pInput?.addEventListener("keydown", (e) => { if (e.key === "Enter") runPlayerSearch(); });

  loadMatches(false);
  scheduleAutoRefresh();
}
document.addEventListener("DOMContentLoaded", initLiveCenter);
