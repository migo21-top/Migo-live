(() => {
 const $=id=>document.getElementById(id), input=$('home-player-query'), button=$('home-player-search'), box=$('home-player-results');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const unwrap=x=>x?.data??x, rows=x=>Array.isArray(x)?x:Array.isArray(x?.data)?x.data:[], today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const api=async u=>{const r=await fetch(u);const j=await r.json();if(!r.ok)throw Error(j.error||`HTTP ${r.status}`);return unwrap(j)};
 const teamName=t=>typeof t==='string'?t:(t?.name||t?.shortName||'فريق');
 async function search(){const q=input.value.trim().toLocaleLowerCase('ar');if(q.length<2){box.innerHTML='<p class="muted">اكتب حرفين على الأقل للبحث.</p>';return}button.disabled=true;box.innerHTML='<p class="muted">جارٍ البحث عن الفرق واللاعبين...</p>';try{
  const matchPayload=await api(`/api/matches?date=${today()}`);const fixtures=rows(matchPayload).slice(0,60);const teamHits=[];
  fixtures.forEach(m=>{for(const side of ['home','away']){const t=side==='home'?(m.homeTeam||m.home_team):(m.awayTeam||m.away_team);if(!t)continue;const name=teamName(t);if(name.toLocaleLowerCase('ar').includes(q))teamHits.push({t,m,side,name});}});
  const lineups=await Promise.all(fixtures.map(m=>api(`/api/lineups/${encodeURIComponent(m.id||m.matchId)}`).catch(()=>null)));
  const playerHits=[];lineups.forEach((l,i)=>{if(!l)return;for(const side of ['homeTeam','awayTeam']){const t=l[side];if(!t)continue;for(const p of [...(t.initialLineup||[]).flat(),...(t.substitutes||[])])if((p.name||'').toLocaleLowerCase('ar').includes(q))playerHits.push({p,t,m:fixtures[i],side:side==='homeTeam'?'home':'away'});}});
  const uniqueTeams=[...new Map(teamHits.map(x=>[`${x.t.id||x.name}:${x.m.id||x.m.matchId}`,x])).values()];
  const uniquePlayers=[...new Map(playerHits.filter(x=>x.p.id||x.p.name).map(x=>[`${x.p.id||x.p.name}:${x.m.id||x.m.matchId}`,x])).values()];
  const teamHtml=uniqueTeams.map(({t,m,side,name})=>`<article class="home-player-result"><span class="home-player-name">${esc(name)}</span><span>فريق · ${esc(m.league?.name||m.competition?.name||'مباراة')}</span><a class="team-mini-link" href="team.html?matchId=${encodeURIComponent(m.id||m.matchId)}&teamId=${encodeURIComponent(t.id||'')}&side=${side}">عرض التشكيلة</a></article>`).join('');
  const playerHtml=uniquePlayers.map(({p,t,m,side})=>`<article class="home-player-result"><a class="home-player-name" href="player.html?id=${encodeURIComponent(p.id||'')}&matchId=${encodeURIComponent(m.id||m.matchId)}">${esc(p.name)}</a><span>لاعب · ${esc(teamName(t))} · ${p.number==null?'رقم غير متاح':`رقم ${esc(p.number)}`}</span><a class="team-mini-link" href="team.html?matchId=${encodeURIComponent(m.id||m.matchId)}&teamId=${encodeURIComponent(t.id||'')}&side=${side}">عرض تشكيلة الفريق</a></article>`).join('');
  box.innerHTML=(teamHtml||playerHtml)?`${teamHtml}${playerHtml}`:'<p class="muted">لم يتم العثور على فريق أو لاعب مطابق في مباريات اليوم وتشكيلاتها المتاحة. جرّب كتابة الاسم كما يظهر في المصدر.</p>';
 }catch(e){box.innerHTML=`<p class="muted">تعذر البحث: ${esc(e.message)}</p>`}finally{button.disabled=false}}
 button.addEventListener('click',search);input.addEventListener('keydown',e=>{if(e.key==='Enter')search()});
})();