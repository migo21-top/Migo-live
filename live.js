(() => {
  const $ = id => document.getElementById(id), list = $('live-matches');
  if (!list) return;
  const date = $('live-date'), team = $('filter-team'), league = $('filter-league'), country = $('filter-country'), sort = $('sort-matches'), status = $('api-status'), error = $('live-error'), more = $('load-more-btn'), modal = $('match-modal');
  let matches = [], activeTab = 'all', shown = 18, auto = false, timer = null, requestSeq = 0, optionsLoaded = false;
  const teamLogoCache = new Map();
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rows = x => Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : Array.isArray(x?.results) ? x.results : [];
  const unwrap = x => x?.data && !Array.isArray(x.data) ? x.data : x;
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const api = async path => { const r = await fetch(path); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw Error('استجابة API غير مفهومة'); } if (!r.ok) throw Error((typeof j.error === 'string' ? j.error : j.error?.message) || j.message || `HTTP ${r.status}`); return j; };
  const idOf = m => m?.id ?? m?.matchId ?? '';
  const homeOf = m => m?.homeTeam || m?.home_team || {};
  const awayOf = m => m?.awayTeam || m?.away_team || {};
  const teamName = t => typeof t === 'string' ? t : (t?.name || t?.shortName || t?.displayName || 'غير معروف');
  const leagueName = m => m?.league?.name || m?.competition?.name || m?.leagueName || '';
  const leagueId = m => String(m?.league?.id ?? m?.competition?.id ?? m?.league?.name ?? m?.leagueName ?? '');
  const countryName = m => m?.country?.name || m?.league?.country?.name || m?.league?.country || '';
  const countryCode = m => String(m?.country?.code || m?.league?.country?.code || '');
  const stateText = m => String(m?.state?.description || m?.status?.description || m?.status || 'غير معروف');
  function category(m) {
    const s = `${m?.state?.category || ''} ${m?.status?.short || ''} ${stateText(m)}`.toLowerCase();
    if (/not.?started|scheduled|upcoming/.test(s)) return 'upcoming';
    if (/live|in.?play|started|first.?half|second.?half|half.?time|extra.?time|penalt|جارية/.test(s)) return 'live';
    if (/finished|full.?time|ended|final|انتهت|postponed|مؤجلة|cancel|ملغاة|awarded/.test(s)) return 'finished';
    return 'upcoming';
  }
  const kickoff = m => { const n = Date.parse(m?.date || m?.startDate || ''); return Number.isFinite(n) ? n : 0; };
  const score = m => m?.state?.score?.current ?? m?.score?.current ?? '—';
  const time = m => kickoff(m) ? new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }).format(new Date(kickoff(m))) : 'موعد غير محدد';
  const image = (src, alt, cls = '', teamId = '') => src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'team-logo-fallback',textContent:'⚽'}))">` : `<span class="team-logo-fallback" ${teamId ? `data-team-id="${esc(teamId)}"` : ''}>⚽</span>`;
  function updateCounts(a) { const c = { live: 0, upcoming: 0, finished: 0 }; a.forEach(m => c[category(m)]++); $('count-live').textContent = c.live; $('count-upcoming').textContent = c.upcoming; $('count-finished').textContent = c.finished; $('count-all').textContent = a.length; }
  function filtered() {
    const q = (team.value || '').trim().toLocaleLowerCase();
    let a = matches.filter(m => { const h = teamName(homeOf(m)), v = teamName(awayOf(m)), hay = [h, v, leagueName(m)].join(' ').toLocaleLowerCase(); return (!q || hay.includes(q)) && (!league.value || leagueId(m) === league.value) && (!country.value || countryCode(m) === country.value); });
    updateCounts(a);
    if (activeTab !== 'all') a = a.filter(m => category(m) === activeTab);
    a.sort((x, y) => sort.value === 'kickoff-desc' ? kickoff(y) - kickoff(x) : sort.value === 'live-first' ? (category(x) === 'live' ? -1 : category(y) === 'live' ? 1 : kickoff(x) - kickoff(y)) : kickoff(x) - kickoff(y));
    return a;
  }
  function render() {
    const a = filtered();
    if (!a.length) { list.innerHTML = `<div class="panel live-empty"><strong>لا توجد مباريات في هذا اليوم أو بهذه الفلاتر.</strong><p class="muted">جرّب اختيار تاريخ آخر أو غيّر البطولة. عدم ظهور مباراة لا يعني أن البطولة غير مدعومة.</p></div>`; more.hidden = true; return; }
    const page = a.slice(0, shown);
    list.innerHTML = page.map(m => { const h = homeOf(m), v = awayOf(m), c = category(m), st = stateText(m); return `<article class="live-match" data-id="${esc(idOf(m))}" tabindex="0" role="button"><div class="live-match-head"><span>${esc(leagueName(m) || 'بطولة غير محددة')} · ${esc(time(m))}</span><span class="live-badge ${c === 'live' ? 'is-live' : c === 'finished' ? 'is-finished' : ''}">${c === 'live' ? '● ' : ''}${esc(st)}</span></div><div class="live-score"><div class="live-team">${image(h.logo, teamName(h), '', h.id)}<span>${esc(teamName(h))}</span></div><strong>${esc(score(m))}</strong><div class="live-team">${image(v.logo, teamName(v), '', v.id)}<span>${esc(teamName(v))}</span></div></div><div class="muted" style="text-align:center;margin-top:10px">اضغط لعرض التفاصيل</div></article>`; }).join('');
    more.hidden = a.length <= shown; more.textContent = `عرض المزيد (${page.length} من ${a.length})`;
    list.querySelectorAll('[data-id]').forEach(el => { const go = () => details(el.dataset.id); el.addEventListener('click', go); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    hydrateTeamLogos(list);
  }
  async function hydrateTeamLogos(root) {
    const placeholders = [...root.querySelectorAll('.team-logo-fallback[data-team-id]')];
    const ids = [...new Set(placeholders.map(x => x.dataset.teamId).filter(Boolean))].filter(id => !teamLogoCache.has(id));
    await Promise.all(ids.map(async id => { try { const t = unwrap(await api(`/api/teams/${encodeURIComponent(id)}`)); teamLogoCache.set(id, t?.image_url || t?.logo || null); } catch { teamLogoCache.set(id, null); } }));
    placeholders.forEach(node => { const logo = teamLogoCache.get(node.dataset.teamId); if (logo) { const img = document.createElement('img'); img.src = logo; img.alt = ''; img.loading = 'lazy'; img.onerror = () => img.replaceWith(Object.assign(document.createElement('span'), { className: 'team-logo-fallback', textContent: '⚽' })); node.replaceWith(img); } });
  }
  function fillSelect(el, first, items, valueFn, labelFn, current) { el.innerHTML = `<option value="">${first}</option>` + items.map(x => `<option value="${esc(valueFn(x))}">${esc(labelFn(x))}</option>`).join(''); if (items.some(x => String(valueFn(x)) === current)) el.value = current; }
  async function loadOptions() {
    const oldL = league.value, oldC = country.value;
    const [ls, cs] = await Promise.all([api('/api/leagues'), api('/api/countries')]);
    fillSelect(league, 'كل البطولات', rows(ls), x => x.id, x => `${x.group ? x.group + ' · ' : ''}${x.name}`, oldL);
    fillSelect(country, 'كل الدول', rows(cs), x => x.code, x => x.name, oldC);
  }
  async function load() {
    const seq = ++requestSeq; $('load-matches').disabled = true; error.hidden = true; status.textContent = 'جارٍ تحميل المباريات...'; list.innerHTML = '<div class="panel">جارٍ تحميل المباريات...</div>';
    try {
      const health = await api('/api/health');
      if (!health.configured) throw Error('مفتاح PitchAPI غير مضبوط في Cloudflare باسم PITCHAPI_KEY.');
      const d = date.value || today();
      const p = await api(`/api/matches?date=${encodeURIComponent(d)}&timezone=Africa%2FCairo`);
      const all = rows(p); if (seq !== requestSeq) return; matches = all;
      if (!optionsLoaded) { await loadOptions(); optionsLoaded = true; }
      shown = 18; render();
      status.textContent = `PitchAPI · ${matches.length} مباراة · ${p.meta?.catalogueCompetitions || 'كل البطولات المتاحة'} بطولة · توقيت القاهرة`;
      const coverage = $('coverage-note'); if (coverage && Array.isArray(p.meta?.unavailableCompetitions)) coverage.hidden = false;
      status.className = 'api-status ok';
    } catch (e) {
      if (seq !== requestSeq) return; status.textContent = 'غير متصل'; status.className = 'api-status bad'; error.textContent = e.message; error.hidden = false; list.innerHTML = '<div class="panel live-empty">تعذر تحميل المباريات. راجع مفتاح PitchAPI في Cloudflare.</div>';
    } finally { if (seq === requestSeq) $('load-matches').disabled = false; }
  }
  function pitch(teamObj, side, matchId) {
    const sourceRows = Array.isArray(teamObj?.initialLineup) ? teamObj.initialLineup : [];
    const originalRows = sourceRows.map(r => Array.isArray(r) ? r : [r]).filter(r => r.length);
    const players = originalRows.flat().filter(Boolean);
    if (!players.length) return `<div class="lineup-box"><h4>${esc(teamName(teamObj))}</h4><p class="muted">التشكيلة غير متاحة لهذه المباراة حتى الآن.</p></div>`;
    // PitchAPI position_id on starters is a formation-slot number, NOT a role.
    // Use normalized pitch_y coordinates to preserve actual defensive/midfield/attack spacing.
    const coordinateRows = () => {
      const withCoords = players.filter(p => Number.isFinite(Number(p.pitch_y)) && Number(p.pitch_y) >= 0 && Number(p.pitch_y) <= 1);
      if (withCoords.length < Math.max(6, Math.floor(players.length * 0.65))) return null;
      const sorted = [...withCoords].sort((a,b) => Number(a.pitch_y) - Number(b.pitch_y));
      const clusters = [];
      for (const player of sorted) {
        const y = Number(player.pitch_y);
        let row = clusters.find(r => Math.abs(r.center - y) <= 0.075);
        if (!row) { row = { center: y, players: [] }; clusters.push(row); }
        row.players.push(player);
        row.center = row.players.reduce((n,x) => n + Number(x.pitch_y), 0) / row.players.length;
      }
      if (clusters.length < 3) return null;
      // Determine which end is the goalkeeper by matching the remaining line sizes
      // against the declared formation. This handles home/away teams whose y-axis
      // runs in opposite directions; the keeper is always rendered at the bottom.
      const formation = String(teamObj.formation || '').split('-').map(Number).filter(n => Number.isInteger(n) && n > 0);
      const mismatch = rows => {
        if (!formation.length || rows.length !== formation.length) return 999;
        const direct = rows.reduce((n,r,i) => n + Math.abs(r.players.length - formation[i]), 0);
        const reverse = rows.reduce((n,r,i) => n + Math.abs(r.players.length - formation[formation.length - 1 - i]), 0);
        return Math.min(direct, reverse);
      };
      const fromLow = clusters.slice(1), fromHigh = clusters.slice(0, -1);
      const lowScore = mismatch(fromLow), highScore = mismatch(fromHigh);
      let keeperIndex;
      if (lowScore < highScore) keeperIndex = 0;
      else if (highScore < lowScore) keeperIndex = clusters.length - 1;
      else if (clusters[0].players.length !== clusters[clusters.length - 1].players.length) keeperIndex = clusters[0].players.length < clusters[clusters.length - 1].players.length ? 0 : clusters.length - 1;
      else keeperIndex = 0; // documented coordinate convention fallback
      const keeper = clusters[keeperIndex];
      const outfield = clusters.filter((_,i) => i !== keeperIndex).sort((a,b) => keeperIndex === 0 ? b.center - a.center : a.center - b.center).map(r => r.players);
      if (keeper.players.length > 2) return null;
      return { keeper: keeper.players, outfield };
    };
    const coords = coordinateRows();
    let orderedRows;
    if (coords) {
      const outfield = coords.outfield;
      orderedRows = outfield.map((row, i) => ({ role: i === 0 ? 'attack' : i === outfield.length - 1 ? 'defence' : 'midfield', players: row.sort((a,b) => Number(a.pitch_x ?? 0.5) - Number(b.pitch_x ?? 0.5)) }));
      orderedRows.push({ role: 'goalkeeper', players: coords.keeper });
    } else {
      // Last-resort layout from the formation string: one keeper plus the declared outfield lines.
      const counts = String(teamObj.formation || '').split('-').map(Number).filter(n => Number.isInteger(n) && n > 0);
      if (counts.length && counts.reduce((a,b)=>a+b,0) === players.length - 1) {
        let cursor = 0;
        const outfield = counts.map(n => { const row = players.slice(cursor, cursor+n); cursor += n; return row; }).reverse();
        orderedRows = outfield.map((row,i)=>({ role:i===0?'attack':i===outfield.length-1?'defence':'midfield',players:row }));
        orderedRows.push({ role:'goalkeeper', players: players.slice(cursor,cursor+1) });
      } else {
        // Keep every player visible and never mislabel formation-slot IDs as midfield roles.
        const rows = originalRows.map(r=>r.filter(Boolean)).filter(r=>r.length);
        orderedRows = rows.slice().reverse().map((row,i)=>({role:i===0?'attack':i===rows.length-1?'defence':'midfield',players:row}));
      }
    }
    const confirmation = teamObj.confirmed ? 'تشكيل مؤكد' : `تشكيل متوقع${teamObj.lineupType ? ` · ${esc(teamObj.lineupType)}` : ''}`;
    const playerCard = p => `<a class="pitch-player" title="${esc(p.name)}" href="player.html?id=${encodeURIComponent(p.id || '')}&matchId=${encodeURIComponent(matchId)}"><span class="shirt-number">${esc(p.number ?? '—')}</span><span class="pitch-player-name">${esc(p.name || 'لاعب')}</span>${p.is_captain ? '<small class="captain-tag">C</small>' : ''}</a>`;
    return `<div class="lineup-box"><div class="pitch-heading"><b>${esc(teamName(teamObj))}</b><span>${esc(teamObj.formation || 'التشكيل الأساسي')} · ${confirmation}</span></div><div class="football-pitch"><div class="pitch-half"></div><div class="pitch-circle"></div>${orderedRows.map(row => `<div class="pitch-row pitch-row-${row.role}">${row.players.map(playerCard).join('')}</div>`).join('')}</div><div class="bench-list"><b>البدلاء</b>${(teamObj.substitutes || []).length ? (teamObj.substitutes || []).map(p => `<span><a href="player.html?id=${encodeURIComponent(p.id || '')}&matchId=${encodeURIComponent(matchId)}">${esc(p.number ?? '—')} · ${esc(p.name)}</a></span>`).join('') : 'غير متاح'}</div></div>`;
  }
  function detailFacts(item, fallback) {
    const facts = [['موعد المباراة', item.date ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Cairo' }).format(new Date(item.date)) : null], ['الملعب', item.venue?.name || item.stadium], ['الحكم', typeof item.referee === 'string' ? item.referee : item.referee?.name], ['الجولة', item.round || item.round_name], ['الموسم', item.season]];
    return `<div class="match-facts">${facts.filter(x => x[1] !== undefined && x[1] !== null && x[1] !== '').map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('') || '<p class="muted">تفاصيل إضافية غير متاحة لهذه المباراة.</p>'}</div>`;
  }
  function eventRows(raw, item) {
    return rows(raw).map(x => ({ type: x.event_type || x.type || 'حدث', player: x.player?.name || x.player_name || '', minute: x.minute == null ? '' : `${x.minute}${x.minute_added || x.added ? `+${x.minute_added || x.added}` : ''}'`, team: x.team_id === homeOf(item).id ? teamName(homeOf(item)) : x.team_id === awayOf(item).id ? teamName(awayOf(item)) : '', extra: x.sub_in_player?.name || x.player_in?.name || x.assist?.name || (x.player_out?.name ? `خروج: ${x.player_out.name}` : '') }));
  }
  function statsHtml(raw) {
    const periods = raw?.data?.periods || [];
    if (periods.length) return periods.map(period => `<div class="stats-team-block"><h4>${esc(period.period)}</h4>${(period.groups || []).map(group => `<h5>${esc(group.name)}</h5>${(group.items || []).map(item => `<div class="live-event"><span>${esc(item.title || item.key)}</span><b>${esc(item.home ?? '—')} – ${esc(item.away ?? '—')}</b></div>`).join('')}`).join('')}</div>`).join('');
    const liveStats = raw?.data?.stats || [];
    if (liveStats.length) return `<div class="stats-team-block">${liveStats.map(item => `<div class="live-event"><span>${esc(item.title || item.key)}</span><b>${esc(item.home ?? '—')} – ${esc(item.away ?? '—')}</b></div>`).join('')}</div>`;
    return '<p class="muted">إحصائيات المباراة غير متاحة حتى الآن.</p>';
  }
  const statLabels = { rating: 'التقييم', minutes: 'دقائق اللعب', minutes_played: 'دقائق اللعب', goals: 'الأهداف', assists: 'التمريرات الحاسمة', xg: 'الأهداف المتوقعة', xa: 'التمريرات المتوقعة', shots: 'التسديدات', shots_on_target: 'تسديدات على المرمى', touches: 'لمسات', passes: 'التمريرات', accurate_passes: 'تمريرات صحيحة', tackles: 'التدخلات', interceptions: 'الاعتراضات', clearances: 'التشتيت', recoveries: 'استعادة الكرة', duels_won: 'الالتحامات الناجحة', saves: 'التصديات', yellow_cards: 'بطاقات صفراء', red_cards: 'بطاقات حمراء' };
  function flattenStats(stats) {
    const out = [];
    const walk = value => {
      if (Array.isArray(value)) { value.forEach(walk); return; }
      if (!value || typeof value !== 'object') return;
      if (value.key && ('value' in value || 'total' in value)) {
        const key = String(value.key).toLowerCase();
        if (value.type !== 'boolean') {
          const shown = value.total != null && value.total !== value.value ? `${value.value ?? '—'} / ${value.total}` : (value.value ?? value.display_value ?? '—');
          out.push([statLabels[key] || value.label || value.name || String(value.key).replaceAll('_', ' '), shown]);
        }
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        if (['player','id','player_id','team_id','match_id','name','image_url','shirt_number'].includes(key)) continue;
        if (child && typeof child === 'object') walk(child);
      }
    };
    walk(stats);
    return out.slice(0, 10);
  }
  function playerStatsHtml(raw, matchId, lineups) {
    const payload = raw?.data || raw || {};
    const supplied = Array.isArray(payload) ? payload : Array.isArray(payload.players) ? payload.players : rows(raw);
    const allPlayers = [];
    for (const team of [lineups?.homeTeam, lineups?.awayTeam]) {
      if (!team) continue;
      for (const p of [...(team.initialLineup || []).flat(), ...(team.substitutes || [])]) allPlayers.push({ ...p, teamName: team.name });
    }
    const byId = new Map(), byName = new Map();
    supplied.forEach(row => { const p = row.player || row; if (p.id || p.player_id) byId.set(p.id || p.player_id, row); if (p.name) byName.set(String(p.name).trim().toLowerCase(), row); });
    const data = allPlayers.length ? allPlayers.map(p => byId.get(p.id) || byName.get(String(p.name || '').trim().toLowerCase()) || p) : supplied;
    if (!data.length) return '<p class="muted">لم ينشر المصدر قائمة اللاعبين أو إحصاءاتهم لهذه المباراة بعد.</p>';
    return `<div class="player-stats-note">يتم عرض كل لاعبي التشكيل المتاحين؛ وقد تظهر الإحصائيات كغير منشورة إذا لم يرسلها مزود البيانات.</div><div class="grid player-match-grid">${data.map(row => {
      const p = row.player || row;
      const statGroups = row.stats || row.groups || row.stat_groups || [row.top_stats, row.attack, row.defense, row.duels].filter(Boolean);
      const stats = flattenStats(statGroups);
      const playerTitle = p.id ? `<a href="player.html?id=${encodeURIComponent(p.id)}&matchId=${encodeURIComponent(matchId)}"><b>${esc(p.name || 'لاعب')}</b></a>` : `<b>${esc(p.name || 'لاعب')}</b>`;
      return `<article class="panel player-stat-card">${playerTitle}${row.teamName ? `<small>${esc(row.teamName)}</small>` : ''}<div class="muted" style="margin-top:8px">${stats.length ? stats.map(([k, v]) => `<span class="player-stat-chip">${esc(k)}: <b>${esc(v)}</b></span>`).join('') : '<span class="stats-unavailable">الإحصائيات الفردية غير منشورة من المصدر</span>'}</div></article>`;
    }).join('')}</div>`;
  }
  async function details(id) {
    const m = matches.find(x => String(idOf(x)) === String(id)); if (!m) return;
    const h = homeOf(m), a = awayOf(m); $('modal-title').textContent = `${teamName(h)} ضد ${teamName(a)}`; $('modal-league').textContent = leagueName(m); $('modal-body').innerHTML = '<div class="panel">جارٍ تحميل تفاصيل المباراة...</div>'; modal.classList.add('open');
    try {
      const [detailRaw, lineupsRaw, eventsRaw, statsRaw, playersRaw, liveRaw] = await Promise.all([
        api(`/api/matches/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/lineups/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/events/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/statistics/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/matches/${encodeURIComponent(id)}/players`).catch(() => null),
        category(m) === 'live' ? api(`/api/matches/${encodeURIComponent(id)}/live`).catch(() => null) : Promise.resolve(null)
      ]);
      const item = unwrap(detailRaw) || m, lineups = unwrap(lineupsRaw) || {}, liveData = unwrap(liveRaw) || null;
      const eventSource = liveData?.events?.length ? { data: liveData.events } : eventsRaw;
      const ev = eventRows(eventSource, item);
      const eventsHtml = ev.length ? ev.map(x => `<div class="live-event"><b>${esc(x.type)} · ${esc(x.player)}</b><small>${esc(x.minute)} ${esc(x.team)}${x.extra ? ` · ${esc(x.extra)}` : ''}</small></div>`).join('') : '<p class="muted">لا توجد أحداث مسجلة أو لم تُنشر بعد.</p>';
      const homeLine = lineups.homeTeam, awayLine = lineups.awayTeam;
      const lineupsHtml = (homeLine || awayLine) ? `<div class="lineups-pitches">${homeLine ? pitch(homeLine, 'home', id) : '<div class="lineup-box">تشكيل صاحب الأرض غير متاح.</div>'}${awayLine ? pitch(awayLine, 'away', id) : '<div class="lineup-box">تشكيل الضيف غير متاح.</div>'}</div>` : '<div class="panel">التشكيلات غير متاحة لهذه المباراة أو لم تُنشر بعد.</div>';
      const matchScore = liveData?.score_home != null && liveData?.score_away != null ? `${liveData.score_home} - ${liveData.score_away}` : (item.state?.score?.current || score(m));
      const liveClock = liveData?.clock?.display ? ` · ${liveData.clock.display}` : '';
      const liveFreshness = liveData?.stale ? ' · بيانات آخر تحديث محفوظ' : '';
      const shownStats = liveData?.stats?.length ? { data: liveData } : statsRaw;
      $('modal-body').innerHTML = `<div class="modal-hero"><div class="modal-team">${image(homeOf(item).logo || h.logo, teamName(homeOf(item)), '', h.id)}<span>${esc(teamName(homeOf(item)))}</span></div><div><div class="modal-score">${esc(matchScore)}</div><div class="muted">${esc(stateText(item))}${esc(liveClock)}${esc(liveFreshness)} · ${esc(time(m))}</div></div><div class="modal-team">${image(awayOf(item).logo || a.logo, teamName(awayOf(item)), '', a.id)}<span>${esc(teamName(awayOf(item)))}</span></div></div><section class="modal-section"><h3>معلومات المباراة</h3>${detailFacts(item, m)}</section><section class="modal-section"><h3>تشكيل الفريقين</h3>${lineupsHtml}</section><section class="modal-section"><h3>أحداث المباراة</h3>${eventsHtml}</section><section class="modal-section"><h3>إحصائيات الفريقين</h3>${statsHtml(shownStats)}</section><section class="modal-section"><h3>أداء اللاعبين في المباراة</h3>${playerStatsHtml(playersRaw, id, lineups)}</section>`;
      hydrateTeamLogos($('modal-body'));
    } catch (e) { $('modal-body').innerHTML = `<div class="panel">تعذر تحميل التفاصيل: ${esc(e.message)}</div>`; }
  }
  $('modal-close').addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.classList.remove('open'); });
  $('prev-day').addEventListener('click', () => { const d = new Date((date.value || today()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); date.value = d.toISOString().slice(0, 10); load(); });
  $('next-day').addEventListener('click', () => { const d = new Date((date.value || today()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); date.value = d.toISOString().slice(0, 10); load(); });
  $('today-btn').addEventListener('click', () => { date.value = today(); load(); });
  $('load-matches').addEventListener('click', load); date.value = today(); date.addEventListener('change', load);
  [team, league, country, sort].forEach(el => { el.addEventListener('input', () => { shown = 18; render(); }); el.addEventListener('change', () => { shown = 18; render(); }); });
  document.querySelectorAll('.live-tab').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('.live-tab').forEach(x => x.classList.remove('active')); b.classList.add('active'); activeTab = b.dataset.tab; shown = 18; render(); }));
  more.addEventListener('click', () => { shown += 18; render(); });
  $('toggle-auto').addEventListener('click', () => { auto = !auto; $('toggle-auto').textContent = auto ? 'تحديث تلقائي: كل دقيقة' : 'تحديث تلقائي: متوقف'; clearInterval(timer); if (auto) timer = setInterval(() => { if (date.value === today() && document.visibilityState === 'visible') load(); }, 60000); });
  $('toggle-auto').textContent = 'تحديث تلقائي: متوقف';
  load();
})();
