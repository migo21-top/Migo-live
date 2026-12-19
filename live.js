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
  const leagueLogo = m => m?.league?.image_url || m?.competition?.image_url || '';
  const leagueLogoMarkup = m => leagueLogo(m) ? `<img class="live-league-logo" src="${esc(leagueLogo(m))}" alt="" loading="lazy">` : '<span class="league-logo-placeholder"></span>';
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
    list.innerHTML = page.map(m => { const h = homeOf(m), v = awayOf(m), c = category(m), st = stateText(m); return `<article class="live-match" data-id="${esc(idOf(m))}" tabindex="0" role="button"><div class="live-match-head"><span class="live-league">${leagueLogoMarkup(m)}${esc(leagueName(m) || 'بطولة غير محددة')} · ${esc(time(m))}</span><span class="live-badge ${c === 'live' ? 'is-live' : c === 'finished' ? 'is-finished' : ''}">${c === 'live' ? '● ' : ''}${esc(st)}</span></div><div class="live-score"><div class="live-team">${image(h.logo, teamName(h), '', h.id)}<span>${esc(teamName(h))}</span></div><strong>${esc(score(m))}</strong><div class="live-team">${image(v.logo, teamName(v), '', v.id)}<span>${esc(teamName(v))}</span></div></div><div class="muted" style="text-align:center;margin-top:10px">اضغط لعرض التفاصيل</div></article>`; }).join('');
    more.hidden = a.length <= shown; more.textContent = `عرض المزيد (${page.length} من ${a.length})`;
    hydrateTeamLogos(list);
  }
  // Delegate card activation from the list so opening details keeps working
  // after filters, pagination, and automatic refreshes replace the card markup.
  list.addEventListener('click', e => {
    const card = e.target.closest('.live-match[data-id]');
    if (card && list.contains(card)) details(card.dataset.id);
  });
  list.addEventListener('keydown', e => {
    const card = e.target.closest('.live-match[data-id]');
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); details(card.dataset.id); }
  });
  async function hydrateTeamLogos(root) {
    const placeholders = [...root.querySelectorAll('.team-logo-fallback[data-team-id]')];
    const ids = [...new Set(placeholders.map(x => x.dataset.teamId).filter(Boolean))].filter(id => !teamLogoCache.has(id));
    await Promise.all(ids.map(async id => { try { const t = unwrap(await api(`/api/teams/${encodeURIComponent(id)}`)); teamLogoCache.set(id, t?.image_url || t?.logo || null); } catch { teamLogoCache.set(id, null); } }));
    placeholders.forEach(node => { const logo = teamLogoCache.get(node.dataset.teamId); if (logo) { const img = document.createElement('img'); img.src = logo; img.alt = ''; img.loading = 'lazy'; img.onerror = () => img.replaceWith(Object.assign(document.createElement('span'), { className: 'team-logo-fallback', textContent: '⚽' })); node.replaceWith(img); } });
  }
  function fillSelect(el, first, items, valueFn, labelFn, current) { el.innerHTML = `<option value="">${first}</option>` + items.map(x => `<option value="${esc(valueFn(x))}">${esc(labelFn(x))}</option>`).join(''); if (items.some(x => String(valueFn(x)) === current)) el.value = current; }
  // The index is date-specific: show only competitions that have at least
  // one fixture on the currently selected Cairo calendar day.
  function loadOptionsForDay(dayMatches) {
    const oldL = String(league.value || ''), oldC = String(country.value || '');
    const isIsraeli = m => {
      const code = String(countryCode(m) || '').trim().toUpperCase();
      const name = String(countryName(m) || '').toLowerCase();
      return ['IL', 'ISR'].includes(code) || /israel|israeli|ישראל/.test(name);
    };
    const leagues = [...new Map(dayMatches.filter(m => !isIsraeli(m)).map(m => {
      const id = leagueId(m);
      return id ? [String(id), { id, name: leagueName(m) || 'بطولة غير محددة', group: m.league?.group || '', countryCode: countryCode(m), countryName: countryName(m) }] : null;
    }).filter(Boolean)).values()]
      .sort((a,b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
    const countries = [...new Map(leagues.map(x => {
      const code = String(x.countryCode || x.countryName || '');
      const name = String(x.countryName || code);
      return code ? [code, { code, name }] : null;
    }).filter(Boolean)).values()].sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    fillSelect(league, `بطولات هذا اليوم (${leagues.length})`, leagues, x => x.id, x => `${x.group ? x.group + ' · ' : ''}${x.name}`, oldL);
    fillSelect(country, `دول هذا اليوم (${countries.length})`, countries, x => x.code, x => x.name, oldC);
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
    const players = sourceRows.flatMap(r => Array.isArray(r) ? r : [r]).filter(Boolean);
    if (!players.length) return `<div class="lineup-box"><h4>${esc(teamName(teamObj))}</h4><p class="muted">لم يتم الإعلان عن التشكيلة الرسمية بعد، أو أن بياناتها غير مكتملة.</p></div>`;
    if (players.length !== 11) {
      const stateLabel = teamObj.confirmed === true ? 'التشكيلة الرسمية' : 'التشكيلة المتوقعة';
      return `<div class="lineup-box"><h4>${esc(teamName(teamObj))}</h4><p class="muted">${stateLabel} غير مكتملة (${players.length} لاعبًا متاحًا)؛ لن نضيف أو نخمن أي لاعب.</p><div class="bench-list">${players.map(p=>`<span>${esc(p.number ?? '—')} · ${esc(p.name)}</span>`).join('')}</div></div>`;
    }
    const validCoordinate = p => Number.isFinite(Number(p.pitch_x)) && Number.isFinite(Number(p.pitch_y)) && Number(p.pitch_x) >= 0 && Number(p.pitch_x) <= 1 && Number(p.pitch_y) >= 0 && Number(p.pitch_y) <= 1;
    const allHaveCoordinates = players.every(validCoordinate);
    const keeper = players.find(p => p.role === 'goalkeeper');
    const card = p => {
      const number = p.number ?? '—';
      const avatar = p.image_url
        ? `<img class="bayern-player-photo" src="${esc(p.image_url)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'bayern-shirt-number',textContent:${JSON.stringify(String(number))}}))">`
        : `<span class="bayern-shirt-number">${esc(number)}</span>`;
      const name = esc(p.name || 'لاعب');
      const content = `<span class="bayern-player-avatar">${avatar}</span><span class="bayern-player-name">${name}</span>`;
      return p.id ? `<a class="bayern-player" href="/player.html?id=${encodeURIComponent(p.id)}&name=${encodeURIComponent(p.name || '')}" title="${name}">${content}</a>` : `<span class="bayern-player">${content}</span>`;
    };
    let field;
    if (allHaveCoordinates) {
      // Draw the provider's native x/y axes without swapping them. The y axis
      // represents depth; mirror only that axis when the goalkeeper starts
      // on the opposite end, keeping the team's goal at the bottom.
      const keeperX = keeper && Number.isFinite(Number(keeper.pitch_x)) ? Number(keeper.pitch_x) : null;
      // Render the depth axis vertically (goalkeeper at the bottom) and the
      // lateral axis horizontally. PitchAPI's supplied coordinates are swapped
      // here because the previous mapping made the formation read sideways.
      const mirrorDepth = keeperX !== null && keeperX >= 0.5;
      const positioned = players.map(p => {
        const lateral = Number(p.pitch_y);
        const x = 5 + lateral * 90;
        const rawDepth = Number(p.pitch_x);
        const y = 7 + (mirrorDepth ? rawDepth : 1 - rawDepth) * 86;
        return `<div class="bayern-lineup-slot" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">${card(p)}</div>`;
      }).join('');
      field = `<div class="bayern-pitch" aria-label="التشكيلة الرسمية على أرض الملعب"><div class="bayern-pitch-mark bayern-center-circle"></div><div class="bayern-halfway-line"></div><div class="bayern-penalty-area bayern-penalty-top"></div><div class="bayern-penalty-area bayern-penalty-bottom"></div>${positioned}</div>`;
    } else {
      // If the provider omits coordinates, use its declared formation as line
      // sizes. The provider's confirmed XI order is preserved; no player is added.
      const counts = String(teamObj.formation || '').match(/\d+/g)?.map(Number) || [];
      const validFormation = counts.length >= 2 && counts.every(n => n > 0) && counts.reduce((a,b)=>a+b,0) === 10;
      if (!validFormation) return `<div class="lineup-box"><h4>${esc(teamName(teamObj))}</h4><p class="muted">التشكيلة رسمية، لكن المصدر لم يرسل إحداثيات أو خطة قابلة للرسم؛ لن نخمن أماكن اللاعبين.</p><div class="bench-list">${players.map(p=>`<span>${esc(p.number ?? '—')} · ${esc(p.name)}</span>`).join('')}</div></div>`;
      const outfield = keeper ? players.filter(p => p !== keeper) : [...players];
      const rows = keeper ? [[keeper]] : [];
      let offset = 0;
      for (const n of counts) { rows.push(outfield.slice(offset, offset+n)); offset += n; }
      const positioned = rows.flatMap((row, ri) => row.map((p, ci) => {
        const x = 50 + (ci - (row.length-1)/2) * Math.min(82/Math.max(row.length,1), 20);
        const y = 90 - ri * (78 / Math.max(rows.length-1,1));
        return `<div class="bayern-lineup-slot" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">${card(p)}</div>`;
      })).join('');
      field = `<div class="bayern-pitch" aria-label="التشكيلة الرسمية على أرض الملعب"><div class="bayern-pitch-mark bayern-center-circle"></div><div class="bayern-halfway-line"></div><div class="bayern-penalty-area bayern-penalty-top"></div><div class="bayern-penalty-area bayern-penalty-bottom"></div>${positioned}</div>`;
    }
    const bench = (teamObj.substitutes || []).map(p => `<span>${esc(p.number ?? '—')} · ${esc(p.name)}</span>`).join('') || '<small>غير متاح</small>';
    return `<div class="lineup-box bayern-lineup"><div class="pitch-heading"><b>${esc(teamName(teamObj))}</b><span>${esc(teamObj.formation || 'التشكيل الأساسي')} · ${teamObj.confirmed === true ? 'التشكيلة الرسمية المؤكدة' : 'تشكيلة متوقعة غير مؤكدة'}</span></div>${field}<div class="bench-list"><b>البدلاء</b>${bench}</div></div>`;
  }

  function detailFacts(item, fallback) {
    const facts = [['موعد المباراة', item.date ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Cairo' }).format(new Date(item.date)) : null], ['الملعب', item.venue?.name || item.stadium], ['الحكم', typeof item.referee === 'string' ? item.referee : item.referee?.name], ['الجولة', item.round || item.round_name], ['الموسم', item.season]];
    return `<div class="match-facts">${facts.filter(x => x[1] !== undefined && x[1] !== null && x[1] !== '').map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('') || '<p class="muted">تفاصيل إضافية غير متاحة لهذه المباراة.</p>'}</div>`;
  }
  function eventRows(raw, item) {
    return rows(raw).map(x => { const minute = x.minute ?? x.time?.elapsed ?? x.elapsed; const added = x.minute_added ?? x.time?.extra ?? x.added; const tid = x.team_id ?? x.team?.id; return { type: x.event_type || x.type || 'حدث', player: x.player?.name || x.player_name || '', minute: minute == null ? '' : `${minute}${added ? `+${added}` : ''}'`, team: tid === homeOf(item).id ? teamName(homeOf(item)) : tid === awayOf(item).id ? teamName(awayOf(item)) : (x.team?.name || ''), extra: x.detail || x.comments || x.sub_in_player?.name || x.player_in?.name || x.assist?.name || (x.player_out?.name ? `خروج: ${x.player_out.name}` : '') }; });
  }
  function statsHtml(raw) {
    const periods = raw?.data?.periods || raw?.periods || [];
    if (periods.length) return periods.map(period => `<div class="stats-team-block"><h4>${esc(period.period)}</h4>${(period.groups || []).map(group => `<h5>${esc(group.name)}</h5>${(group.items || []).map(item => `<div class="live-event"><span>${esc(item.title || item.key)}</span><b>${esc(item.home ?? '—')} – ${esc(item.away ?? '—')}</b></div>`).join('')}`).join('')}</div>`).join('');
    const liveStats = raw?.data?.stats || raw?.stats || [];
    if (liveStats.length) return `<div class="stats-team-block">${liveStats.map(item => `<div class="live-event"><span>${esc(item.title || item.key)}</span><b>${esc(item.home ?? '—')} – ${esc(item.away ?? '—')}</b></div>`).join('')}</div>`;
    const providerTeams = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
    if (providerTeams.some(team => Array.isArray(team.statistics))) return providerTeams.map(team => `<div class="stats-team-block"><h4>${esc(team.team?.name || 'الفريق')}</h4>${(team.statistics || []).map(stat => `<div class="live-event"><span>${esc(stat.type || stat.key || 'إحصائية')}</span><b>${esc(stat.value ?? '—')}</b></div>`).join('')}</div>`).join('');
    return '<p class="muted">إحصائيات المباراة غير متاحة حتى الآن.</p>';
  }
  const statLabels = { rating: 'التقييم', minutes: 'دقائق اللعب', minutes_played: 'دقائق اللعب', goals: 'الأهداف', assists: 'التمريرات الحاسمة', xg: 'الأهداف المتوقعة', xa: 'التمريرات المتوقعة', xg_and_xa: 'الأهداف والتمريرات المتوقعة', shots: 'التسديدات', shots_on_target: 'تسديدات على المرمى', touches: 'اللمسات', passes: 'التمريرات', accurate_passes: 'التمريرات الدقيقة', chances_created: 'الفرص المصنوعة', top_stats: 'أبرز الإحصائيات', defensive_actions: 'الإجراءات الدفاعية', expected_assists: 'التمريرات الحاسمة المتوقعة', tackles: 'التدخلات', interceptions: 'الاعتراضات', clearances: 'التشتيت', recoveries: 'استعادة الكرة', duels_won: 'الالتحامات الناجحة', saves: 'التصديات', yellow_cards: 'بطاقات صفراء', red_cards: 'بطاقات حمراء', key_passes: 'التمريرات المفتاحية', dribbles: 'المراوغات', fouls: 'الأخطاء', offsides: 'التسلل', rating_title: 'التقييم' };
  function flattenStats(stats) {
    const out = [], seen = new Set();
    const add = (key, value) => {
      if (value === null || value === undefined || value === '' || typeof value === 'boolean') return;
      if (typeof value === 'object') {
        if (value.value !== undefined) value = value.value;
        else if (value.display_value !== undefined) value = value.display_value;
        else if (value.total !== undefined) value = value.total;
        else value = Object.values(value).filter(v => v !== null && v !== undefined).join(' / ');
      }
      const label = statLabels[String(key).toLowerCase()] || String(key).replaceAll('_', ' ');
      const signature = `${label}:${value}`;
      if (!seen.has(signature)) { seen.add(signature); out.push([label, value]); }
    };
    const walk = value => {
      if (Array.isArray(value)) { value.forEach(walk); return; }
      if (!value || typeof value !== 'object') return;
      // PitchAPI typed metrics use { key: 'goals', integer: 2 } or
      // { key: 'rating', double: 6.15 }. The old renderer treated the
      // metadata fields as separate metrics, producing chips like
      // "goals: key" and "integer: 0".
      if (typeof value.key === 'string') {
        const typed = ['integer', 'double', 'string', 'fractionWithPercentage', 'percentage', 'value', 'total', 'display_value'].find(k => Object.prototype.hasOwnProperty.call(value, k));
        if (typed) { add(value.key, value[typed]); return; }
      }
      const metricKey = value.key || value.type || value.name || value.title;
      if (metricKey && ('value' in value || 'total' in value || 'display_value' in value)) {
        add(metricKey, value.value ?? value.display_value ?? value.total);
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        if (['player','id','player_id','team_id','match_id','name','image_url','photo','shirt_number','team','league','grid','pos','position','number','key','type'].includes(key)) continue;
        if (child && typeof child === 'object') walk(child);
      }
    };
    walk(stats);
    return out.slice(0, 18);
  }

  function playerStatsHtml(raw, matchId, lineups) {
    const payload = raw?.data || raw || {};
    const suppliedRaw = Array.isArray(payload) ? payload : Array.isArray(payload.players) ? payload.players : Array.isArray(payload.data) ? payload.data : rows(raw);
    const supplied = suppliedRaw.flatMap(group => Array.isArray(group?.players) ? group.players.map(item => ({ ...item, team: item.team || group.team || null })) : [group]).map(row => {
      if (row?.player && Array.isArray(row.statistics) && !row.stats) return { ...row, stats: row.statistics[0] || row.statistics };
      return row;
    });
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
      const statGroups = row.stats || row.groups || row.stat_groups || row.statistics || [row.top_stats, row.attack, row.defense, row.duels].filter(Boolean);
      const stats = flattenStats(statGroups);
      const playerTitle = p.id ? `<a href="player.html?id=${encodeURIComponent(p.id)}&matchId=${encodeURIComponent(matchId)}"><b>${esc(p.name || 'لاعب')}</b></a>` : `<b>${esc(p.name || 'لاعب')}</b>`;
      return `<article class="panel player-stat-card">${playerTitle}${(row.teamName || row.team?.name) ? `<small>${esc(row.teamName || row.team.name)}</small>` : ''}<div class="muted" style="margin-top:8px">${stats.length ? stats.map(([k, v]) => `<span class="player-stat-chip">${esc(k)}: <b>${esc(v)}</b></span>`).join('') : '<span class="stats-unavailable">الإحصائيات الفردية غير منشورة من المصدر</span>'}</div></article>`;
    }).join('')}</div>`;
  }
  async function details(id) {
    const m = matches.find(x => String(idOf(x)) === String(id)); if (!m || !modal) return;
    const h = homeOf(m), a = awayOf(m);
    $('modal-title').textContent = `${teamName(h)} ضد ${teamName(a)}`;
    $('modal-league').innerHTML = `${leagueLogoMarkup(m)}${esc(leagueName(m))}`;
    $('modal-body').innerHTML = '<div class="panel">جارٍ تحميل تفاصيل المباراة...</div>';
    modal.classList.add('open');
    try {
      const [detailRaw, lineupsRaw, eventsRaw, statsRaw, playerStatsRaw, liveRaw] = await Promise.all([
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
      $('modal-body').innerHTML = `<div class="modal-hero"><div class="modal-team">${image(homeOf(item).logo || h.logo, teamName(homeOf(item)), '', h.id)}<span>${esc(teamName(homeOf(item)))}</span></div><div><div class="modal-score">${esc(matchScore)}</div><div class="muted">${esc(stateText(item))}${esc(liveClock)}${esc(liveFreshness)} · ${esc(time(m))}</div></div><div class="modal-team">${image(awayOf(item).logo || a.logo, teamName(awayOf(item)), '', a.id)}<span>${esc(teamName(awayOf(item)))}</span></div></div><section class="modal-section"><h3>معلومات المباراة</h3>${detailFacts(item, m)}</section><section class="modal-section"><h3>تشكيل الفريقين</h3>${lineupsHtml}</section><section class="modal-section"><h3>أحداث المباراة</h3>${eventsHtml}</section><section class="modal-section"><h3>إحصائيات الفريقين</h3>${statsHtml(shownStats)}</section><section class="modal-section"><h3>إحصائيات اللاعبين</h3>${playerStatsHtml(playerStatsRaw, id, lineups)}</section>`;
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
