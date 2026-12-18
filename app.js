
const players=[
{id:'salah',name:'Mohamed Salah',ar:'محمد صلاح',club:'Liverpool',clubAr:'ليفربول',country:'Egypt 🇪🇬',pos:'Forward',posAr:'مهاجم',age:34,goals:250,apps:420,assists:115,emoji:'🇪🇬',career:[['Al Mokawloon','2010–2012'],['FC Basel','2012–2014'],['Chelsea','2014–2016'],['Roma','2016–2017'],['Liverpool','2017–Present']]},
{id:'messi',name:'Lionel Messi',ar:'ليونيل ميسي',club:'Inter Miami',clubAr:'إنتر ميامي',country:'Argentina 🇦🇷',pos:'Forward',posAr:'مهاجم',age:39,goals:850,apps:1080,assists:380,emoji:'🇦🇷',career:[['Barcelona Academy','2000–2003'],['Barcelona','2004–2021'],['Paris Saint-Germain','2021–2023'],['Inter Miami','2023–Present']]},
{id:'ronaldo',name:'Cristiano Ronaldo',ar:'كريستيانو رونالدو',club:'Al Nassr',clubAr:'النصر',country:'Portugal 🇵🇹',pos:'Forward',posAr:'مهاجم',age:41,goals:950,apps:1280,assists:250,emoji:'🇵🇹',career:[['Sporting CP','2002–2003'],['Manchester United','2003–2009'],['Real Madrid','2009–2018'],['Juventus','2018–2021'],['Al Nassr','2023–Present']]},
{id:'mbappe',name:'Kylian Mbappé',ar:'كيليان مبابي',club:'Real Madrid',clubAr:'ريال مدريد',country:'France 🇫🇷',pos:'Forward',posAr:'مهاجم',age:27,goals:350,apps:450,assists:130,emoji:'🇫🇷',career:[['Monaco','2015–2017'],['Paris Saint-Germain','2017–2024'],['Real Madrid','2024–Present']]},
{id:'haaland',name:'Erling Haaland',ar:'إيرلينغ هالاند',club:'Manchester City',clubAr:'مانشستر سيتي',country:'Norway 🇳🇴',pos:'Striker',posAr:'رأس حربة',age:26,goals:250,apps:310,assists:55,emoji:'🇳🇴',career:[['Bryne','2016–2017'],['Molde','2017–2019'],['Salzburg','2019'],['Borussia Dortmund','2020–2022'],['Manchester City','2022–Present']]},
{id:'debruyne',name:'Kevin De Bruyne',ar:'كيفن دي بروين',club:'Napoli',clubAr:'نابولي',country:'Belgium 🇧🇪',pos:'Midfielder',posAr:'وسط',age:35,goals:110,apps:600,assists:250,emoji:'🇧🇪',career:[['Genk','2008–2012'],['Chelsea','2012–2014'],['Wolfsburg','2014–2015'],['Manchester City','2015–2025'],['Napoli','2025–Present']]}
];
const dict={
ar:{home:'الرئيسية',players:'اللاعبون',ai:'المساعد الذكي',eyebrow:'منصة كرة القدم الشاملة',headline:'كل لاعب. كل موسم.<br><span style="color:var(--green)">كل الحكاية.</span>',sub:'اكتشف مسيرة لاعبي كرة القدم وإحصائياتهم، أو اسأل مساعدك الذكي عن أي لاعب.',search:'ابحث باسم اللاعب...',searchBtn:'ابحث عن لاعب',featured:'لاعبون مميزون',demo:'بيانات تجريبية',playersTitle:'استكشف اللاعبين',playersSub:'ابحث عن لاعب بالاسم أو النادي أو الجنسية.',empty:'لا توجد نتائج. جرّب اسماً آخر.',aiTitle:'PLAYR AI ✦',aiSub:'مساعد متخصص في كرة القدم. اسأله عن لاعب أو إحصائية أو اطلب مقارنة.',question:'مثلاً: احكيلي عن محمد صلاح أو قارن بين ميسي ورونالدو...',send:'إرسال السؤال',goals:'هدف',apps:'مباراة',assists:'تمريرة حاسمة',age:'العمر',career:'المسيرة الكروية',club:'النادي الحالي',pos:'المركز',back:'العودة للاعبين',foot:'PLAYR نسخة محلية تجريبية — الأرقام والسير المعروضة أمثلة وليست بيانات مباشرة أو موثقة.',notice:'تنبيه: هذه نسخة واجهة وتجربة محلية. البيانات محدودة وتجريبية، والمساعد الذكي يعمل بإجابات تجريبية وليس نموذج ذكاء اصطناعي متصلاً بالإنترنت.'},
en:{home:'Home',players:'Players',ai:'AI Assistant',eyebrow:'THE FOOTBALL KNOWLEDGE PLATFORM',headline:'Every player. Every season.<br><span style="color:var(--green)">Every story.</span>',sub:'Explore football careers and stats, or ask your AI assistant about any player.',search:'Search by player name...',searchBtn:'Find player',featured:'Featured players',demo:'Demo data',playersTitle:'Explore players',playersSub:'Search by player name, club or nationality.',empty:'No results. Try another name.',aiTitle:'PLAYR AI ✦',aiSub:'A football-specialist assistant. Ask about a player, a stat, or request a comparison.',question:'Example: Tell me about Salah or compare Messi and Ronaldo...',send:'Send question',goals:'Goals',apps:'Appearances',assists:'Assists',age:'Age',career:'Career timeline',club:'Current club',pos:'Position',back:'Back to players',foot:'PLAYR local demo — displayed numbers and careers are illustrative, not live or verified data.',notice:'Note: This is a local UI prototype. Data is limited and illustrative; the assistant uses demo responses, not a live AI model.'}
};
let lang=localStorage.getItem('playr-lang')||'ar';
function T(k){return dict[lang][k]||k}
function applyLang(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.querySelectorAll('[data-t]').forEach(e=>e.innerHTML=T(e.dataset.t));document.querySelectorAll('[data-ph]').forEach(e=>e.placeholder=T(e.dataset.ph));document.querySelectorAll('[data-lang]').forEach(e=>e.textContent=lang==='ar'?'English':'العربية');}
function toggleLang(){lang=lang==='ar'?'en':'ar';localStorage.setItem('playr-lang',lang);location.reload()}
function card(p){return `<a class="player" href="player.html?id=${p.id}"><div class="player-top"><div class="avatar">${p.emoji}</div><div><h3>${lang==='ar'?p.ar:p.name}</h3><small>${lang==='ar'?p.clubAr:p.club} · ${lang==='ar'?p.posAr:p.pos}</small></div><span class="tag">${p.emoji}</span></div><div class="stats"><div class="stat"><b>${p.goals}</b><span>${T('goals')}</span></div><div class="stat"><b>${p.apps}</b><span>${T('apps')}</span></div><div class="stat"><b>${p.assists}</b><span>${T('assists')}</span></div></div></a>`}
function renderPlayers(list, target='players-grid'){const el=document.getElementById(target);if(!el)return;el.innerHTML=list.map(card).join('');const empty=document.getElementById('empty');if(empty)empty.style.display=list.length?'none':'block'}
function initSearch(){const input=document.getElementById('search');if(!input)return;const run=()=>{const q=input.value.trim().toLowerCase();renderPlayers(players.filter(p=>(p.name+' '+p.ar+' '+p.club+' '+p.clubAr+' '+p.country).toLowerCase().includes(q)))};input.addEventListener('input',run);input.addEventListener('keydown',e=>{if(e.key==='Enter')run()});run()}
function initProfile(){const el=document.getElementById('profile-content');if(!el)return;const id=new URLSearchParams(location.search).get('id');const p=players.find(x=>x.id===id);if(!p){el.innerHTML=`<div class="panel">${T('empty')} <a class="btn" href="players.html">${T('back')}</a></div>`;return}el.innerHTML=`<div class="panel"><div class="profile-head"><div class="avatar">${p.emoji}</div><div><h1>${lang==='ar'?p.ar:p.name}</h1><div class="muted">${p.country} · ${lang==='ar'?p.clubAr:p.club}</div></div><span class="tag">${lang==='ar'?p.posAr:p.pos}</span></div><div class="profile-grid"><div class="metric"><b>${p.goals}</b><span>${T('goals')}</span></div><div class="metric"><b>${p.apps}</b><span>${T('apps')}</span></div><div class="metric"><b>${p.assists}</b><span>${T('assists')}</span></div><div class="metric"><b>${p.age}</b><span>${T('age')}</span></div></div><h2>${T('career')}</h2><div class="timeline">${p.career.map(c=>`<div class="career"><b>${c[0]}</b><small>${c[1]}</small></div>`).join('')}</div><a class="btn" href="players.html">${T('back')}</a></div>`}
function initAI(){const q=document.getElementById('question'),out=document.getElementById('answer'),btn=document.getElementById('ask');if(!btn)return;function ask(){const text=q.value.trim();if(!text)return;const p=players.find(p=>(text.toLowerCase().includes(p.name.toLowerCase())||text.includes(p.ar)));let response;if(p)response=lang==='ar'?`في بيانات العرض التجريبية، ${p.ar} يلعب مع ${p.clubAr}. الأرقام المعروضة: ${p.goals} هدفاً، ${p.apps} مباراة، و${p.assists} تمريرة حاسمة. افتح صفحة اللاعب للاطلاع على مسيرته.`:`In this demo dataset, ${p.name} plays for ${p.club}. Displayed totals: ${p.goals} goals, ${p.apps} appearances and ${p.assists} assists. Open the player page to view the career.`;else response=lang==='ar'?'أنا نسخة تجريبية محلية حالياً. جرّب السؤال عن محمد صلاح أو ميسي أو رونالدو أو مبابي أو هالاند أو دي بروين.':'I am currently a local demo. Try asking about Salah, Messi, Ronaldo, Mbappé, Haaland or De Bruyne.';out.textContent=response;out.style.display='block'}btn.addEventListener('click',ask);q.addEventListener('keydown',e=>{if(e.key==='Enter')ask()})}
document.addEventListener('DOMContentLoaded',()=>{applyLang();renderPlayers(players.slice(0,3));initSearch();initProfile();initAI()});


