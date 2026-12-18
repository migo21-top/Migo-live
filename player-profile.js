(() => {
  const el = document.getElementById('profile-content');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api = async url => { const r=await fetch(url); const t=await r.text(); let j; try{j=JSON.parse(t)}catch{throw Error('استجابة غير مفهومة من الخادم')} if(!r.ok) throw Error((typeof j.error==='string'?j.error:j.error?.message)||j.message||`HTTP ${r.status}`); return j; };
  const unwrap = x => x && Object.prototype.hasOwnProperty.call(x,'data') ? x.data : x;
  const val = x => x === null || x === undefined || x === '' ? 'غير متاح' : x;
  const num = x => (typeof x==='number'&&Number.isFinite(x))||(typeof x==='string'&&x.trim()!==''&&Number.isFinite(Number(x)))?Number(x):null;
  const list = x => Array.isArray(x)?x:Array.isArray(x?.data)?x.data:[];
  function age(date){if(!date)return null;const d=new Date(date);if(!Number.isFinite(d.getTime()))return null;const n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a>=0?a:null;}
  function rowsOfStats(raw){const root=unwrap(raw)||{};return Array.isArray(root)?root:Array.isArray(root.perCompetition)?root.perCompetition:Array.isArray(root.perClub)?root.perClub:Array.isArray(root.statistics)?root.statistics:[];}
  function totals(rows){const keys={appearances:['appearances','gamesPlayed','matches'],goals:['goals'],assists:['assists'],minutes:['minutes','minutesPlayed'],shots_on:['shots_on','shotsOnTarget'],passes_key:['passes_key','keyPasses'],yellow_cards:['yellow_cards','yellowCards'],red_cards:['red_cards','redCards']};const out={};for(const [target,aliases] of Object.entries(keys)){let total=0,found=false;for(const r of rows){const v=aliases.map(k=>r[k]).find(x=>x!==null&&x!==undefined&&x!=='');const n=num(v);if(n!==null){total+=n;found=true;}}out[target]=found?total:null;}return out;}
  function metric(label,value){return `<div class="metric"><b>${esc(value===null||value===undefined?'غير متاح':typeof value==='number'?value.toLocaleString('en-US'):value)}</b><span>${label}</span></div>`;}
  function facts(profile){const fields=[['تاريخ الميلاد',profile.birthDate||profile.date_of_birth||profile.birth_date],['العمر',age(profile.birthDate||profile.date_of_birth||profile.birth_date)],['مكان الميلاد',profile.birthPlace||profile.birth_place||profile.place_of_birth],['الجنسية',profile.nationality||profile.citizenship],['الطول',profile.height||profile.height_cm&&`${profile.height_cm} cm`],['الوزن',profile.weight||profile.weight_kg&&`${profile.weight_kg} kg`],['القدم المفضلة',profile.foot||profile.preferred_foot],['المركز',typeof profile.position==='object'?(profile.position.main||profile.position.name):profile.position],['رقم القميص',profile.jersey_number??profile.shirt_number],['النادي الحالي',profile.club?.name||profile.team?.name||profile.current_team?.name||profile.team_name]];return `<div class="profile-facts">${fields.map(([k,v])=>`<div><b>${k}</b><span>${esc(val(v))}</span></div>`).join('')}</div>`;}
  function statTable(rows){if(!rows.length)return '<p class="muted">لا توجد سجلات إحصائية مرتبطة بهذا اللاعب في قاعدة المصدر حاليًا.</p>';return `<div class="table-wrap"><table class="compare-table"><thead><tr><th>البطولة</th><th>الموسم</th><th>النادي</th><th>المشاركات</th><th>الأهداف</th><th>الصناعة</th><th>الدقائق</th><th>تسديدات على المرمى</th><th>تمريرات مفتاحية</th><th>صفراء</th><th>حمراء</th><th>التقييم</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(val(r.league))}</td><td>${esc(val(r.season))}</td><td>${esc(val(r.club||r.team))}</td><td>${esc(val(r.appearances??r.gamesPlayed))}</td><td>${esc(val(r.goals))}</td><td>${esc(val(r.assists))}</td><td>${esc(val(r.minutes??r.minutesPlayed))}</td><td>${esc(val(r.shots_on??r.shotsOnTarget))}</td><td>${esc(val(r.passes_key??r.keyPasses))}</td><td>${esc(val(r.yellow_cards??r.yellowCards))}</td><td>${esc(val(r.red_cards??r.redCards))}</td><td>${esc(val(r.rating))}</td></tr>`).join('')}</tbody></table></div>`;}
  function transfersHtml(raw){
  const MSG='سجل الانتقالات المتاح من مصدر البيانات غير مكتمل.';
  const rows=[...list(raw)].sort((a,b)=>String(b?.date||b?.transfer_date||'').localeCompare(String(a?.date||a?.transfer_date||'')));
  const meta=raw?.meta||{};
  const warn=meta.warning||(rows.length===0?MSG:null);
  const info=`<p class="muted">المصدر: ${esc((meta.sources||['BigBallsData']).join(' + '))} · آخر تحديث: ${esc(val(meta.last_updated))}</p>`;
  const notice=warn?`<div class="notice">${esc(warn)}</div>`:'';
  if(!rows.length)return `${info}${notice}`;
  return `${info}${notice}<div class="timeline">${rows.map(x=>`<div class="career"><b>${esc(val(x.from_club?.name||x.from_club))} → ${esc(val(x.to_club?.name||x.to_club))}</b><small>التاريخ: ${esc(val(x.date||x.transfer_date))} · النوع: ${esc(val(x.type))} · الرسوم: ${esc(val(x.fee))} · المصدر: ${esc(val(x.source||'BigBallsData'))}</small></div>`).join('')}</div>`;
}
  function trophiesHtml(raw){const root=unwrap(raw)||{};const rows=Array.isArray(root)?root:list(root);if(!rows.length)return '<p class="muted">سجل البطولات غير متاح لهذا اللاعب في المصدر.</p>';return `<div class="table-wrap"><table class="compare-table"><thead><tr><th>الموسم</th><th>البطولة</th><th>الدولة</th><th>المركز</th><th>النتيجة</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(val(x.season))}</td><td>${esc(val(x.competition))}</td><td>${esc(val(x.country))}</td><td>${esc(val(x.place))}</td><td>${x.won===true?'فاز':x.won===false?'لم يفز':'غير متاح'}</td></tr>`).join('')}</tbody></table></div>`;}
  async function init(){
    const id=new URLSearchParams(location.search).get('id');
    if(!/^[0-9a-f-]{36}$/i.test(id||'')){el.innerHTML='<div class="panel">معرّف اللاعب غير صحيح.</div>';return;}
    el.innerHTML='<div class="panel">جارٍ تحميل كل بيانات اللاعب المتاحة...</div>';
    try{
      const [detailRaw,statsRaw,transfersRaw,trophiesRaw]=await Promise.all([api(`/api/players/${id}`),api(`/api/players/${id}/statistics`).catch(()=>null),api(`/api/players/${id}/transfers`).catch(()=>null),api(`/api/players/${id}/trophies`).catch(()=>null)]);
      const detail=unwrap(detailRaw)||{},p=detail.profile||detail,rows=rowsOfStats(statsRaw),t=totals(rows);
      const name=detail.fullName||detail.name||p.full_name||p.display_name||'لاعب';
      const logo=detail.logo||p.headshot_url||p.photo_url||'';
      const metrics=[['المشاركات',t.appearances],['الأهداف',t.goals],['التمريرات الحاسمة',t.assists],['دقائق اللعب',t.minutes],['التسديدات على المرمى',t.shots_on],['التمريرات المفتاحية',t.passes_key],['البطاقات الصفراء',t.yellow_cards],['البطاقات الحمراء',t.red_cards]];
      const imageHtml=logo?`<img class="profile-photo" src="${esc(logo)}" alt="${esc(name)}" onerror="this.outerHTML='<div class=&quot;player-placeholder profile-photo&quot;>⚽</div>'">`:'<div class="player-placeholder profile-photo">⚽</div>';
      const headshotNote=detailRaw?.meta?.headshot_note||'قد لا يعرض المصدر صور اللاعبين على الباقة المجانية؛ الصور متاحة ضمن باقة Solo أو أعلى.';
      el.innerHTML=`<section class="panel player-profile"><div class="profile-head">${imageHtml}<div><div class="eyebrow">PLAYER PROFILE</div><h1>${esc(name)}</h1><p class="muted">${esc(val(p.nationality||p.citizenship))} · ${esc(val(typeof p.position==='object'?(p.position.main||p.position.name):p.position))}</p><p class="muted">النادي الحالي: ${esc(val(p.club?.name||p.team?.name||p.current_team?.name||p.team_name))}</p><p class="muted">${esc(headshotNote)}</p></div></div>
      <h2>البيانات الشخصية</h2>${facts(p)}
      <h2>إحصائيات اللاعب</h2><p class="muted stats-note">الأرقام التالية مجمعة من سجلات المواسم التي يتيحها المصدر فقط. الحقول غير المتوفرة لا تُحسب كصفر.</p><div class="profile-grid">${metrics.map(([k,v])=>metric(k,v)).join('')}</div>
      <h2>الإحصائيات حسب البطولة والموسم</h2>${statTable(rows)}
      <h2>سجل الانتقالات</h2>${transfersHtml(transfersRaw)}
      <h2>البطولات والإنجازات</h2>${trophiesHtml(trophiesRaw)}
      </section>`;
    }catch(e){el.innerHTML=`<div class="panel">تعذر تحميل ملف اللاعب: ${esc(e.message)}<p><a class="btn" href="players.html">العودة للبحث</a></p></div>`;}
  }
  init();
})();
