const $=id=>document.getElementById(id);
const AR_NUM=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
let cur=null, page=0, qi=0, score=0, locked=false;

function show(name){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $('scr-'+name).classList.add('active');
  window.scrollTo(0,0);
}
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{stopNarr();show(b.dataset.nav)});

/* ---------- home ---------- */
function storyOfTheDay(){
  const d=new Date();
  const seed=d.getFullYear()*1000+ (d.getMonth()+1)*50 + d.getDate();
  return STORIES[seed % STORIES.length];
}
function buildHome(){
  const day=storyOfTheDay();
  $('day-title').textContent=day.title;
  $('day-desc').textContent=day.desc+' • '+day.mins;
  $('daycard').onclick=()=>openStory(day.id);
  const list=$('story-list'); list.innerHTML='';
  STORIES.forEach(s=>{
    const b=document.createElement('button');
    b.className='storyitem';
    b.innerHTML=`<div class="thumb">${sceneSVG(s.pages[0].a)}</div>
      <div><h3>${s.title}</h3><div class="meta">${s.mins} • ${AR_NUM(s.pages.length)} صفحات + أسئلة</div>
      <span class="chip ${s.chip[0]}">${s.chip[1]}</span></div>
      <span class="go">اقرأ</span>`;
    b.onclick=()=>openStory(s.id);
    list.appendChild(b);
  });
  $('logo-art').innerHTML=logoSVG();
}

/* ---------- reader ---------- */
function openStory(id){
  cur=STORIES.find(s=>s.id===id); page=0;
  $('r-title').textContent=cur.title;
  $('r-sub').textContent=cur.sub;
  renderPage(); show('reader');
}
function renderPage(){
  const p=cur.pages[page];
  $('r-art').innerHTML=sceneSVG(p.a);
  $('r-text').textContent=p.t;
  $('r-pagenum').textContent=`صفحة ${AR_NUM(page+1)} من ${AR_NUM(cur.pages.length)}`;
  $('r-dots').innerHTML=cur.pages.map((_,i)=>`<i class="${i===page?'on':''}"></i>`).join('');
  $('r-prev').disabled=page===0;
  $('r-next').textContent=page===cur.pages.length-1?'يلا الأسئلة!':'اللي بعده';
}
$('r-prev').onclick=()=>{if(page>0){stopNarr();page--;renderPage()}};
$('r-next').onclick=()=>{
  stopNarr();
  if(page<cur.pages.length-1){page++;renderPage()}
  else startQuiz();
};

/* ---------- narration: recorded Egyptian-Arabic audio per page, phone voice only as fallback ---------- */
let narrOn=false, narrAudio=null;
const audioSrc=(id,i)=>(window.__AUDIO&&window.__AUDIO[id+'_'+i])||('audio/'+id+'_'+i+'.mp3');
function stopNarr(){
  if(narrAudio){narrAudio.pause();narrAudio=null}
  if(window.speechSynthesis){speechSynthesis.cancel()}
  narrOn=false; $('r-narr').classList.remove('playing'); $('r-narr').textContent='🔊 اسمع الحكاية';
}
function speakFallback(){
  if(!window.speechSynthesis){stopNarr();return}
  const u=new SpeechSynthesisUtterance(cur.pages[page].t);
  u.lang='ar-EG'; u.rate=0.95;
  const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith('ar'));
  if(v)u.voice=v;
  u.onend=()=>stopNarr(); u.onerror=()=>stopNarr();
  speechSynthesis.speak(u);
}
$('r-narr').onclick=()=>{
  if(narrOn){stopNarr();return}
  narrOn=true; $('r-narr').classList.add('playing'); $('r-narr').textContent='⏹ وقّف الصوت';
  narrAudio=new Audio(audioSrc(cur.id,page));
  narrAudio.onended=()=>stopNarr();
  narrAudio.onerror=()=>{narrAudio=null;speakFallback()};
  narrAudio.play().catch(()=>{narrAudio=null;speakFallback()});
};

/* ---------- quiz ---------- */
function startQuiz(){
  qi=0; score=0;
  $('q-sub').textContent=cur.title;
  $('q-result').style.display='none';
  $('q-card').style.display='block';
  renderQ(); show('quiz');
}
function renderQ(){
  locked=false;
  const q=cur.quiz[qi];
  $('q-text').textContent=q.q;
  $('q-count').textContent=`سؤال ${AR_NUM(qi+1)} من ${AR_NUM(cur.quiz.length)}`;
  $('q-bar').style.width=(qi/cur.quiz.length*100)+'%';
  $('q-feed').textContent=''; $('q-feed').className='feedback';
  const box=$('q-opts'); box.innerHTML='';
  q.o.forEach((opt,i)=>{
    const b=document.createElement('button');
    b.className='opt'; b.textContent=opt;
    b.onclick=()=>answer(b,i);
    box.appendChild(b);
  });
}
function answer(btn,i){
  if(locked)return; locked=true;
  const q=cur.quiz[qi];
  const opts=[...document.querySelectorAll('.opt')];
  if(i===q.c){btn.classList.add('right');score++;$('q-feed').textContent='برافو عليك!';$('q-feed').classList.add('good')}
  else{btn.classList.add('wrong');opts[q.c].classList.add('right');$('q-feed').textContent='لأ، الإجابة الصح هي اللي بالأخضر';$('q-feed').classList.add('bad')}
  setTimeout(()=>{
    qi++;
    if(qi<cur.quiz.length)renderQ();
    else showResult();
  },1400);
}
function showResult(){
  $('q-card').style.display='none';
  $('q-result').style.display='block';
  $('q-bar').style.width='100%';
  $('q-count').textContent='خلصت!';
  const stars=score===3?'⭐⭐⭐':score===2?'⭐⭐':'⭐';
  $('q-stars').textContent=stars;
  $('q-result-title').textContent=score===3?'ممتاز! فهمت الحكاية كلها':score===2?'كويس جدًا!':'حاول تاني هتعرف!';
  $('q-result-sub').textContent=`جبت ${AR_NUM(score)} من ${AR_NUM(cur.quiz.length)} إجابات صح`;
}
$('q-again').onclick=()=>startQuiz();

buildHome();

/* demo/screenshot deep links, e.g. ?view=reader&story=wifi&page=1 */
(function(){
  const p=new URLSearchParams(location.search);
  const view=p.get('view'); if(!view)return;
  const s=STORIES.find(x=>x.id===(p.get('story')||'wifi'));
  openStory(s.id);
  if(view==='reader'){page=Math.min(parseInt(p.get('page')||'0'),s.pages.length-1);renderPage();}
  else if(view==='quiz'){startQuiz();}
  else if(view==='result'){startQuiz();score=parseInt(p.get('score')||'3');qi=s.quiz.length;showResult();}
  else show('home');
})();
