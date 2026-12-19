(() => {
 const $=id=>document.getElementById(id), input=$('home-player-query'), button=$('home-player-search'), box=$('home-player-results');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const unwrap=x=>x?.data??x, rows=x=>Array.isArray(x)?x:Array.isArray(x?.data)?x.data:[], today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const api=async u=>{const r=await fetch(u);const j=await r.json();if(!r.ok)throw Error(j.error||`HTTP ${r.status}`);return unwrap(j)};
 async function search(){const q=input.value.trim();if(q.length<2){box.innerHTML='<p class="muted">اكتب حرفين على الأقل للبحث عن فريق، و4 أحرف للاعب.</p>';return}button.disabled=true;box.innerHTML='<p class="muted">جارٍ البحث عن الفرق واللاعبين...</p>';let teamHits=[],playerHits=[],errors=[];
  try{teamHits=rows(await api(`/api/teams?search=${encodeURIComponent(q)}`));}catch(e){errors.push(`الفرق: ${e.message}`)}
  if(q.length>=4){try{playerHits=rows(await api(`/api/player-search?search=${encodeURIComponent(q)}`));}catch(e){errors.push(`اللاعبون: ${e.message}`)}}
  const teamHtml=teamHits.slice(0,25).map(t=>`<article class="home-player-result"><span class="home-player-name">${esc(t.name)}</span><span>فريق · ${esc(t.league)} · ${esc(t.country||'')}</span>${t.matchId?`<a class="team-mini-link" href="team.html?matchId=${encodeURIComponent(t.matchId)}&teamId=${encodeURIComponent(t.id)}&side=${t.side}">عرض التشكيلة</a>`:'<span class="muted">لا توجد مباراة متاحة لعرض التشكيلة</span>'}</article>`).join('');
  const playerHtml=playerHits.slice(0,25).map(p=>`<article class="home-player-result"><a class="home-player-name" href="player.html?source=api-football&id=${encodeURIComponent(p.id)}&name=${encodeURIComponent(p.name||'')}">${p.photo?`<img src="${esc(p.photo)}" alt="" style="width:34px;height:34px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-left:8px">`:''}${esc(p.name)}</a><span>لاعب · ${esc(p.nationality||'الدولة غير متاحة')} · ${esc(p.age??'—')} سنة</span><a class="team-mini-link" href="player.html?source=api-football&id=${encodeURIComponent(p.id)}&name=${encodeURIComponent(p.name||'')}">عرض الملف والإحصائيات</a></article>`).join('');
  box.innerHTML=(teamHtml||playerHtml)?`${teamHtml}${playerHtml}${errors.length?`<p class="muted">${errors.map(esc).join('<br>')}</p>`:''}`:`<p class="muted">لم يتم العثور على نتائج.${errors.length?`<br>${errors.map(esc).join('<br>')}`:''}</p>`;
  button.disabled=false;
 }
 button.addEventListener('click',search);input.addEventListener('keydown',e=>{if(e.key==='Enter')search()});
})();
