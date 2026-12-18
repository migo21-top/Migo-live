(() => {
 const $=id=>document.getElementById(id), input=$('home-player-query'), button=$('home-player-search'), box=$('home-player-results');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const unwrap=x=>x?.data??x, today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const api=async u=>{const r=await fetch(u);const j=await r.json();if(!r.ok)throw Error(j.error||`HTTP ${r.status}`);return unwrap(j)};
 async function search(){const q=input.value.trim().toLocaleLowerCase('ar');if(q.length<2){box.innerHTML='<p class="muted">اكتب حرفين على الأقل للبحث.</p>';return}button.disabled=true;box.innerHTML='<p class="muted">جارٍ البحث في تشكيلات مباريات اليوم...</p>';try{
  const matches=await api(`/api/matches?date=${today()}`);const fixtures=Array.isArray(matches)?matches:[];const selected=fixtures.slice(0,32);
  const lineups=await Promise.all(selected.map(m=>api(`/api/lineups/${encodeURIComponent(m.id||m.matchId)}`).catch(()=>null)));
  const found=[];lineups.forEach((l,i)=>{if(!l)return;for(const side of ['homeTeam','awayTeam']){const t=l[side];if(!t)continue;for(const p of [...(t.initialLineup||[]).flat(),...(t.substitutes||[])])if((p.name||'').toLocaleLowerCase('ar').includes(q))found.push({p,t,m:selected[i]});}});
  const unique=[...new Map(found.filter(x=>x.p.id).map(x=>[x.p.id,x])).values()];
  box.innerHTML=unique.length?unique.map(({p,t,m})=>`<article class="home-player-result"><a class="home-player-name" href="player.html?id=${encodeURIComponent(p.id)}&matchId=${encodeURIComponent(m.id||m.matchId)}">${esc(p.name)}</a><span>${esc(t.name)} · ${p.number==null?'رقم غير متاح':`رقم ${esc(p.number)}`}</span><a class="team-mini-link" href="team.html?matchId=${encodeURIComponent(m.id||m.matchId)}&teamId=${encodeURIComponent(t.id||'')}&side=${t.id===m.homeTeam?.id?'home':'away'}">عرض تشكيلة الفريق</a></article>`).join(''):'<p class="muted">لم يتم العثور على اللاعب في تشكيلات مباريات اليوم المتاحة. جرّب البحث بالاسم كما يظهر في المصدر أو افتح المباريات.</p>';
 }catch(e){box.innerHTML=`<p class="muted">تعذر البحث: ${esc(e.message)}</p>`}finally{button.disabled=false}}
 button.addEventListener('click',search);input.addEventListener('keydown',e=>{if(e.key==='Enter')search()});
})();