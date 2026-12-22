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
  const leagueStage = m => {
    const l = m?.league || m?.competition || {};
    const value = l.division_name || l.division || l.tier_name || l.tier || l.level_name || l.level || l.stage || l.sub_name || m?.league_division || m?.league_tier || m?.division || '';
    if (value) return typeof value === 'object' ? (value.name || value.label || '') : String(value);
    const raw = String(l.originalName || l.name || '').toLowerCase();
    const country = String(m?.country?.code || l.country_code || '').toUpperCase();
    if (/segunda|laliga\s*2|la liga 2|segunda division|segunda división|laliga hypermotion/.test(raw)) return 'الدرجة الثانية';
    if (/bundesliga\s*2|2\.?\s*bundesliga|zweite bundesliga/.test(raw)) return 'الدرجة الثانية';
    if (/serie b/.test(raw) || /ligue 2/.test(raw) || /championship/.test(raw) && ['GB','GBR','ENG','UK'].includes(country)) return 'الدرجة الثانية';
    if (/laliga|la liga|primera division|primera división/.test(raw) && ['ES','ESP'].includes(country)) return 'الدرجة الأولى';
    if (/bundesliga/.test(raw) && ['DE','DEU','GER'].includes(country)) return 'الدرجة الأولى';
    return '';
  };
  const leagueLabel = m => [leagueName(m), leagueStage(m)].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' · ');
  const leagueId = m => String(m?.league?.id ?? m?.competition?.id ?? m?.league?.name ?? m?.leagueName ?? '');
  const leagueLogo = m => m?.league?.image_url || m?.competition?.image_url || '';
  const leagueLogoMarkup = m => leagueLogo(m) ? `<img class="live-league-logo" src="${esc(leagueLogo(m))}" alt="" loading="lazy">` : '<span class="league-logo-placeholder"></span>';
  const countryName = m => m?.country?.name || m?.league?.country?.name || m?.league?.country || '';
  const countryCode = m => String(m?.country?.code || m?.league?.country?.code || '');
  const stateText = m => String(m?.state?.description || m?.status?.description || m?.status || 'غير معروف');
  function category(m) {
    const s = `${m?.state?.category || ''} ${m?.status?.short || ''} ${stateText(m)}`.toLowerCase().replace(/[_-]+/g, ' ');
    if (/cancel|ملغاة|abandon|finished|full.?time|ended|final|انتهت|awarded|(^|\s)ft($|\s)/.test(s)) return 'finished';
    if (String(m?.state?.category || '').toLowerCase() === 'live' || /مباشرة|جارية|\blive\b|in.?play|in.?progress|first.?half|second.?half|half.?time|extra.?time|penalt|(^|\s)(1h|2h|ht|playing|ongoing)($|\s)/.test(s)) return 'live';
    if (/not\s*started|notstarted|(^|\s)ns($|\s)|scheduled|pre.?match|لم تبدأ|لم تبدأ بعد|لم تبدأ المباراة|مجدولة|لم تنطلق|postponed|مؤجلة/.test(s)) {
      const start = kickoff(m), age = Date.now() - start;
      if (start && age >= 10 * 60 * 1000 && age <= 4 * 60 * 60 * 1000) return 'live';
      return 'upcoming';
    }
    return 'upcoming';
  }
  const kickoff = m => { const n = Date.parse(m?.date || m?.startDate || ''); return Number.isFinite(n) ? n : 0; };
  const score = m => {
    if (category(m) === 'upcoming') return '—';
    const direct = m?.score_home != null && m?.score_away != null ? `${m.score_home} - ${m.score_away}` : null;
    const nested = m?.state?.score?.current ?? m?.score?.current;
    return direct || (nested && nested !== '—' ? nested : '—');
  };
  function liveScoreValue(raw) {
    const root = unwrap(raw) || {};
    const queue = [root];
    const seen = new Set();
    while (queue.length) {
      const x = queue.shift();
      if (!x || typeof x !== 'object' || seen.has(x)) continue;
      seen.add(x);
      const candidates = [x.score, x.scores, x.result, x.current_score, x.state?.score];
      for (const c of candidates) if (c && typeof c === 'object') queue.push(c);
      if (Array.isArray(x)) {
        const findSide = side => x.find(v => new RegExp(side, 'i').test(String(v?.side || v?.participant || v?.team || v?.name || '')));
        const h = findSide('home|local'), a = findSide('away|visitor|guest');
        const hv = h?.score?.goals ?? h?.score?.current ?? h?.score ?? h?.goals ?? h?.value;
        const av = a?.score?.goals ?? a?.score?.current ?? a?.score ?? a?.goals ?? a?.value;
        if (hv != null && av != null && Number.isFinite(Number(hv)) && Number.isFinite(Number(av))) return `${Number(hv)} - ${Number(av)}`;
        x.forEach(v => { if (v && typeof v === 'object') queue.push(v); });
        continue;
      }
      const h = x.score_home ?? x.home_score ?? x.home ?? x.home_team ?? x.localteam ?? x.local_score;
      const a = x.score_away ?? x.away_score ?? x.away ?? x.away_team ?? x.visitorteam;
      const hv = typeof h === 'object' && h !== null ? (h.current ?? h.goals ?? h.score ?? h.value) : h;
      const av = typeof a === 'object' && a !== null ? (a.current ?? a.goals ?? a.score ?? a.value) : a;
      if (hv != null && av != null && Number.isFinite(Number(hv)) && Number.isFinite(Number(av))) return `${Number(hv)} - ${Number(av)}`;
      Object.values(x).forEach(v => { if (v && typeof v === 'object') queue.push(v); });
    }
    const current = root?.score?.current ?? root?.state?.score?.current ?? root?.current_score;
    return current != null && current !== '' ? String(current) : '';
  }
  async function hydrateLiveScores(root = list) {
    const cards = [...root.querySelectorAll('.live-match[data-id][data-live="1"]')];
    await Promise.all(cards.map(async card => {
      try {
        let raw = await api(`/api/matches/${encodeURIComponent(card.dataset.id)}/live`);
        let value = liveScoreValue(raw);
        if (!value) {
          raw = await api(`/api/matches/${encodeURIComponent(card.dataset.id)}`).catch(() => null);
          value = liveScoreValue(raw);
        }
        if (value && card.isConnected) {
          const node = card.querySelector('[data-live-score]');
          if (node) node.textContent = value;
        }
      } catch {  }
    }));
  }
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
    const cardHtml = m => { const h = homeOf(m), v = awayOf(m), c = category(m), st = stateText(m); return `<article class="live-match" data-id="${esc(idOf(m))}" data-live="${c === 'live' ? '1' : '0'}" tabindex="0" role="button"><div class="live-match-head"><span class="live-league">${esc(time(m))}</span><span class="live-badge ${c === 'live' ? 'is-live' : c === 'finished' ? 'is-finished' : ''}">${c === 'live' ? '● ' : ''}${esc(st)}</span></div><div class="live-score"><div class="live-team">${image(h.logo, teamName(h), '', h.id)}<span>${esc(teamName(h))}</span></div><strong data-live-score>${esc(score(m))}</strong><div class="live-team">${image(v.logo, teamName(v), '', v.id)}<span>${esc(teamName(v))}</span></div></div><div class="muted" style="text-align:center;margin-top:10px">اضغط لعرض التفاصيل</div></article>`; };
    const groups = new Map();
    page.forEach(m => { const key = String(leagueId(m) || leagueLabel(m) || 'unknown'); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(m); });
    list.innerHTML = [...groups.entries()].map(([key, items]) => { const first = items[0]; return `<section class="league-match-group"><header class="league-group-head">${leagueLogoMarkup(first)}<span>${esc(leagueLabel(first) || 'بطولة غير محددة')}</span><span class="league-group-count">${items.length} مباراة</span></header><div class="league-group-matches">${items.map(cardHtml).join('')}</div></section>`; }).join('');
    more.hidden = a.length <= shown; more.textContent = `عرض المزيد (${page.length} من ${a.length})`;
    hydrateTeamLogos(list);
    hydrateLiveScores(list);
  }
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
  function loadOptionsForDay(dayMatches) {
    const oldL = String(league.value || ''), oldC = String(country.value || '');
    const isIsraeli = m => {
      const code = String(countryCode(m) || '').trim().toUpperCase();
      const name = String(countryName(m) || '').toLowerCase();
      return ['IL', 'ISR'].includes(code) || /israel|israeli|ישראל/.test(name);
    };
    const leagues = [...new Map(dayMatches.filter(m => !isIsraeli(m)).map(m => {
      const id = leagueId(m);
      return id ? [String(id), { id, name: leagueName(m) || 'بطولة غير محددة', group: leagueStage(m), countryCode: countryCode(m), countryName: countryName(m) }] : null;
    }).filter(Boolean)).values()]
      .sort((a,b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
    const countries = [...new Map(leagues.map(x => {
      const code = String(x.countryCode || x.countryName || '');
      const name = String(x.countryName || code);
      return code ? [code, { code, name }] : null;
    }).filter(Boolean)).values()].sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    fillSelect(league, `بطولات هذا اليوم (${leagues.length})`, leagues, x => x.id, x => `${x.name}${x.group && !x.name.toLowerCase().includes(x.group.toLowerCase()) ? ' · ' + x.group : ''}`, oldL);
    fillSelect(country, `دول هذا اليوم (${countries.length})`, countries, x => x.code, x => x.name, oldC);
    if (oldL && !leagues.some(x => String(x.id) === oldL)) league.value = '';
    if (oldC && !countries.some(x => String(x.code) === oldC)) country.value = '';
  }
  async function load(silent = false) {
    const seq = ++requestSeq; $('load-matches').disabled = true; error.hidden = true; if (!silent) { status.textContent = 'جارٍ تحميل المباريات...'; list.innerHTML = '<div class="panel">جارٍ تحميل المباريات...</div>'; }
    try {
      const health = await api('/api/health');
      if (!health.configured) throw Error('مفتاح PitchAPI غير مضبوط في Cloudflare باسم PITCHAPI_KEY.');
      const d = date.value || today();
      const p = await api(`/api/matches?date=${encodeURIComponent(d)}&timezone=Africa%2FCairo`);
      const all = rows(p); if (seq !== requestSeq) return; matches = all;
      loadOptionsForDay(matches);
      shown = 18; render();
      status.textContent = `PitchAPI · ${matches.length} مباراة · توقيت القاهرة`;
      const coverage = $('coverage-note'); if (coverage && Array.isArray(p.meta?.unavailableCompetitions)) coverage.hidden = false;
      status.className = 'api-status ok';
    } catch (e) {
      if (seq !== requestSeq) return; status.textContent = 'غير متصل'; status.className = 'api-status bad'; error.textContent = e.message; error.hidden = false; if (!silent) list.innerHTML = '<div class="panel live-empty">تعذر تحميل المباريات. راجع مفتاح PitchAPI في Cloudflare.</div>';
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
      const person = p.player && typeof p.player === 'object' ? p.player : p;
      const number = p.number ?? p.shirt_number ?? person.number ?? person.shirt_number ?? '—';
      const photoValue = p.image_url || p.photo_url || p.photoUrl || p.imageUrl || p.avatar_url || p.photo || p.image || p.avatar || p.picture || p.media || person.image_url || person.photo_url || person.photoUrl || person.imageUrl || person.photo || person.image || person.avatar || person.picture || person.media || ''; 
      const photoUrl = typeof photoValue === 'string' ? photoValue : (photoValue?.url || photoValue?.src || photoValue?.original || photoValue?.large || photoValue?.default || '');
      const avatar = photoUrl
        ? `<img class="bayern-player-photo" src="${esc(photoUrl)}" alt="" loading="eager" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'bayern-shirt-number',textContent:${JSON.stringify(String(number))}}))">`
        : `<span class="bayern-shirt-number">${esc(number)}</span>`;
      const playerName = p.name || p.full_name || person.name || person.full_name || 'لاعب';
      const name = esc(playerName);
      const playerId = p.id ?? person.id;
      const content = `<span class="bayern-player-avatar">${avatar}</span><span class="bayern-player-name"><b class="bayern-player-number">${esc(number)}</b> ${name}</span>`;
      return playerId ? `<button class="bayern-player lineup-player-profile" type="button" data-player-id="${esc(playerId)}" data-player-name="${name}" title="عرض بيانات ${name}">${content}</button>` : `<span class="bayern-player">${content}</span>`;
    };
    let field;
    if (allHaveCoordinates) {
      const keeperX = keeper && Number.isFinite(Number(keeper.pitch_x)) ? Number(keeper.pitch_x) : null;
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
    return `<div class="lineup-box bayern-lineup"><div class="pitch-heading"><b>${esc(teamName(teamObj))}</b><span>${esc(teamObj.formation || 'التشكيل الأساسي')} · ${teamObj.confirmed === true ? 'التشكيلة الرسمية المؤكدة' : 'تشكيلة متوقعة غير مؤكدة'}</span></div><div class="pitch-zoom-tools" aria-label="تكبير وتصغير الملعب"><button type="button" data-pitch-zoom="out" aria-label="تصغير الملعب">−</button><button type="button" data-pitch-zoom="reset">100%</button><button type="button" data-pitch-zoom="in" aria-label="تكبير الملعب">+</button></div><div class="pitch-zoom-viewport"><div class="pitch-zoom-content">${field}</div></div><div class="bench-list"><b>البدلاء</b>${bench}</div><div class="lineup-player-details" data-player-details hidden aria-live="polite"></div></div>`;
  }

  function detailFacts(item, fallback) {
    const facts = [['البطولة', leagueName(item) || leagueName(fallback)], ['الجولة', item.round || item.round_name], ['الملعب', item.venue?.name || item.stadium], ['الحكم', typeof item.referee === 'string' ? item.referee : item.referee?.name], ['التوقيت', item.date ? new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(new Date(item.date)) : null], ['التاريخ', item.date ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeZone: 'Africa/Cairo' }).format(new Date(item.date)) : null]];
    return `<div class="match-facts">${facts.filter(x => x[1] !== undefined && x[1] !== null && x[1] !== '').map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('') || '<p class="muted">تفاصيل إضافية غير متاحة لهذه المباراة.</p>'}</div>`;
  }
  function eventRows(raw, item) {
    const labels = { goal:'هدف', own_goal:'هدف عكسي', penalty:'ركلة جزاء', missed_penalty:'إهدار ركلة جزاء', yellow_card:'بطاقة صفراء', red_card:'بطاقة حمراء', yellow_red_card:'بطاقة صفراء ثانية', substitution:'تبديل', var:'تقنية الفيديو VAR', foul:'خطأ', offside:'تسلل', corner:'ركنية', shot:'تسديدة', save:'تصدي', header:'ضربة رأس' };
    return rows(raw).map(x => {
      const minute = x.minute ?? x.time?.elapsed ?? x.elapsed;
      const added = x.minute_added ?? x.time?.extra ?? x.added;
      const tid = x.team_id ?? x.team?.id;
      const rawType = String(x.event_type || x.type || 'حدث').toLowerCase().replace(/[ -]/g, '_');
      const rawExtra = x.detail || x.comments || '';
      const extraLabels = { header:'ضربة رأس', penalty:'ركلة جزاء', own_goal:'هدف عكسي', normal_goal:'هدف من اللعب', yellow_card:'إنذار', red_card:'طرد' };
      const subIn = x.sub_in_player?.name || x.player_in?.name || x.playerOn?.name || x.player_on?.name || x.in_player?.name || x.substitute?.name || '';
      const subOut = x.sub_out_player?.name || x.player_out?.name || x.playerOff?.name || x.player_off?.name || x.out_player?.name || x.player?.name || x.player_name || '';
      const isSubstitution = /substitution|substitute|تبديل/.test(rawType);
      return {
        type: labels[rawType] || x.event_type || x.type || 'حدث',
        player: isSubstitution ? '' : (x.player?.name || x.player_name || x.player?.display_name || ''),
        minute: minute == null ? '' : `${minute}${added ? `+${added}` : ''}'`,
        minuteValue: Number.parseInt(minute, 10),
        team: tid === homeOf(item).id ? teamName(homeOf(item)) : tid === awayOf(item).id ? teamName(awayOf(item)) : (x.team?.name || ''),
        extra: isSubstitution
          ? `⬇ نزل: ${subIn || 'غير محدد'}${subOut ? ` · ⬆ خرج: ${subOut}` : ''}`
          : (extraLabels[String(rawExtra).toLowerCase().replace(/[ -]/g, '_')] || rawExtra || x.assist?.name || '')
      };
    });
  }
  function eventsHtmlForHalves(events) {
    if (!events.length) return '<p class="muted events-empty">لا توجد أحداث مسجلة حتى الآن.</p>';
    const first = events.filter(x => Number.isFinite(x.minuteValue) && x.minuteValue <= 45);
    const second = events.filter(x => Number.isFinite(x.minuteValue) && x.minuteValue > 45);
    const other = events.filter(x => !Number.isFinite(x.minuteValue));
    const card = x => `<article class="match-event-card"><time>${esc(x.minute || '—')}</time><div class="match-event-copy"><b>${esc(x.type)}${x.player ? ` · ${esc(x.player)}` : ''}</b><small>${esc([x.team, x.extra].filter(Boolean).join(' · '))}</small></div></article>`;
    const section = (title, list, cls) => `<section class="match-event-half ${cls}"><h4>${title}<span>${list.length}</span></h4>${list.length ? list.map(card).join('') : '<p class="muted events-empty">لا توجد أحداث في هذا الشوط.</p>'}</section>`;
    return section('الشوط الأول', first, 'first-half') + section('الشوط الثاني', second, 'second-half') + (other.length ? section('أحداث أخرى', other, 'other-events') : '');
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
  async function details(id) {
    clearInterval(window.__migoMatchRefresh);
    const m = matches.find(x => String(idOf(x)) === String(id)); if (!m || !modal) return;
    const h = homeOf(m), a = awayOf(m);
    $('modal-title').textContent = `${teamName(h)} ضد ${teamName(a)}`;
    $('modal-league').innerHTML = `${leagueLogoMarkup(m)}${esc(leagueName(m))}`;
    $('modal-body').innerHTML = '<div class="panel">جارٍ تحميل تفاصيل المباراة...</div>';
    const modalCard = modal.querySelector('.modal-card');
    if (modalCard) modalCard.scrollTop = 0;
    modal.classList.add('open');
    try {
      const [detailRaw, lineupsRaw, eventsRaw, statsRaw, liveRaw] = await Promise.all([
        api(`/api/matches/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/lineups/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/events/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/statistics/${encodeURIComponent(id)}`).catch(() => null),
        api(`/api/matches/${encodeURIComponent(id)}/live`).catch(() => null)
      ]);
      const item = unwrap(detailRaw) || m, lineups = unwrap(lineupsRaw) || {}, liveData = unwrap(liveRaw) || null;
      const eventSource = liveData?.events?.length ? { data: liveData.events } : eventsRaw;
      const ev = eventRows(eventSource, item);
      const eventsHtml = eventsHtmlForHalves(ev);
      const homeLine = lineups.homeTeam, awayLine = lineups.awayTeam;
      const lineupsHtml = `<div class="lineup-team-switch"><button class="active" data-lineup-team="home" type="button">${esc(teamName(homeOf(item)))}</button><button data-lineup-team="away" type="button">${esc(teamName(awayOf(item)))}</button></div><div class="lineup-team-panel active" data-lineup-panel="home">${homeLine ? pitch(homeLine, 'home', id) : `<div class="lineup-box"><p class="muted">لم يتم الإعلان عن التشكيلة بعد.</p></div>`}</div><div class="lineup-team-panel" data-lineup-panel="away">${awayLine ? pitch(awayLine, 'away', id) : `<div class="lineup-box"><p class="muted">لم يتم الإعلان عن التشكيلة بعد.</p></div>`}</div>`;
      const matchScore = liveData?.score_home != null && liveData?.score_away != null ? `${liveData.score_home} - ${liveData.score_away}` : (item.state?.score?.current || score(m));
      const liveClock = liveData?.clock?.display ? ` · ${liveData.clock.display}` : '';
      const liveFreshness = liveData?.stale ? ' · بيانات آخر تحديث محفوظ' : '';
      const shownStats = liveData?.stats?.length ? { data: liveData } : statsRaw;
      $('modal-body').innerHTML = `<div class="modal-hero match-screen-hero"><div class="modal-team">${image(homeOf(item).logo || h.logo, teamName(homeOf(item)), '', h.id)}<span>${esc(teamName(homeOf(item)))}</span></div><div><div class="modal-score">${esc(matchScore)}</div><div class="muted">${esc(stateText(item))}${esc(liveClock)}${esc(liveFreshness)}<br>${esc(time(m))}</div></div><div class="modal-team">${image(awayOf(item).logo || a.logo, teamName(awayOf(item)), '', a.id)}<span>${esc(teamName(awayOf(item)))}</span></div></div><nav class="match-screen-tabs" role="tablist"><button class="match-screen-tab active" data-match-tab="details" type="button">التفاصيل</button><button class="match-screen-tab" data-match-tab="lineups" type="button">التشكيل المتوقع</button><button class="match-screen-tab" data-match-tab="events" type="button">الأحداث</button><button class="match-screen-tab" data-match-tab="stats" type="button">إحصائيات الفريقين</button></nav><section class="match-screen-panel active" data-match-panel="details"><h3>تفاصيل المباراة</h3>${detailFacts(item, m)}</section><section class="match-screen-panel" data-match-panel="lineups"><h3>التشكيلات</h3>${lineupsHtml}</section><section class="match-screen-panel" data-match-panel="events"><h3>أحداث المباراة</h3>${eventsHtml}</section><section class="match-screen-panel" data-match-panel="stats"><h3>إحصائيات الفريقين</h3>${statsHtml(shownStats)}</section>`;
      $('modal-body').querySelectorAll('[data-match-tab]').forEach(button => button.addEventListener('click', () => { const key = button.dataset.matchTab; $('modal-body').querySelectorAll('[data-match-tab]').forEach(x => x.classList.toggle('active', x === button)); $('modal-body').querySelectorAll('[data-match-panel]').forEach(x => x.classList.toggle('active', x.dataset.matchPanel === key)); }));
      $('modal-body').querySelectorAll('[data-lineup-team]').forEach(button => button.addEventListener('click', () => { const key = button.dataset.lineupTeam; $('modal-body').querySelectorAll('[data-lineup-team]').forEach(x => x.classList.toggle('active', x === button)); $('modal-body').querySelectorAll('[data-lineup-panel]').forEach(x => x.classList.toggle('active', x.dataset.lineupPanel === key)); }));
      $('modal-body').querySelectorAll('[data-pitch-zoom]').forEach(button => button.addEventListener('click', () => {
        const box = button.closest('.bayern-lineup');
        const content = box?.querySelector('.pitch-zoom-content');
        if (!content) return;
        const current = Number(content.dataset.zoom || 1);
        const next = button.dataset.pitchZoom === 'in' ? Math.min(1.35, current + .1) : button.dataset.pitchZoom === 'out' ? Math.max(.8, current - .1) : 1;
        content.dataset.zoom = String(Number(next.toFixed(2)));
        content.style.zoom = `${Math.round(next * 100)}%`;
        const reset = box.querySelector('[data-pitch-zoom="reset"]');
        if (reset) reset.textContent = `${Math.round(next * 100)}%`;
      }));
      $('modal-body').addEventListener('click', async event => {
        const playerButton = event.target.closest('.lineup-player-profile');
        if (!playerButton) return;
        const lineup = playerButton.closest('.bayern-lineup');
        const panel = lineup?.querySelector('[data-player-details]');
        if (!panel) return;
        panel.hidden = false;
        panel.innerHTML = '<p class="muted">جارٍ تحميل بيانات اللاعب...</p>';
        $('modal-body').querySelectorAll('.lineup-player-profile').forEach(x => x.classList.toggle('selected', x === playerButton));
        try {
          const raw = await api(`/api/players/${encodeURIComponent(playerButton.dataset.playerId)}`);
          const p = unwrap(raw) || {};
          const player = p.player || p.data?.player || p.data || p;
          const facts = [
            ['العمر', player.age ? `${player.age} سنة` : null],
            ['الجنسية', player.nationality || player.country],
            ['المركز', player.position || player.position_name],
            ['الطول', player.height], ['الوزن', player.weight],
            ['تاريخ الميلاد', player.birth_date || player.date_of_birth || player.birth?.date],
            ['رقم القميص', player.number || player.shirt_number]
          ];
          const photoValue = player.image_url || player.photo_url || player.photoUrl || player.imageUrl || player.avatar_url || player.photo || player.image || player.avatar || player.picture || player.media || '';
          const photoUrl = typeof photoValue === 'string' ? photoValue : (photoValue?.url || photoValue?.src || photoValue?.original || photoValue?.large || '');
          const photo = photoUrl ? `<img src="${esc(photoUrl)}" alt="" class="lineup-profile-photo" onerror="this.hidden=true">` : '';
          panel.innerHTML = `<div class="lineup-profile-head">${photo}<div><b>${esc(player.name || player.full_name || playerButton.dataset.playerName)}</b><small>البيانات الأساسية من PitchAPI</small></div><button type="button" class="lineup-profile-close" aria-label="إغلاق">✕</button></div><div class="lineup-profile-facts">${facts.filter(x => x[1] !== null && x[1] !== undefined && x[1] !== '').map(([k,v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('') || '<p class="muted">لا توجد بيانات إضافية متاحة لهذا اللاعب في المصدر.</p>'}</div>`;
          panel.querySelector('.lineup-profile-close')?.addEventListener('click', () => { panel.hidden = true; });
        } catch (err) { panel.innerHTML = `<p class="muted">تعذر تحميل بيانات اللاعب من PitchAPI: ${esc(err.message)}</p><button type="button" class="lineup-profile-close">إغلاق</button>`; panel.querySelector('button')?.addEventListener('click', () => { panel.hidden = true; }); }
      });
      const tabs = $('modal-body').querySelector('.match-screen-tabs');
      if (tabs) tabs.scrollLeft = 0;
      if (modalCard) modalCard.scrollTop = 0;
      hydrateTeamLogos($('modal-body'));
      {
        const refreshLiveMatch = async () => {
          if (!modal.classList.contains('open') || String($('modal-title').textContent) !== `${teamName(h)} ضد ${teamName(a)}`) return;
          const [liveUpdate, eventsUpdate, statsUpdate, matchUpdate] = await Promise.all([
            api(`/api/matches/${encodeURIComponent(id)}/live`).catch(() => null),
            api(`/api/events/${encodeURIComponent(id)}`).catch(() => null),
            api(`/api/statistics/${encodeURIComponent(id)}`).catch(() => null),
            api(`/api/matches/${encodeURIComponent(id)}`).catch(() => null)
          ]);
          const liveValue = unwrap(liveUpdate) || {};
          const latestMatch = unwrap(matchUpdate) || m;
          const currentCategory = category(latestMatch);
          const matchCard = list.querySelector(`.live-match[data-id=\"${CSS.escape(String(id))}\"]`);
          if (matchCard) {
            matchCard.dataset.live = currentCategory === 'live' ? '1' : '0';
            const badge = matchCard.querySelector('.live-badge');
            if (badge) { badge.classList.toggle('is-live', currentCategory === 'live'); badge.classList.toggle('is-finished', currentCategory === 'finished'); badge.textContent = currentCategory === 'live' ? '● مباشرة' : currentCategory === 'finished' ? 'انتهت' : 'لم تبدأ'; }
          }
          const scoreValue = liveScoreValue(liveUpdate) || score(latestMatch);
          const scoreNode = $('modal-body').querySelector('.modal-score');
          if (scoreNode && scoreValue) scoreNode.textContent = scoreValue;
          const eventSourceLatest = liveValue.events?.length ? { data: liveValue.events } : eventsUpdate;
          const eventPanel = $('modal-body').querySelector('[data-match-panel="events"]');
          if (eventPanel && (eventsUpdate || liveValue.events)) eventPanel.innerHTML = `<h3>أحداث المباراة</h3>${eventsHtmlForHalves(eventRows(eventSourceLatest, latestMatch))}`;
          const statsPanel = $('modal-body').querySelector('[data-match-panel="stats"]');
          if (statsPanel && (statsUpdate || liveValue.stats)) statsPanel.innerHTML = `<h3>إحصائيات الفريقين</h3>${statsHtml(liveValue.stats?.length ? { data: liveValue } : statsUpdate)}`;
          const card = list.querySelector(`.live-match[data-id="${CSS.escape(String(id))}"] [data-live-score]`);
          if (card && scoreValue) card.textContent = scoreValue;
        };
        window.__migoMatchRefresh = setInterval(refreshLiveMatch, 15000);
      }
    } catch (e) { $('modal-body').innerHTML = `<div class="panel">تعذر تحميل التفاصيل: ${esc(e.message)}</div>`; }
  }
  $('modal-close').addEventListener('click', () => { clearInterval(window.__migoMatchRefresh); modal.classList.remove('open'); });
  modal.addEventListener('click', e => { if (e.target === modal) { clearInterval(window.__migoMatchRefresh); modal.classList.remove('open'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { clearInterval(window.__migoMatchRefresh); modal.classList.remove('open'); } });
  $('prev-day').addEventListener('click', () => { const d = new Date((date.value || today()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); date.value = d.toISOString().slice(0, 10); load(); });
  $('next-day').addEventListener('click', () => { const d = new Date((date.value || today()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); date.value = d.toISOString().slice(0, 10); load(); });
  $('today-btn').addEventListener('click', () => { date.value = today(); load(); });
  $('load-matches').addEventListener('click', load); date.value = today(); date.addEventListener('change', load);
  const filterModal = $('filter-modal'), filterButton = $('open-filters');
  const hasActiveFilters = () => Boolean(team.value.trim() || league.value || country.value || sort.value !== 'kickoff-asc' || activeTab !== 'all' || (date.value && date.value !== today()));
  const syncFilterIndicator = () => filterButton.classList.toggle('has-filters', hasActiveFilters());
  const closeFilters = () => { filterModal.classList.remove('open'); filterButton.setAttribute('aria-expanded', 'false'); };
  filterButton.addEventListener('click', () => { filterModal.classList.add('open'); filterButton.setAttribute('aria-expanded', 'true'); });
  $('close-filters').addEventListener('click', closeFilters);
  $('done-filters').addEventListener('click', closeFilters);
  filterModal.addEventListener('click', e => { if (e.target === filterModal) closeFilters(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeFilters(); });
  [team, league, country, sort].forEach(el => { el.addEventListener('input', () => { shown = 18; render(); syncFilterIndicator(); }); el.addEventListener('change', () => { shown = 18; render(); syncFilterIndicator(); }); });
  syncFilterIndicator();
  document.querySelectorAll('.live-tab').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('.live-tab').forEach(x => x.classList.remove('active')); b.classList.add('active'); activeTab = b.dataset.tab; shown = 18; render(); }));
  more.addEventListener('click', () => { shown += 18; render(); });
  function setAuto(enabled) {
    auto = enabled; clearInterval(timer);
    $('toggle-auto').textContent = auto ? 'التحديث المباشر: يعمل' : 'التحديث المباشر: متوقف'; $('toggle-auto').classList.toggle('primary', auto);
    if (auto) timer = setInterval(() => { if (date.value === today() && document.visibilityState === 'visible') load(true); }, 30000);
  }
  $('toggle-auto').addEventListener('click', () => setAuto(!auto));
  setAuto(true);
  load();
})();