async function initLiveCenter(){
  const list=document.getElementById('live-matches');
  if(!list)return;
  const dateInput=document.getElementById('live-date');
  const loadBtn=document.getElementById('load-matches');
  const status=document.getElementById('api-status');
  const error=document.getElementById('live-error');
  dateInput.value=new Date().toISOString().slice(0,10);
  async function request(path){
    const r=await fetch(path);
    const raw=await r.text();
    let data;
    try { data=JSON.parse(raw); }
    catch { throw new Error('السيرفر غير متصل بواجهة PLAYR API. يبدو أنك رفعت ملفات HTML فقط أو أن الاستضافة لا تشغّل server.js. صفحة اللاعبين التجريبية تعمل دون API؛ المباريات المباشرة تحتاج تشغيل السيرفر.'); }
    if(!r.ok)throw new Error(data.error||`HTTP ${r.status}`);
    return data;
  }
  async function load(){
    loadBtn.disabled=true;status.textContent='جاري تحميل المباريات…';status.className='api-status';error.hidden=true;
    try{
      const health=await request('/api/health');
      if(!health.configured)throw new Error('مفتاح Highlightly غير مضاف. انسخ .env.example إلى .env وأضف المفتاح.');
      const result=await request('/api/matches?date='+encodeURIComponent(dateInput.value));
      const matches=Array.isArray(result.data)?result.data:(Array.isArray(result)?result:[]);
      status.textContent=`متصل · ${matches.length} مباراة`;status.className='api-status ok';
      if(!matches.length){list.innerHTML='<div class="panel live-empty">لا توجد مباريات في التاريخ المحدد ضمن تغطية المصدر.</div>';return;}
      list.innerHTML=matches.map(m=>{
        const home=m.homeTeam||{},away=m.awayTeam||{},state=m.state||{},score=state.score?.current??m.score?.current??m.score??'—';
        const live=/live|1st half|2nd half|half time|extra time/i.test(state.description||'');
        return `<article class="live-match" data-match-id="${m.id}">
          <div class="live-match-head"><span>${m.league?.name||m.country?.name||'مباراة'}</span><span>${state.description||'لم تبدأ'} ${state.clock!=null?'· '+state.clock+"'":''}</span></div>
          <div class="live-score"><div class="live-team">${home.logo?`<img src="${home.logo}" alt="">`:''}<span>${home.name||'الفريق الأول'}</span></div><strong>${score}</strong><div class="live-team">${away.logo?`<img src="${away.logo}" alt="">`:''}<span>${away.name||'الفريق الثاني'}</span></div></div>
          <div class="live-actions" style="margin-top:14px"><button class="btn" data-events="${m.id}">عرض أحداث المباراة</button><span class="api-status">${live?'مباشرة':''}</span></div>
          <div class="live-events" id="events-${m.id}" hidden></div></article>`;
      }).join('');
      list.querySelectorAll('[data-events]').forEach(b=>b.addEventListener('click',async()=>{
        const id=b.dataset.events,box=document.getElementById('events-'+id);
        if(!box.hidden){box.hidden=true;return;}
        b.disabled=true;b.textContent='جاري جلب الأحداث…';
        try{
          const payload=await request('/api/events/'+id);
          const events=Array.isArray(payload.data)?payload.data:(Array.isArray(payload)?payload:[]);
          box.innerHTML=events.length?events.map(e=>`<div class="live-event"><span>${e.type==='Goal'?'⚽':e.type?.includes('Card')?'🟨':'•'} ${e.player||e.type||'حدث'}${e.assist?' · صناعة '+e.assist:''}</span><small>${e.time||''}′ · ${e.team?.name||''}</small></div>`).join(''):'<div class="live-empty">لا توجد أحداث مسجلة حتى الآن.</div>';
          box.hidden=false;b.textContent='إخفاء الأحداث';
        }catch(err){box.innerHTML=`<div class="live-empty">${err.message}</div>`;box.hidden=false;}
        finally{b.disabled=false;}
      }));
    }catch(e){status.textContent='غير متصل';status.className='api-status bad';error.textContent=e.message;error.hidden=false;list.innerHTML='<div class="panel live-empty">تعذر تحميل البيانات المباشرة.</div>';}
    finally{loadBtn.disabled=false;}
  }
  loadBtn.addEventListener('click',load);
  request('/api/health').then(h=>{status.textContent=h.configured?'السيرفر جاهز':'أضف مفتاح API أولاً';status.className='api-status '+(h.configured?'ok':'bad')}).catch(()=>{status.textContent='شغّل السيرفر المحلي أولاً';status.className='api-status bad'});
}
document.addEventListener('DOMContentLoaded',initLiveCenter);
