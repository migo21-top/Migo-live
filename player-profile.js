(() => {
  const el = document.getElementById('profile-content');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api = async url => { const r=await fetch(url); const t=await r.text(); let j; try{j=JSON.parse(t)}catch{throw Error('استجابة غير مفهومة من الخادم')} if(!r.ok) throw Error((typeof j.error==='string'?j.error:j.error?.message)||j.message||`HTTP ${r.status}`); return j; };
  const unwrap = x => x && Object.prototype.hasOwnProperty.call(x,'data') ? x.data : x;
  const arr = x => Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : [];
  const val = x => x === null || x === undefined || x === '' ? 'غير متاح' : x;
  const number = x => (typeof x === 'number' && Number.isFinite(x)) || (typeof x === 'string' && x.trim() !== '' && Number.isFinite(Number(x))) ? Number(x) : null;
  function age(date){ if(!date)return null; const d=new Date(date); if(!Number.isFinite(d.getTime()))return null; const n=new Date(); let a=n.getFullYear()-d.getFullYear(); if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--; return a>=0?a:null; }
  function sumStats(raw){
    const root=unwrap(raw)||{};
    // BigBallsData club-form rows represent the available player-season records.
    // Sum only the returned rows; do not invent missing seasons or career totals.
    let source=Array.isArray(root)?root:(Array.isArray(root.perCompetition)?root.perCompetition:Array.isArray(root.perClub)?root.perClub:[]);
    if(!source.length && Array.isArray(root.statistics)) source=root.statistics;
    const seen=new Set(), totals={};
    for(const row of source){
      const key=[row.club||row.team,row.league,row.season,row.type].map(x=>String(x??'')).join('|');
      if(seen.has(key)) continue; seen.add(key);
      for(const k of ['goals','assists','gamesPlayed','minutesPlayed','yellowCards','redCards','ownGoals','penaltiesScored']){
        const rawValue=k==='gamesPlayed'?(row.gamesPlayed??row.appearances??row.matches):k==='minutesPlayed'?(row.minutesPlayed??row.minutes):k==='yellowCards'?(row.yellowCards??row.yellow_cards):k==='redCards'?(row.redCards??row.red_cards):row[k];
        const n=number(rawValue); if(n!==null) totals[k]=(totals[k]||0)+n;
      }
    }
    return {root,source,totals};
  }
  function metric(label,value){ return `<div class="metric"><b>${esc(value===undefined||value===null?'غير متاح':value.toLocaleString('en-US'))}</b><span>${label}</span></div>`; }
  async function init(){
    const id=new URLSearchParams(location.search).get('id');
    if(!/^[0-9a-f-]{36}$/i.test(id||'')){el.innerHTML='<div class="panel">معرّف اللاعب غير صحيح.</div>';return;}
    try{
      const [detailRaw,statsRaw]=await Promise.all([api(`/api/players/${id}`),api(`/api/players/${id}/statistics`).catch(()=>null)]);
      const detail=unwrap(detailRaw); const p=Array.isArray(detail)?detail[0]:(detail||{});
      const profile=p.profile||p; const stats=sumStats(statsRaw); const t=stats.totals;
      const logo=p.logo||profile.logo||p.photo||profile.photo||'';
      const name=p.fullName||p.name||profile.fullName||profile.name||'لاعب';
      const pos=profile.position; const current=profile.club?.current||profile.currentClub?.name||profile.club?.name;
      const transfers=Array.isArray(p.transfers)?p.transfers:Array.isArray(profile.transfers)?profile.transfers:[];
      const market=Array.isArray(p.marketValue)&&p.marketValue.length?p.marketValue[p.marketValue.length-1]:null;
      const born=profile.birthDate||profile.dateOfBirth;
      const career=stats.source;
      const metrics=[['المباريات',t.gamesPlayed],['الأهداف',t.goals],['التمريرات الحاسمة',t.assists],['دقائق اللعب',t.minutesPlayed],['البطاقات الصفراء',t.yellowCards],['البطاقات الحمراء',t.redCards],['العمر',age(born)],['القيمة السوقية',market?`${market.currency||''}${Number(market.value).toLocaleString('en-US')}`:null]];
      el.innerHTML=`<section class="panel player-profile">
        <div class="profile-head">${logo?`<img class="profile-photo" src="${esc(logo)}" alt="${esc(name)}" onerror="this.outerHTML='<div class=&quot;player-placeholder profile-photo&quot;>⚽</div>'">`:'<div class="player-placeholder profile-photo">⚽</div>'}<div><div class="eyebrow">PLAYER PROFILE</div><h1>${esc(name)}</h1><p class="muted">${esc(val(profile.citizenship||profile.nationality))} · ${esc(val(pos?.main||pos))}</p><p class="muted">النادي الحالي: ${esc(val(current))}</p></div></div>
        <div class="profile-facts"><div><b>تاريخ الميلاد</b><span>${esc(val(born))}</span></div><div><b>مكان الميلاد</b><span>${esc(val(profile.birthPlace))}</span></div><div><b>الطول</b><span>${esc(val(profile.height))}</span></div><div><b>القدم المفضلة</b><span>${esc(val(profile.foot))}</span></div><div><b>المركز</b><span>${esc(val(pos?.main||pos))}</span></div><div><b>مراكز أخرى</b><span>${esc(val(pos?.secondary))}</span></div></div>
        <h2>الإحصائيات المتاحة من BigBallsData</h2><p class="muted stats-note">الإجماليات محسوبة من البطولات والمواسم التي أعادها المصدر فقط، وليست بالضرورة إجمالي المسيرة الرسمية الكاملة.</p><div class="profile-grid">${metrics.map(([k,v])=>metric(k,v)).join('')}</div>
        <h2>المسيرة والانتقالات</h2>${transfers.length?`<div class="timeline">${transfers.map(x=>`<div class="career"><b>${esc(x.from?.name||x.from||'غير محدد')} → ${esc(x.to?.name||x.to||'غير محدد')}</b><small>${esc(x.season||'')} · ${esc(x.type||'')} · ${esc(x.transferDate||'')} · ${esc(x.fee||'')}</small></div>`).join('')}</div>`:'<p class="muted">سجل الانتقالات غير متاح.</p>'}
        <h2>الإحصائيات حسب البطولة والموسم</h2>${career.length?`<div class="table-wrap"><table class="compare-table"><thead><tr><th>البطولة</th><th>الموسم</th><th>النادي</th><th>مباريات</th><th>أهداف</th><th>صناعة</th></tr></thead><tbody>${career.map(x=>`<tr><td>${esc(x.league||'غير متاح')}</td><td>${esc(x.season||'—')}</td><td>${esc(x.club||'—')}</td><td>${esc(val(x.gamesPlayed))}</td><td>${esc(val(x.goals))}</td><td>${esc(val(x.assists))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">إحصائيات المواسم غير متاحة لهذا اللاعب.</p>'}
      </section>`;
    }catch(e){el.innerHTML=`<div class="panel">تعذر تحميل ملف اللاعب: ${esc(e.message)}<p><a class="btn" href="players.html">العودة للبحث</a></p></div>`;}
  }
  init();
})();
