(() => {
  const el = document.getElementById('profile-content');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const api = async url => { const r = await fetch(url); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw Error('استجابة غير مفهومة من الخادم'); } if (!r.ok) throw Error((typeof j.error === 'string' ? j.error : j.error?.message) || j.message || `HTTP ${r.status}`); return j; };
  const unwrap = x => x && Object.prototype.hasOwnProperty.call(x, 'data') ? x.data : x;
  const val = x => x === null || x === undefined || x === '' ? 'غير متاح' : x;
  const statNames = { rating: 'التقييم', minutes: 'دقائق اللعب', minutes_played: 'دقائق اللعب', goals: 'الأهداف', assists: 'التمريرات الحاسمة', xg: 'الأهداف المتوقعة', xa: 'التمريرات المتوقعة', shots: 'التسديدات', shots_on_target: 'تسديدات على المرمى', touches: 'لمسات', passes: 'التمريرات', accurate_passes: 'تمريرات صحيحة', tackles: 'التدخلات', interceptions: 'الاعتراضات', clearances: 'التشتيت', recoveries: 'استعادة الكرة', duels_won: 'الالتحامات الناجحة', saves: 'التصديات' };
  function flattenStats(stats) {
    const out = [], seen = new Set();
    const walk = value => {
      if (Array.isArray(value)) { value.forEach(walk); return; }
      if (!value || typeof value !== 'object') return;
      if (value.key && ('value' in value || 'total' in value || 'display_value' in value)) {
        if (value.type !== 'boolean') {
          const key = String(value.key).toLowerCase();
          const shown = value.total != null && value.total !== value.value ? `${value.value ?? '—'} / ${value.total}` : (value.value ?? value.display_value ?? '—');
          const label = statNames[key] || value.label || value.name || key.replaceAll('_', ' ');
          const id = `${label}:${shown}`;
          if (!seen.has(id)) { seen.add(id); out.push([label, shown]); }
        }
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        if (['player','id','player_id','team_id','match_id','name','image_url','shirt_number'].includes(key)) continue;
        if (child && typeof child === 'object') walk(child);
      }
    };
    walk(stats);
    return out;
  }
  function profileFacts(p, fallback = {}) {
    const country = typeof p.country === 'object' ? (p.country.name || p.country.label) : (p.country_name || p.country);
    const position = typeof p.position === 'object' ? (p.position.name || p.position.label) : (p.position || p.position_name);
    const fields = [['رقم القميص', p.shirt_number ?? fallback.number], ['الدولة', country], ['المركز', position], ['القدم المفضلة', p.preferred_foot]];
    return `<div class="profile-facts">${fields.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `<div><b>${k}</b><span>${esc(val(v))}</span></div>`).join('')}</div>`;
  }
  async function init() {
    const params = new URLSearchParams(location.search);
    const id = params.get('id'), matchId = params.get('matchId');
    const fallback = { name: params.get('name') || '', number: params.get('number') || '', team: params.get('team') || '' };
    if (!/^p_[A-Za-z0-9]{6}$/.test(id || '')) { el.innerHTML = '<div class="panel">معرّف اللاعب غير صحيح. افتح ملف اللاعب من تشكيلة مباراة متاحة.</div>'; return; }
    if (matchId && !/^m_[A-Za-z0-9]{6}$/.test(matchId)) { el.innerHTML = '<div class="panel">معرّف المباراة غير صحيح.</div>'; return; }
    el.innerHTML = '<div class="panel">جارٍ تحميل بيانات اللاعب وإحصائياته...</div>';
    let p = {}, profileError = '', matchStats = null, statsError = '';
    try { p = unwrap(await api(`/api/players/${encodeURIComponent(id)}`)) || {}; }
    catch (e) { profileError = e.message; }
    if (matchId) {
      try { matchStats = unwrap(await api(`/api/matches/${encodeURIComponent(matchId)}/players/${encodeURIComponent(id)}`)); }
      catch (e) { statsError = e.message; }
    }
    const player = p.player || p.data?.player || p.data || p;
    const name = player.name || player.full_name || player.short_name || fallback.name || 'لاعب';
    const image = player.image_url || p.image_url || '';
    const statsRoot = matchStats?.stats || matchStats?.groups || matchStats?.stat_groups || matchStats?.top_stats || matchStats;
    const stats = flattenStats(statsRoot);
    const photo = image ? `<img class="profile-photo" src="${esc(image)}" alt="${esc(name)}" onerror="this.outerHTML='<div class=&quot;player-placeholder profile-photo&quot;>⚽</div>'">` : '<div class="player-placeholder profile-photo">⚽</div>';
    const profileNote = profileError ? `<p class="muted">بعض بيانات الملف الأساسية لم تصل من المصدر: ${esc(profileError)}. نعرض الاسم ورقم القميص من التشكيلة إن توفرا.</p>` : '';
    const matchSection = !matchId ? '<p class="muted">لا توجد مباراة مرتبطة بهذا الملف لعرض إحصائيات الأداء.</p>' : stats.length ? `<div class="profile-grid">${stats.map(([k, v]) => `<div class="metric"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>` : `<p class="muted">${statsError ? `تعذر جلب إحصائيات المباراة: ${esc(statsError)}` : 'لم ينشر المصدر إحصائيات فردية لهذا اللاعب في هذه المباراة.'}</p>`;
    el.innerHTML = `<section class="panel player-profile"><div class="profile-head">${photo}<div><div class="eyebrow">PLAYER PROFILE</div><h1>${esc(name)}</h1><p class="muted">${fallback.team ? `الفريق: ${esc(fallback.team)} · ` : ''}ملف اللاعب من PitchAPI</p></div></div>${profileNote}<h2>البيانات المتاحة</h2>${profileFacts(player, fallback)}<h2>أداء اللاعب في المباراة</h2>${matchSection}<p class="muted stats-note">PitchAPI يوفر الملف بالمعرّف وإحصائيات كل مباراة على حدة؛ لا يوفر بحثًا عامًا بالاسم أو إجماليًا مهنيًا لكل المواسم أو سجل الانتقالات والبطولات.</p><div style="margin-top:20px"><a class="btn primary" href="live.html">العودة إلى المباريات</a></div></section>`;
  }
  init();
})();
