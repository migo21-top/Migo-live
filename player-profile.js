(() => {
  const el = document.getElementById('profile-content');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const api = async url => { const r = await fetch(url); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw Error('استجابة غير مفهومة من الخادم'); } if (!r.ok) throw Error((typeof j.error === 'string' ? j.error : j.error?.message) || j.message || `HTTP ${r.status}`); return j; };
  const unwrap = x => x && Object.prototype.hasOwnProperty.call(x, 'data') ? x.data : x;
  const val = x => x === null || x === undefined || x === '' ? 'غير متاح' : x;
  const statNames = { rating: 'التقييم', minutes: 'دقائق اللعب', minutes_played: 'دقائق اللعب', goals: 'الأهداف', assists: 'التمريرات الحاسمة', xg: 'الأهداف المتوقعة', xa: 'التمريرات المتوقعة', shots: 'التسديدات', shots_on_target: 'تسديدات على المرمى', touches: 'لمسات', passes: 'التمريرات', accurate_passes: 'تمريرات صحيحة', tackles: 'التدخلات', interceptions: 'الاعتراضات', clearances: 'التشتيت', recoveries: 'استعادة الكرة', duels_won: 'الالتحامات الناجحة', saves: 'التصديات' };
  function flattenStats(stats) {
    const out = [];
    const walk = value => {
      if (Array.isArray(value)) { value.forEach(walk); return; }
      if (!value || typeof value !== 'object') return;
      if (value.key && ('value' in value || 'total' in value)) {
        if (value.type !== 'boolean') {
          const key = String(value.key).toLowerCase();
          const shown = value.total != null && value.total !== value.value ? `${value.value ?? '—'} / ${value.total}` : (value.value ?? value.display_value ?? '—');
          out.push([statNames[key] || value.label || value.name || String(value.key).replaceAll('_', ' '), shown]);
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
  function profileFacts(p) {
    const country = typeof p.country === 'object' ? (p.country.name || p.country.label) : (p.country_name || p.country);
    const position = typeof p.position === 'object' ? (p.position.name || p.position.label) : (p.position || p.position_name);
    const fields = [['رقم القميص', p.shirt_number], ['الدولة', country], ['المركز', position], ['القدم المفضلة', p.preferred_foot]];
    return `<div class="profile-facts">${fields.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `<div><b>${k}</b><span>${esc(val(v))}</span></div>`).join('')}</div>`;
  }
  async function init() {
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const matchId = params.get('matchId');
    if (!/^p_[A-Za-z0-9]{6}$/.test(id || '')) { el.innerHTML = '<div class="panel">معرّف اللاعب غير صحيح. افتح ملف اللاعب من تشكيل أو إحصائيات إحدى المباريات.</div>'; return; }
    if (matchId && !/^m_[A-Za-z0-9]{6}$/.test(matchId)) { el.innerHTML = '<div class="panel">معرّف المباراة غير صحيح.</div>'; return; }
    el.innerHTML = '<div class="panel">جارٍ تحميل ملف اللاعب...</div>';
    try {
      const profileRaw = await api(`/api/players/${encodeURIComponent(id)}`);
      const p = unwrap(profileRaw) || {};
      let matchStats = null;
      if (matchId) {
        try { matchStats = unwrap(await api(`/api/matches/${encodeURIComponent(matchId)}/players/${encodeURIComponent(id)}`)); }
        catch (e) { matchStats = { unavailable: e.message }; }
      }
      const player = p.player || p.data?.player || p;
      const name = player.name || player.full_name || player.short_name || 'لاعب';
      const image = player.image_url || p.image_url || '';
      const stats = flattenStats(matchStats?.stats || matchStats?.groups || matchStats?.stat_groups || matchStats?.top_stats || {});
      const photo = image ? `<img class="profile-photo" src="${esc(image)}" alt="${esc(name)}" onerror="this.outerHTML='<div class=&quot;player-placeholder profile-photo&quot;>⚽</div>'">` : '<div class="player-placeholder profile-photo">⚽</div>';
      const matchSection = !matchId ? '<p class="muted">تم فتح الملف من معرّف اللاعب. يمكن عرض إحصائيات اللاعب داخل مباراة عند فتحه من تفاصيل المباراة.</p>' : matchStats?.unavailable ? `<p class="muted">إحصائيات هذه المباراة غير متاحة: ${esc(matchStats.unavailable)}</p>` : stats.length ? `<div class="profile-grid">${stats.map(([k, v]) => `<div class="metric"><b>${esc(v)}</b><span>${esc(k.replaceAll('_', ' '))}</span></div>`).join('')}</div>` : '<p class="muted">لا توجد إحصائيات فردية منشورة لهذا اللاعب في هذه المباراة.</p>';
      el.innerHTML = `<section class="panel player-profile"><div class="profile-head">${photo}<div><div class="eyebrow">PLAYER PROFILE</div><h1>${esc(name)}</h1><p class="muted">ملف اللاعب من PitchAPI</p></div></div><h2>البيانات المتاحة</h2>${profileFacts(player)}<h2>أداء اللاعب في المباراة</h2>${matchSection}<p class="muted stats-note">هذا الملف يعرض البيانات التي يوفرها المصدر فقط. لا يعرض سجل انتقالات أو بطولات أو إحصائيات مسيرة موسمية لأنها غير متاحة في PitchAPI.</p><div style="margin-top:20px"><a class="btn primary" href="live.html">العودة إلى المباريات</a></div></section>`;
    } catch (e) {
      el.innerHTML = `<div class="panel">تعذر تحميل ملف اللاعب: ${esc(e.message)}<p><a class="btn" href="live.html">العودة للمباريات</a></p></div>`;
    }
  }
  init();
})();
