(() => {
  const el = document.getElementById('profile-content');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const api = async url => { const r = await fetch(url); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw Error('استجابة غير مفهومة من الخادم'); } if (!r.ok) throw Error((typeof j.error === 'string' ? j.error : j.error?.message) || j.message || `HTTP ${r.status}`); return j; };
  const unwrap = x => x && Object.prototype.hasOwnProperty.call(x, 'data') ? x.data : x;
  const val = x => x === null || x === undefined || x === '' ? 'غير متاح' : x;
  function flattenStats(stats) {
    const out = [];
    const walk = (obj, prefix = '') => {
      if (!obj || typeof obj !== 'object') return;
      for (const [key, value] of Object.entries(obj)) {
        const label = prefix ? `${prefix} · ${key}` : key;
        if (value && typeof value === 'object' && !Array.isArray(value)) walk(value, label);
        else if (value !== null && value !== undefined && typeof value !== 'object') out.push([label, value]);
      }
    };
    walk(stats);
    return out;
  }
  function profileFacts(p) {
    const fields = [['الاسم المختصر', p.short_name], ['رقم القميص', p.shirt_number], ['رمز الدولة', p.country_code], ['رمز المركز', p.position_id]];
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
      const player = p.player || p;
      const name = player.name || player.short_name || 'لاعب';
      const image = player.image_url || p.image_url || '';
      const stats = flattenStats(matchStats?.stats || {});
      const photo = image ? `<img class="profile-photo" src="${esc(image)}" alt="${esc(name)}" onerror="this.outerHTML='<div class=&quot;player-placeholder profile-photo&quot;>⚽</div>'">` : '<div class="player-placeholder profile-photo">⚽</div>';
      const matchSection = !matchId ? '<p class="muted">يعرض PitchAPI الملف الأساسي للاعب عند توفر معرّفه من مباراة أو تشكيل. لا توجد واجهة بحث عامة بالاسم أو إحصائيات مسيرة موسمية لهذا المصدر.</p>' : matchStats?.unavailable ? `<p class="muted">إحصائيات هذه المباراة غير متاحة: ${esc(matchStats.unavailable)}</p>` : stats.length ? `<div class="profile-grid">${stats.map(([k, v]) => `<div class="metric"><b>${esc(v)}</b><span>${esc(k.replaceAll('_', ' '))}</span></div>`).join('')}</div>` : '<p class="muted">لا توجد إحصائيات فردية منشورة لهذا اللاعب في هذه المباراة.</p>';
      el.innerHTML = `<section class="panel player-profile"><div class="profile-head">${photo}<div><div class="eyebrow">PLAYER PROFILE</div><h1>${esc(name)}</h1><p class="muted">ملف اللاعب من PitchAPI</p></div></div><h2>البيانات المتاحة</h2>${profileFacts(p)}<h2>أداء اللاعب في المباراة</h2>${matchSection}<p class="muted stats-note">هذا الملف يعرض البيانات التي يوفرها المصدر فقط. لا يعرض سجل انتقالات أو بطولات أو إحصائيات مسيرة موسمية لأنها غير متاحة في PitchAPI.</p><div style="margin-top:20px"><a class="btn primary" href="live.html">العودة إلى المباريات</a></div></section>`;
    } catch (e) {
      el.innerHTML = `<div class="panel">تعذر تحميل ملف اللاعب: ${esc(e.message)}<p><a class="btn" href="live.html">العودة للمباريات</a></p></div>`;
    }
  }
  init();
})();
