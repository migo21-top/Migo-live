(() => {
  const $ = id => document.getElementById(id), list = $('live-matches');
  if (!list) return;
  const date = $('live-date'), team = $('filter-team'), league = $('filter-league'), country = $('filter-country'), sort = $('sort-matches'), status = $('api-status'), error = $('live-error'), more = $('load-more-btn'), modal = $('match-modal');
  let matches = [], activeTab = 'all', shown = 18, auto = false, timer = null, requestSeq = 0;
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
    let a = matches.filter(m => { const h = teamName(homeOf(m)), v = teamName(awayOf(m)), hay = [h, v, leagueName(m)].join(' ').toLocaleLowerCase(); return (!q || hay.includes(q)) && (!league.value || String(leagueId(m)) === String(league.value)) && (!country.value || String(countryCode(m) || countryName(m)) === String(country.value)); });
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
  // Build filters from the fixtures actually returned for the selected Cairo day.
  // This prevents yesterday's/season-wide catalogue options from leaving the
  // user with leagues that have no matches on the selected date.
  function loadOptionsForDay(dayMatches) {
    const oldL = String(league.value || ''), oldC = String(country.value || '');
    const leagues = [...new Map(dayMatches.map(m => {
      const id = leagueId(m);
      return id ? [id, { id, name: leagueName(m) || 'بطولة غير محددة', group: m.league?.group || '' }] : null;
    }).filter(Boolean)).values()].sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    const countries = [...new Map(dayMatches.map(m => {
      const code = countryCode(m), name = countryName(m);
      return code || name ? [code || name, { code: code || name, name: name || code }] : null;
    }).filter(Boolean)).values()].sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    fillSelect(league, `كل دوريات اليوم (${leagues.length})`, leagues, x => x.id, x => `${x.group ? x.group + ' · ' : ''}${x.name}`, oldL);
    fillSelect(country, `كل الدول اليوم (${countries.length})`, countries, x => x.code, x => x.name, oldC);
    // If the previous selection is not present today, reset to all today's leagues.
    if (oldL && !leagues.some(x => String(x.id) === oldL)) league.value = '';
    if (oldC && !countries.some(x => String(x.code) === oldC)) country.value = '';
  }
  async function load() {
    const seq = ++requestSeq; $('load-matches').disabled = true; error.hidden = true; status.textContent = 'جارٍ تحميل المباريات...'; list.innerHTML = '<div class="panel">جارٍ تحميل المباريات...</div>';
    try {
      const health = await api('/api/health');
      if (!health.configured) throw Error('مفتاح PitchAPI غير مضبوط في Cloudflare باسم PITCHAPI_KEY.');
      const d = date.value || today();
      const p = await api(`/api/matches?date=${encodeURIComponent(d)}&timezone=Africa%2FCairo`);
      const all = rows(p); if (seq !== requestSeq) return; matches = all;
      loadOptionsForDay(matches);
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
    const rows = sourceRows.map(r => Array.isArray(r) ? r : [r]).filter(r => r.length);
    const players = rows.flat();
    if (!players.length) return `<div class="lineup-box"><h4>${esc(teamName(teamObj))}</h4><p class="muted">لم يتم الإعلان عن التشكيلة الرسمية بعد، أو أن بياناتها غير مكتملة.</p></div>`;
    if (teamObj.confirmed !== true || players.length !== 11) {
      return `<div class="lineup-box"><h4>${esc(teamName(teamObj))}</h4><p class="muted">التشكيلة الرسمية غير مكتملة؛ لن نضيف أو نخمن أي لاعب.</p><div class="bench-list">${players.map(p=>`<span>${esc(p.number ?? '—')} · ${esc(p.name)}</span>`).join('')}</div></div>`;
    }

    // Render the pitch vertically: goalkeeper at the bottom, then defence,
    // midfield and attack towards the top. Use the declared formation to keep
    // tactical lines separate; coordinates only order players within each line.
    const validCoordinate = p => Number.isFinite(Number(p.pitch_x)) && Number.isFinite(Number(p.pitch_y)) &&
      Number(p.pitch_x) >= 0 && Number(p.pitch_x) <= 1 && Number(p.pitch_y) >= 0 && Number(p.pitch_y) <= 1;
    const hasCoordinates = players.every(validCoordinate);
    const formationCounts = String(teamObj.formation || '').match(/\d+/g)?.map(Number) || [];
    const validFormation = formationCounts.length >= 2 && formationCounts.every(n => n > 0) && formationCounts.reduce((a,b)=>a+b,0) === 10;
    const keeper = players.find(p => p.role === 'goalkeeper');
    let pitchRows = [];
    if (hasCoordinates && keeper && validFormation) {
      const outfield = players.filter(p => p !== keeper);
      const meanY = outfield.reduce((sum, p) => sum + Number(p.pitch_y), 0) / outfield.length;
      const direction = meanY >= Number(keeper.pitch_y) ? 1 : -1;
      outfield.sort((a,b) => direction * (Number(a.pitch_y)-Number(b.pitch_y)));
      pitchRows = [[keeper]];
      let offset = 0;
      for (const count of formationCounts) {
        pitchRows.push(outfield.slice(offset, offset + count));
        offset += count;
      }
    } else if (hasCoordinates) {
      // Fallback only groups clearly separated source coordinate bands; it
      // never fabricates roles or assigns a player to a guessed position.
      const sorted = [...players].sort((a,b)=>Number(a.pitch_y)-Number(b.pitch_y));
      const gaps = [];
      for (let i=1;i<sorted.length;i++) gaps.push({ index:i, gap:Math.abs(Number(sorted[i].pitch_y)-Number(sorted[i-1].pitch_y)) });
      const cuts = gaps.filter(x=>x.gap>=0.055).map(x=>x.index);
      let start=0;
      for (const end of [...cuts, sorted.length]) { pitchRows.push(sorted.slice(start,end)); start=end; }
      // The source may reverse the direction for the away team. Keep the
      // goalkeeper at the bottom whenever its canonical role is known.
      if (keeper) {
        const k = pitchRows.findIndex(row=>row.includes(keeper));
        if (k >= 0) pitchRows = [...pitchRows.slice(k), ...pitchRows.slice(0,k).reverse()];
      }
    } else if (validFormation) {
      // Universal fallback: keep the Bayern pitch UI for every confirmed XI,
      // even when a competition omits player coordinates. Use only the
      // provider's confirmed XI and declared formation; never add players.
      // If a keeper is identified by the canonical player role, pin that
      // player to the bottom row. Remaining players are placed into the
      // declared line sizes in the provider's supplied order.
      const orderedPlayers = [...players];
      const knownKeeper = orderedPlayers.find(p => p.role === 'goalkeeper');
      const outfield = knownKeeper ? orderedPlayers.filter(p => p !== knownKeeper) : orderedPlayers;
      const fallbackRows = [];
      if (knownKeeper) fallbackRows.push([knownKeeper]);
      let offset = 0;
      for (const count of formationCounts) {
        fallbackRows.push(outfield.slice(offset, offset + count));
        offset += count;
      }
      pitchRows = fallbackRows.filter(row => row.length);
    } else {
      // Even without a parseable formation, render the same pitch component.
      // Preserve provider row grouping and space the rows evenly.
      pitchRows = rows.length ? rows : [players];
    }
    const bottomToTopRows = pitchRows;
    const playerCard = p => {
      const number = p.number ?? '—';
      const avatar = p.image_url
        ? `<img class="bayern-player-photo" src="${esc(p.image_url)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'bayern-shirt-number',textContent:${JSON.stringify(String(number))}}))">`
        : `<span class="bayern-shirt-number">${esc(number)}</span>`;
      const name = esc(p.name || 'لاعب');
      const content = `<span class="bayern-player-avatar">${avatar}</span><span class="bayern-player-name">${name}</span>`;
      return p.id ? `<a class="bayern-player" href="/player.html?id=${encodeURIComponent(p.id)}" title="${name}">${content}</a>` : `<span class="bayern-player">${content}</span>`;
    };
    const field = `<div class="bayern-pitch" aria-label="التشكيلة الرسمية على أرض الملعب">
      <div class="bayern-pitch-mark bayern-center-circle"></div><div class="bayern-halfway-line"></div>
      <div class="bayern-penalty-area bayern-penalty-top"></div><div class="bayern-penalty-area bayern-penalty-bottom"></div>
      ${bottomToTopRows.map((row,index) => {
        const sorted = [...row].sort((a,b) => Number(b.pitch_x ?? 0.5)-Number(a.pitch_x ?? 0.5));
        const y = bottomToTopRows.length === 1 ? 50 : 88 - index * (76 / (bottomToTopRows.length - 1));
        return `<div class="bayern-line" style="top:${y.toFixed(2)}%">${sorted.map(playerCard).join('')}</div>`;
      }).join('')}
    </div>`;
    const confirmation = 'التشكيلة الرسمية';
    const bench = (teamObj.substitutes || []).map(p => `<span>${esc(p.number ?? '—')} · ${esc(p.name)}</span>`).join('') || '<small>غير متاح</small>';
    return `<div class="lineup-box bayern-lineup"><div class="pitch-heading"><b>${esc(teamName(teamObj))}</b><span>${esc(teamObj.formation || 'التشكيل الأساسي')} · ${confirmation}</span></div>${field}<div class="bench-list"><b>البدلاء</b>${bench}</div></div>`;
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
      const lineupsHtml = `<div class="lineups-pitches">${homeLine ? pitch(homeLine, 'home', id) : `<div class="lineup-box"><h4>${esc(teamName(homeOf(item)))}</h4><p class="muted">لم يتم الإعلان عن التشكيلة الرسمية بعد.</p></div>`}${awayLine ? pitch(awayLine, 'away', id) : `<div class="lineup-box"><h4>${esc(teamName(awayOf(item)))}</h4><p class="muted">لم يتم الإعلان عن التشكيلة الرسمية بعد.</p></div>`}</div>`;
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
