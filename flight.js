(()=>{
'use strict';
if(new URLSearchParams(location.search).has('d')){location.replace('classic.html'+location.search);return}
const {Race,Velocity,clamp,parse,encode,today,worlds,modes,skies,distance,finish,gateX}=Rift;
const $=id=>document.getElementById(id),hud=$('hud'),bg=$('bg'),fx=$('fx'),images={};
const count=worlds.length,pad=n=>String(n).padStart(2,'0'),total=(finish/1000)+' km',splits=worlds.slice(1).map((_,i)=>'<b style="left:'+((i+1)*100/count)+'%"></b>').join('');
let film;
const syms={
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20M4 6h16M4 18h16"/>',
 camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',
 play:'<path d="M6 3 21 12 6 21Z" fill="currentColor"/>',
 mute:'<path d="M2 9h5l5-5v16l-5-5H2ZM16 9l6 6m0-6-6 6"/>',
 sound:'<path d="M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 settings:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 help:'<circle cx="12" cy="12" r="9.6"/><path d="M9 9a3 3 0 1 1 5 2.2q-2 1.2-2 2.8m0 3v.2"/>',
 records:'<path d="M6 3h12v6a6 6 0 1 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/>',
 flag:'<path d="M4 21V4q4-3 8 0t8-1v11q-4 3-8 1t-8 0"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5 3 3 5-5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
 retry:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 10 7-4m0 12-7-4"/>',
 power:'<path d="M13 2 4 14h6l-1 8 11-13h-7Z"/>',
 wheel:'<circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="12" r="2"/><path d="M2 10h8m4 0h8M12 14v7"/>',
 ring:'<ellipse cx="12" cy="12" rx="9" ry="10"/><path d="M12 8l3 4-3 4-3-4Z" fill="currentColor"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+syms[k]+'</svg>';
const btn=(a,t,style='flat',i='',label='')=>'<button data-do="'+a+'" class="'+style+'"'+(label?' aria-label="'+label+'"':'')+'>'+(i?icon(i):'')+t+'</button>';
const circ=(a,i,l)=>btn(a,'','icon',i,l),fmt=n=>Math.round(n).toLocaleString('en-US'),km=z=>(z/1000).toFixed(2)+' km',tag=t=>'<div class="tag">'+t+'</div>',act=(a,t,i='play',style='')=>btn(a,t,'action '+style,i);
const keys=new Set(),touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
let pref={sensitivity:1,pov:false,sound:true,music:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,haptic:true,open:0,diff:0,races:0,best:[0,0,0],far:0,combo:0,clears:0,day:0,daily:0};
try{let data=JSON.parse(localStorage.getItem('flinch.flight.1'));if(data?.best?.length===3)Object.assign(pref,data)}catch{}
function save(){try{localStorage.setItem('flinch.flight.1',JSON.stringify(pref));return true}catch{return false}}
let race,phase='loading',demo,renderer,time=0,previous=0,menuTime=0,quality=1,badFrames=0,ghost=new URLSearchParams(location.search).has('pilot')?Rift.rival():parse(new URLSearchParams(location.search).get('race')),type='run',difficulty=pref.diff,
  intro=0,movement=0,headUntil=0,why='',flashTimer=0,practicing=0,toastTimer=0,best=false,startEmitted=false,waitResize=false,seq=0,audioSeed=0;
const synth=new FlinchAudio(pref);
let motors=[],beat=-1;
function stop(){
 synth.clear();if(!synth.a)return;
 for(let m of motors){let t=synth.a.currentTime;m.g.gain.setTargetAtTime(0,t,.026);try{m.n.stop(t+.12)}catch{}}
 motors=[]
}
function engine(){
 stop();synth.wake();beat=-1;let a=synth.a;if(!a||!pref.sound)return;
 for(let i=0;i<4;i++){
   let n=i===3?a.createBufferSource():a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();
   f.type=i===3?'bandpass':'lowpass';f.frequency.value=600;f.Q.value=.75;
   if(i===3){n.buffer=synth.buf;n.loop=true}else{n.type=i?'triangle':'sawtooth';n.frequency.value=48*(i+1)}
   g.gain.value=0;n.connect(f);f.connect(g);g.connect(synth.out);n.start();motors.push({n,g,f});
 }
 for(let i=0;i<2;i++){
   const n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),p=a.createStereoPanner?.();
   n.buffer=synth.buf;n.loop=true;f.type=i?'bandpass':'lowpass';f.Q.value=i?.65:.95;
   g.gain.value=0;n.connect(f);f.connect(g);
   if(p){g.connect(p);p.connect(synth.out)}else g.connect(synth.out);
   n.start(0,i*1.38);motors.push({n,f,g,p})
 }
}
// Bass, air and gain follow the same course-space weather as the renderer.
const climate={islands:[290,2680,.69,.28],ice:[186,1420,.51,.18],harbour:[159,4220,.45,.21],
 canyon:[241,855,.42,.16],caldera:[113,675,.94,.255],polar:[214,1820,.46,.18]};
function scoreSound(r){
 let a=synth.a;if(!a||!pref.sound)return;
 let n=synth.tone.bind(synth),jet=r.warp>0,slow=r.slow>0;
 const wx=Rift.conditions(r),air=climate[wx.key]||climate.islands;
 motors.forEach(({n,g,f,p},i)=>{
   if(i>=4){
    const swell=wx.intensity,thunder=wx.shock*(i===4?1.32:0);
    const spray=wx.key!=='harbour'&&i===5?.054+Math.abs(r.roll)*.19:0;
    const volume=air[i-2]*(.08+.92*swell)+thunder+spray;
    g.gain.setTargetAtTime(volume*clamp(r.velocity*.006,.32,1.31),a.currentTime,i===4?.22:.087);
    f.frequency.setTargetAtTime(air[i-4]*(.56+.62*swell)*(jet?1.29:1),a.currentTime,.14);
    if(p)p.pan.setTargetAtTime(clamp(wx.pan-r.x*.038+(i===5?r.roll*.48:0),-.94,.94),a.currentTime,.103);
    return
   }
   let v=r.velocity*.004+.02*Math.abs(r.vx);
   if(i<3)n.frequency.setTargetAtTime((32+v*42)*(i===0?1:i===1?2.014:3.5)*(slow?.57:1),a.currentTime,.087);
   f.frequency.setTargetAtTime((i===3?820:340)*(.41+v)*(jet?2.1:1),a.currentTime,.08);
   g.gain.setTargetAtTime([.078,.115,.038,.14][i]*(jet?1.37:1),a.currentTime,.097)
 });
 let i=Math.floor(r.time*9.28);
 if(synth.current.length>230)synth.current=synth.current.slice(-112);
 if(!pref.music||i===beat)return;
 beat=i;
 let root=(r.course||Rift.levels[r.sector]).music*[1,1,.75,.89][Math.floor(i/16)%4];
 if(i%4===0||(i%16===14)){n(171,39,0,.24,.45);n(3100,388,.002,.035,.157,'wind')}
 if(i%8===4){n(2600,1310,.004,.164,.3,'wind');n(210,134,0,.133,.11,'triangle')}
 if(i%2===1||jet)n(7200,4500,0,.076,.100,'wind',.008,(i%4-1.5)*.29);
 if(i%2===0)n(root,root*.997,0,.217,.22,'triangle',.027);
 let top=root*[4,6,8,9,12,8,6,12][Math.floor((i%16)/2)];
 if(!(i%2)||r.sector>=2)n(top,top,0,.274,.069,'triangle',.017,Math.sin(i)*.48);
 if(i%16===0)for(let k of [2,3,4.76])n(root*k,root*k*1.012,0,1.825,.049,'sine',.38);
}
function soundEvent(e){
 let n=synth.tone.bind(synth);
 if(e.type==='split'){n(442,660,0,.22,.17,'sine');n(663,884,.095,.26,.15,'sine');return}
 if(e.type==='gold'){
  [698,1047,1397,2093].forEach((f,i)=>n(f,f*1.004,.061*i,.48,.142-i*.016,'sine',.006,e.dir));
  n(180,2950,0,.41,.42,'wind',.075,e.dir)
 }
 else if(e.type==='pass'){let v=[554,659,831,987,1109,1319][Math.min(5,race.combo-1)]||554;n(v,v,0,.28,.135);n(v*1.51,v*1.5,.057,.344,.089);n(1160,116,.003,.261,.42,'wind',.044,e.dir)}
 else if(e.type==='hit'){n(174,27,0,.63,.79);n(1740,80,0,.72,.97,'wind');for(let j=0;j<10;j++)n(4430+j*171,390,j*.017,.185,.144,'wind',.004,Math.sin(j)*.68)}
 else if(e.type==='portal'||e.type==='warp'){n(146,1790,0,.55,.22,'triangle',.275);n(180,44,.08,.75,.72);n(105,3950,0,.98,.65,'wind',.34,.85)}
 else if(e.type==='shatter')n(3490,92,0,.35,.72,'wind');
 if(pref.haptic&&navigator.vibrate)try{navigator.vibrate(e.type==='pass'?9:31)}catch{}
}
function notice(t){
 clearTimeout(toastTimer);$('notice').textContent=t;toastTimer=setTimeout(()=>{$('notice').textContent=''},2100)
}
function view(p,html){resetFinger();phase=p;hud.innerHTML=html;$('notice').textContent='';keys.clear()}
function sheet(p,body,back='home'){view(p,(back?'<div class="exit">'+circ(back,'close','Close')+'</div>':'')+'<div class="full sheet"><div class="panel">'+body+'</div></div>')}
function resetDemo(){
 demo=new Race(11119,0,null,0);demo.z=111;demo.time=.9;demo.x=.4;demo.target=0;menuTime=0;
}
const {chapters,stages,make,stars,goal,fleet,sameLevelGhost}=Rift.Campaign;
const query=new URLSearchParams(location.search),phone=()=>touch||innerWidth<741||(innerHeight<=490&&innerWidth<=1000);
const benchmark=Rift.Campaign.challenge(),goldRun=Rift.Campaign.challenge(true);
const expert=query.has('gold')&&goldRun,astra=expert||query.has('astra')&&benchmark;
const finalInvite=!!astra||query.has('final')&&stages.at(-1)?.kind==='rival';
const guestIndex=astra?astra.stage:finalInvite?stages.length-1:Number(query.get('level'))-1;
let guest=null;
if(finalInvite){guest=astra||make(guestIndex).pacer;ghost=guest}
if(ghost&&stages[guestIndex]&&!ghost.bot){guest=sameLevelGhost(stages[guestIndex],ghost);ghost=guest}
const progress=stages.map((s,i)=>Math.max(0,Math.min(3,Math.trunc(+pref.medals?.[i])||0)));
pref.medals=progress;
pref.goldRuns=stages.map((s,i)=>Math.max(0,Math.floor(+pref.goldRuns?.[i])||0));
const goldCount=r=>r.list.filter(g=>g.gold!==undefined).length;
const goldMark=(won,total)=>'<div class="pickups '+(won===total?'all':'')+'">'+icon('power')+won+' / '+total+' gold rings</div>';
pref.scores=stages.map((s,i)=>Number(pref.scores?.[i])||0);
function unlocked(){
 let i=progress.indexOf(0);
 return i<0?stages.length:i
}
function current(){return Math.min(stages.length-1,unlocked())}
function starTotal(){return progress.reduce((a,b)=>a+b,0)}
if(!fleet[pref.craft]||fleet[pref.craft].at>unlocked())pref.craft=0;
const starIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.2 7 1-5 5 1.1 7-6.1-3.4-6.1 3.4L7 14.2l-5-5 7-1Z"/></svg>';
const starRow=n=>'<span aria-label="별 '+n+'개" class="medals">'+[1,2,3].map(x=>'<i class="'+(x<=n?'lit':'')+'">'+starIcon+'</i>').join('')+'</span>';
const desktop=()=>matchMedia('(any-pointer:fine)').matches;
const instructions=()=>desktop()?'트랙패드에서 한 손가락으로 밀거나 마우스를 움직여 조종하세요. 링을 클릭해도 됩니다.':'아무 곳이나 드래그해서 조종하거나 링을 탭하세요.';
const steerHint=()=>desktop()?'밀어서 조종하거나 링을 클릭하세요':'아무 곳이나 드래그하거나 링을 탭하세요';
const shipImage=i=>(i?21+i:'wing')+'.webp';
const featureName=r=>r.course?.name||worlds[r.sector];
const courseDist=r=>r.z-(r.mission?.from||0);
const stepHint=s=>s.kind==='rival'?s.goal+'점 격파':s.kind==='phase'?'페이즈 '+s.goal+'회 사용':s.kind==='chain'?'연속 '+s.goal+'개 링':'링 '+s.goal+'개 수집';
function home(){
 stop();resetDemo();guest=null;ghost=null;
 if(!pref.motion){demo.craft=pref.craft;renderer.frame(demo,true,true)}
 if(location.search||location.hash.startsWith('#save='))try{history.replaceState(null,'',location.pathname)}catch{}
 difficulty=pref.diff;
 let s=stages[current()];
 menuTime=.44;demo.craft=pref.craft;
 let intro='<div class="brand"><img src="mark.svg" alt="FLINCH"><div class="strap">리프트 레이서</div></div>';
 let title=unlocked()===stages.length?'Replay finale':'레벨 비행 '+pad(s.i+1);
 let upper='<div class="chrome"><div class="row travel"><button data-do="hangar" class="pill garage"><img src="'+shipImage(pref.craft)+'" alt="">격납고</button>'+btn('records','','pill','records','기록')+'</div><div class="row">'+circ('help','help','조종 방법')+circ('sound',pref.sound?'sound':'mute',pref.sound?'음소거':'사운드 켜기')+circ('settings','settings','설정')+'</div></div>';
 let foot='<div class="steps">'+btn('campaign','레벨','','flag')+btn('quick','퀵 레이스','','retry')+btn('bot','봇과 대결','','power')+'</div>';
 let deck='<div class="deck"><button class="stageTicker" data-do="campaign"><span>'+s.course.name+'</span><span>'+starIcon+starTotal()+' / '+(stages.length*3)+'</span></button>'+act('go-'+s.i,title)+foot+'</div>';
 view('home','<div class="full home">'+upper+'<div class="homebody">'+intro+'<div class="hook"><span class="aqua">파란 링</span>을 통과하세요. <i>빨간 벽</i>은 피하세요.<br>'+stages.length+'개 레벨 · '+chapters.length+'개 월드.</div>'+deck+'</div><div class="preview"><span class="tiny">리프트 레이서 &nbsp; / &nbsp; 월드 '+chapters.length+'개</span><span class="display" id="preview">'+featureName(demo)+'</span></div></div>')
}
function quick(){
 let picker='<div class="switcher" aria-label="Difficulty">'+modes.map((s,i)=>'<button data-do="mode'+i+'" aria-pressed="'+(pref.diff===i)+'">'+s+'</button>').join('')+'</div>';
 sheet('quick',tag('클래식 · '+total+' · '+count+' worlds')+'<h1>퀵 레이스</h1><p class="lead">한 번의 연속 비행. 최대한 멀리 가서 친구들에게 고스트 레이스를 도전하세요.</p><div class="stack">'+picker+act('run','지금 출발')+act('bot','봇과 대결','power','secondary')+'<div class="row">'+btn('sectors','Practice','flat','flag')+btn('daily','Daily','flat','calendar')+btn('home','Home')+'</div></div>')
}
function campaign(){
 let p=unlocked(),s=stages[current()];
 let groups=chapters.map(([k,d],j)=>{
  let nodes=stages.filter(q=>q.chapter===j),complete=nodes.filter(q=>progress[q.i]).length;
  let route=nodes.map(q=>{
    let i=q.i,locked=i>p;
    return '<button class="stage '+(i===p?'current ':'')+(locked?'locked':'')+'" data-do="brief-'+i+'" aria-label="레벨 '+(i+1)+' '+q.name+(locked?' 잠김':'')+'"><b>'+(locked?icon('lock'):i===p?icon('play'):pad(i+1))+'</b><strong>'+pad(i+1)+' · '+q.name+'</strong><small>'+km(q.len)+' · 링 '+q.n+'개</small>'+starRow(progress[i])+'</button>'
  }).join('');
  return '<section class="region" id="world'+j+'" style="--image:url('+d.sky+'.webp);--accent:'+d.color+'"><div class="regionLabel"><span class="tiny">월드 '+pad(j+1)+' / '+pad(chapters.length)+'</span><span class="tiny">'+complete+' of '+nodes.length+' clear</span></div><h2>'+d.name+'</h2><div class="route">'+route+'</div></section>'
 }).join('');
 view('campaign','<div class="full journey"><div class="atlasHead">'+circ('home','close','Close')+'<div><div class="tiny aqua">캠페인</div><h1>비행 경로</h1></div><button class="pill tally" data-do="hangar">'+starIcon+starTotal()+' / '+(3*stages.length)+'</button></div><div class="regions">'+groups+'</div><div class="atlasFoot">'+act('go-'+s.i,p===stages.length?'Replay finale':'레벨 비행 '+pad(s.i+1))+'</div></div>');
 const item=$('world'+s.chapter),list=hud.querySelector('.regions');
 list.scrollTop=Math.max(0,item.offsetTop-12)
}
function brief(i){
 let s=stages[i],locked=i>unlocked();
 let text=locked?'다음 루트를 열려면 레벨 '+pad(i)+'을 클리어하세요. '+stepHint(s)+'하면 보너스 별 획득.':'완주하면 별 1개. '+stepHint(s)+'하면 2개. 둘 다 벽 충돌 없이 해내면 3개.';
 sheet('brief',tag('레벨 '+pad(i+1)+' · '+s.course.name)+'<h2>'+s.name+'</h2><div class="banner" style="background-image:url('+s.course.sky+'.webp)"><img src="'+shipImage(pref.craft)+'" alt=""></div>'+starRow(progress[i])+'<p class="lead">'+text+'</p><div class="tiny">'+km(s.len)+' &nbsp; / &nbsp; '+s.n+' rings &nbsp; / &nbsp; '+s.life+' lives</div><div class="startSpeed">Starts at '+fmt(s.speed*3.6)+' km/h</div>'+(locked?'':goldMark(pref.goldRuns[i],goldCount(make(i))))+'<div class="stack">'+(locked?act('go-'+current(),'레벨 비행 '+pad(current()+1)):act('go-'+i,'레벨 비행 '+pad(i+1)))+btn('campaign','전체 레벨','flat','flag')+'</div>','campaign')
}
function hangar(){
 const slots=fleet.map(({name,at},i)=>{
  let selected=pref.craft===i,locked=unlocked()<at;
  return '<button class="shipPick" aria-pressed="'+selected+'" data-do="pick-'+i+'" '+(locked?'disabled':'')+'><img src="'+shipImage(i)+'" alt=""><strong class="display">'+name+'</strong><span class="tiny">'+(locked?'다음 루트를 열려면 레벨 '+at:selected?'Equipped':'Equip')+'</span></button>'
 }).join('');
 sheet('hangar',tag(starTotal()+' / '+stages.length*3+' 별')+'<h1>격납고</h1><p class="lead">기체를 선택하세요. 모든 파일럿은 동등한 조건에서 경주합니다.</p><div class="fleet">'+slots+'</div><div class="stack">'+act('go-'+current(),'레벨 비행 '+pad(current()+1),'play')+btn('campaign','전체 레벨','flat','flag')+'</div>')
}
let earned=null,stageBest=false;
function launch(i,invite=null){
 if(!stages[i]||i>unlocked()&&!invite){campaign();return}
 stop();type=invite?'invitation':'campaign';practicing=0;
 difficulty=0;race=make(i,invite);race.craft=finalInvite&&invite?3:pref.craft;race.pov=pref.pov;
 film=new Rift.Reel(race);earned=null;stageBest=false;
 prepare(false)
}
function finishMission(){
 const r=race,s=r.mission,p=unlocked();
 if(s.i<=p&&type!=='invitation'){
   if(r.won)pref.goldRuns[s.i]=Math.max(pref.goldRuns[s.i],r.golds);
   progress[s.i]=Math.max(progress[s.i],stars(r));
   stageBest=r.pts>pref.scores[s.i];
   pref.scores[s.i]=Math.max(pref.scores[s.i],r.pts);
   earned=fleet.find(q=>q.at>p&&q.at<=unlocked());
   if(r.won&&!['polar','canyon'].includes(s.course.theme))pref.open=Math.max(pref.open,s.k);
   if(earned)pref.craft=fleet.indexOf(earned);
   save()
 }
 if(r.won){
   for(let j=0;j<stars(r);j++)synth.tone([660,830,988][j],[660,830,988][j],.2+j*.17,.56,.118)
 }
 missionResults()
}
function missionResults(){
 let r=race,s=r.mission,n=stars(r),[actual,need,target]=goal(r),last=s.i===stages.length-1,invited=type==='invitation',complete=unlocked()===stages.length;
 let headline=invited?(r.pts>r.ghost.score?(finalInvite?r.ghost.label+' 격파':'고스트 격파'):r.pts===r.ghost.score?'동률':finalInvite?r.ghost.label+' 승리':'고스트 승리'):!r.won?'다시 시도':last&&complete?'모든 레벨 클리어':n===3?'완벽한 비행':'레벨 클리어';
 let note=earned?'<button class="prize" data-do="hangar"><img src="'+shipImage(pref.craft)+'" alt=""><span>'+earned.name+' 해금 · 장착 중</span></button>':invited?('라이벌 점수 '+fmt(r.ghost.score)+' · '+(r.won?'완주 성공':'기체 손실')):!r.won?'파란 링 안으로 기수를 유지하세요. 페이즈로 빨간 벽을 뚫을 수 있습니다.':n===3?(complete?'캠페인 완료 · 별 '+starTotal()+' / '+3*stages.length:'별 3개 모두 획득'):(n===1?target+'하면 별 2개.':'같은 목표를 무피격으로 달성하면 별 3개.');
 if(r.won&&r.ghost&&r.pts<=r.ghost.score&&r.phaseUses<2)note='페이즈는 링 점수를 2배로 합니다. 연속 통과 중에 사용해 격파하세요: '+fmt(r.ghost.score)+'.';
 const wonSilver=astra&&!expert&&invited&&r.won&&r.pts>r.ghost.score&&goldRun;
 const recordRace=benchmark?.stage===s.i&&r.won&&r.pacer&&r.pts>r.pacer.score&&(!invited||finalInvite&&!astra);
 if(r.won&&r.ghost&&r.pts<=r.ghost.score&&r.phaseUses>=2&&r.splits){
  note=r.golds<goldCount(r)?'갈림길마다 골드 링을 노려보세요. 추가 1,000점과 페이즈 완충.':'링 직전에 페이즈를 쓰면 연속 보너스를 더 많이 2배로 만듭니다.'
 }
 let next=r.won&&s.i+1<stages.length&&s.i+1<=unlocked()&&!invited;
 let action=next?act('go-'+(s.i+1),'Next · Level '+pad(s.i+2)):r.won&&last&&!invited?act('campaign','전체 레벨','flag'):act('again',invited?'다시 레이스':'레벨 재도전','retry');
 const links='<div class="row endlinks">'+btn('film','Replay','flat','play')+(next||r.won&&last&&!invited?btn('again','Retry','flat','retry'):'')+btn('campaign',invited?'Campaign':'Levels')+btn('home','Home')+'</div>';
 let body=tag('레벨 '+pad(s.i+1)+' · '+s.course.name)+'<h2>'+headline+'</h2><div class="award">'+starRow(n)+'</div><div class="grid">'+stat('Score',fmt(r.pts))+stat('Rings',r.rings+' / '+s.n)+stat(s.kind==='phase'?'Phase':'Streak',s.kind==='phase'?r.phaseUses:r.best)+'</div>'+(goldCount(r)?goldMark(r.golds,goldCount(r)):'')+'<div class="resultnote">'+note+'</div><div class="stack">'+action+(wonSilver?act('goldDuel','아스트라 골드 · '+fmt(goldRun.score),'power','secondary'):recordRace?act('challenge','아스트라와 레이스 · '+fmt(benchmark.score),'power','secondary'):'')+act('share','내 고스트 공유','share','secondary')+links+'</div>';
 sheet('result',body)
}

function help(){
 sheet('help',tag('파일럿 브리핑')+'<h1>조종 방법</h1><div class="stack">'+[
  ['wheel',instructions()+(desktop()?' 수평 두 손가락 스와이프, 드래그, 방향키도 사용할 수 있습니다.':' 들어올려 경로를 유지하세요. 아무 곳에서나 다시 드래그하면 됩니다.')],
  ['flag','완주하면 다음 레벨이 열립니다. 보너스 목표를 달성하면 별 2개, 둘 다 무피격으로 해내면 별 3개.'], 
  ['ring','기체 중심을 시안색 링에 맞춰 통과하세요. 깔끔한 연속 통과는 점수를 배가합니다.'],
  ['power','갈림길에서는 아무 링이나 고르세요. 더 작은 골드 링은 1,000점 추가와 페이즈 완충을 줍니다.'],
  ['close','빨간 벽은 목숨 하나를 뺏습니다. 아슬아슬한 회피는 시간을 느리게 합니다. 월드 포털을 지나면 목숨 하나가 회복됩니다.'],
  ['power','링 3개가 페이즈를 충전합니다. 빛나는 버튼을 탭하거나 스페이스를 눌러 벽을 뚫고 2배 점수를 얻으세요.'],
  ['records','점수로 라이벌 파일럿을 이기세요. 깔끔한 연속 통과가 순수 속도보다 가치 있습니다.'],
  ['camera','카메라 버튼이나 C 키로 추적 시점과 조종석 시점을 전환합니다.'],
  ['share','어떤 비행이든 다시 보고 사진을 저장하세요. 고스트 링크를 보내면 친구가 당신과 레이스할 수 있습니다.']
 ].map(([i,t])=>'<div class="how">'+icon(i)+'<span>'+t+'</span></div>').join('')+act('go-'+current(),'레벨 비행 '+pad(current()+1))+'</div>')
}
const readIncoming=()=>location.hash.startsWith('#save=')?Rift.Campaign.unpack(location.hash.slice(6)):null;
let incoming=readIncoming();
addEventListener('hashchange',()=>{
 if(!renderer||phase==='fly'||phase==='landing'||phase==='theater')return;
 incoming=readIncoming();
 if(incoming)receive();else if(phase==='receive')home()
});
function transfer(){
 const link=location.origin+location.pathname+'#save='+Rift.Campaign.pack(pref);
 sheet('transfer',tag('기기 전환')+'<h2>진행 상황 가져가기</h2><p class="lead">Open this link on your other device to bring your levels, stars, ships and best campaign scores with you. Create a new link after your next run.</p><input aria-label="진행 링크" id="link" readonly value="'+link+'"><div class="stack">'+act('copySave','진행 링크 복사','copy')+(navigator.share?act('shareSave','다른 기기로 공유','share','secondary'):'')+btn('settings','설정으로 돌아가기')+'</div>','settings')
}
function receive(){
 const stars=incoming.medals.reduce((a,b)=>a+b,0);
 const gold=incoming.goldRuns.reduce((a,b)=>a+b,0);
 sheet('receive',tag('기기 전환')+'<h2>여기로 진행 상황을 가져올까요?</h2><div class="grid">'+stat('클리어한 레벨',incoming.medals.filter(Boolean).length)+stat('별',stars)+stat('골드 링',gold)+'</div><p class="lead">양 기기의 최고 기록을 유지합니다. 현재 설정은 그대로입니다.</p><div class="stack">'+act('mergeSave','양쪽의 좋은 기록만 유지','flag')+btn('home','취소')+'</div>')
}
function mergeSave(){
 if(!incoming||phase!=='receive')return;
 Rift.Campaign.merge(pref,incoming);
 stages.forEach(s=>{if(pref.medals[s.i])pref.open=Math.max(pref.open,s.k)});
 const kept=save();
 home();notice(kept?'진행 상황이 합쳐졌습니다':'이번 세션에만 진행 상황 적용')
}
function settings(){
 const sensitivity=pref.sensitivity===1.32?'빠름':pref.sensitivity===.77?'정밀':'표준';
 let switches=[['sound','사운드'],['music','음악'],['pov','조종석 시점'],['motion','카메라 효과']];if(desktop())switches.push(['reverseSwipe','두 손가락 스와이프 반전']);if(navigator.vibrate)switches.push(['haptic','진동']);
 sheet('settings',tag('비행 덱')+'<h1>설정</h1><div class="stack">'+btn('sensitivity','<span>조종</span><b class="aqua">'+sensitivity+'</b>','toggle')+switches.map(([k,t])=>'<button class="toggle" aria-pressed="'+pref[k]+'" data-do="opt-'+k+'"><span>'+t+'</span><b class="'+(pref[k]?'aqua':'pale')+'">'+(pref[k]?'켜짐':'꺼짐')+'</b></button>').join('')+(document.fullscreenEnabled?btn('full',document.fullscreenElement?'전체 화면 종료':'전체 화면','toggle','full'):'')+btn('transfer','진행 상황 옮기기','toggle','share')+act('home','완료','')+'<a class="flat" href="classic.html">원작 탭 게임 플레이</a></div>')
}
function stat(a,b){return '<div><div class="tiny">'+a+'</div><div class="number">'+b+'</div></div>'}
function records(){
 const collected=pref.goldRuns.reduce((a,b)=>a+b,0);
 const total=stages.reduce((n,s)=>n+goldCount(make(s.i)),0);
 sheet('records',tag('로컬 비행 기록')+'<h1>Records</h1>'+goldMark(collected,total)+'<div class="grid">'+stat('Farthest',km(pref.far))+stat('Streak',pref.combo)+stat('Finishes',pref.clears)+'</div>'+modes.map((m,i)=>'<div class="toggle"><span>'+m+'</span><b class="aqua">'+fmt(pref.best[i])+' PTS</b></div>').join('')+'<p class="lead">'+pref.races+' runs saved on this device.</p>'+act('run','지금 출발'))
}
function sectors(){
 const locked=i=>i>pref.open;
 sheet('sectors',tag('훈련 루트')+'<h1>월드</h1><p class="lead">퀵 레이스에서 월드에 도달하거나 첫 캠페인 레벨을 클리어하면 거기서 시작할 수 있습니다. 기록과 고스트 공유는 첫 월드에서 시작하세요.</p>'+worlds.map((t,i)=>'<button data-do="sector'+i+'" class="course" style="--bgimg:url('+skies[i]+'.webp)" '+(locked(i)?'disabled':'')+'><span><b>'+pad(i+1)+' &nbsp; '+(i*distance/1000)+' km</b><strong class="display">'+t+'</strong></span>'+icon(locked(i)?'lock':'play')+'</button>').join('')+'<div class="row">'+btn('campaign','Levels','flat','flag')+btn('quick','Back')+'</div>')
}
function daily(){
 let k=today()%count;
 sheet('daily',tag('데일리 서킷 · '+new Date().toUTCString().slice(5,16))+'<h1>오늘의 코스</h1><div class="banner" style="background-image:url('+skies[k]+'.webp)"><img src="wing.webp" alt=""></div><p class="lead">오늘은 모두 같은 코스입니다. 인페르노 속도로 달려 자신 있다는 사람에게 고스트를 보내세요.</p><div class="tiny">오늘의 최고 &nbsp; '+fmt(pref.day===today()?pref.daily:0)+'</div><div class="stack">'+act('dailyGo','데일리 레이스')+'</div>')
}
function duel(){
 resetDemo();menuTime=1;
 const name=guest?ghost.label:ghost.bot?'봇':'라이벌';
 if(guest){
   demo=make(guestIndex,guest);demo.ghost=null;demo.z+=117;demo.time=.78;demo.craft=finalInvite?3:pref.craft;
 }
 if(!pref.motion)renderer.frame(demo,true,true);
 const bestLine=guest&&finalInvite?'레벨 '+pad(guestIndex+1)+' · '+stages[guestIndex].course.name+(expert?' · 5 gold rings':astra?' · AI replay':' · 최종 라이벌'):(guest?'레벨 '+pad(guestIndex+1)+' · '+stages[guestIndex].course.name:modes[ghost.difficulty])+' · '+name+' flew '+fmt(ghost.end-(guest?ghost.from:0))+' m.';
 view('duel','<div class="full home duel"><div class="chrome">'+btn('home','솔로 비행','pill','play')+btn('campaign','레벨','pill','flag')+'</div><div class="homebody"><div class="brand"><img src="mark.svg" alt="FLINCH"><div class="strap">리프트 레이서</div></div><div class="duel-details"><h1>목표 <span class="aqua">'+fmt(ghost.score)+'</span></h1><div class="brief">'+bestLine+'</div><div class="hook">'+(expert&&guest?'<strong class="sun">골드 링</strong>을 잡으세요. 페이즈로 2배 점수.':'<span class="aqua">파란 링</span>을 통과하세요. <i>빨간 벽</i>은 피하세요.')+'<br><span id="steerText">'+instructions()+'</span></div></div><div class="deck">'+act('ghost',guest&&finalInvite?name+'와 레이스':'고스트와 레이스')+'</div></div></div>')
}
function start(which,sector=0,replay=false){
 stop();type=which;practicing=sector;
 difficulty=which==='ghost'?ghost.difficulty:which==='daily'?1:pref.diff;
 const seed=which==='ghost'?ghost.seed:which==='daily'?today():replay?race.seed:Math.floor(Math.random()*4294967295);
 race=new Race(seed,difficulty,which==='ghost'?ghost:null,sector);race.craft=pref.craft;race.pov=pref.pov;film=new Rift.Reel(race);best=false;
 prepare(false);
}
function prepare(resume){
 let r=race;
 const startX=helm.cursor;
 if(!resume)helm.reset();
 view('fly','<div class="full cockpit" id="air" aria-label="'+instructions()+'"><div class="chrome"><div><span class="label" id="level"></span><span class="display sectorName" id="sector"></span><div class="hull" id="hull"></div></div><div class="rightScore"><div><div class="label">점수</div><div id="score" class="number">0</div></div>'+circ('camera','camera','카메라 전환')+circ('pause','pause','Pause')+'</div></div><div class="track"><div class="trackbar"><i id="progress"></i>'+(r.splits?r.splits.map(z=>'<b style="left:'+100*(z-r.mission.from)/r.mission.len+'%"></b>').join(''):r.mission?'':splits)+'</div><div class="label"><span id="km"></span><span id="target"></span></div></div><div class="stamp" id="stamp"></div><div id="cue"></div><div class="instruments"><div class="speed"><div class="tiny" id="streak"></div><span class="number" id="speed"></span><span class="label">km/h</span></div><button class="power" data-do="phase" id="power"><span class="label" id="charge"></span><span class="cells" id="cells"></span></button></div></div>');
 helm.anchor(startX);
 intro=resume?.65:r.mission?1.57:1.26;movement=0;headUntil=0;why='';startEmitted=false;previous=performance.now();
 engine();synth.tone(62,427,0,.8,.18,'triangle',.69);synth.tone(390,1100,0,1.17,.25,'wind',.99);paintHUD();
}
function paintHUD(){
 let r=race,k=r.sector;
 const set=(id,msg)=>{let e=$(id);if(e.textContent!==String(msg))e.textContent=msg};
 const s=r.mission;set('level',s?'레벨 '+pad(s.i+1)+' / '+pad(stages.length):pad(k+1)+' / '+pad(count)+' · '+modes[difficulty]);set('sector',featureName(r));set('score',fmt(r.pts));
 set('km',km(courseDist(r))+(s?' / '+km(s.len):''));
 if(s&&type!=='invitation'){
  let [val,need,word]=goal(r);
  set('target',s.kind==='rival'?s.goal+' '+fmt(r.pacer.score):(s.kind==='rings'?'Rings':s.kind==='chain'?'Streak':'Phase')+' '+val+(val>=need?' ✓':' / '+need));
 }else set('target',r.ghost?(type==='invitation'&&finalInvite?r.ghost.label+' ':r.ghost.bot?'BOT ':'라이벌 ')+fmt(r.ghost.score):km(finish).toUpperCase());
 const g=r.list[r.i];
 $('progress').style.transform='scaleX('+courseDist(r)/(s?.len||finish)+')';
 if(s)Rift.chart?.(r,$('progress'));
 if($('hull').dataset.lives!=r.hull){$('hull').dataset.lives=r.hull;$('hull').innerHTML=Array.from({length:r.maxHull},(_,i)=>'<span class="'+(i<r.hull?'on'+(r.hull===1?' danger':''):'')+'"></span>').join('')}
 set('speed',Math.round(r.velocity*3.6));set('streak',r.combo>1?r.combo+' STREAK · ×'+Math.min(5,1+Math.floor(r.combo/4)):'Velocity');
 const ready=r.charge===3,boost=r.warp>0,mode=boost?'active':ready?'ready':'';
 set('charge',boost?'페이즈 '+r.warp.toFixed(1)+' s':ready?phone()?'Tap to phase':'페이즈 · 스페이스':'페이즈 '+r.charge+' / 3');
 $('power').className='파워 '+mode;
 $('power').setAttribute('aria-disabled', String(!ready||boost));
 if($('cells').dataset.n!=r.charge){$('cells').dataset.n=r.charge;$('cells').innerHTML=[0,1,2].map(j=>'<i class="'+(j<r.charge?'charged':'')+'"></i>').join('')}
 let message=intro>0?'<span class="aqua">'+(r.time>0?'계속하기':s?s.name:'준비')+'</span><small>'+(type==='invitation'?fmt(r.ghost.score)+' 점 격파':s&&s.i>0?stepHint(s):instructionLine())+'</small>':r.newSector>0?'<span class="aqua">'+worlds[k]+'</span><small>목숨 +1 · +1,000</small>':headUntil>r.time?why:'';
 let key=message;if($('stamp').dataset.content!==key){$('stamp').innerHTML=message;$('stamp').dataset.content=key}
 let hint=r.time<2.5?steerHint():r.time<4.62?'Blue rings score. Red walls hurt.':ready&&r.time<9?(phone()?'Tap Phase to smash through walls':'스페이스로 벽 돌파'):r.time<6.3&&r.charge?'링 3개로 페이즈 충전':'';
 if(type==='invitation')hint=r.time<3.6?steerHint():'';
 else if(s&&s.i>0)hint=r.time<3.6?stepHint(s):ready&&s.kind==='phase'?(phone()?'Tap Phase now':'스페이스로 페이즈 발동'):'';
 if(intro<=0&&r.time<2.65&&!helm.finger?.drag)hint=steerHint();
 if(ready&&r.time>=3.6&&r.time<8.2&&(r.phaseUses===0||s?.kind==='rival'||type==='invitation')){
   hint=phone()?'Tap Phase for 2× ring points':'스페이스로 링 점수 2배';
 }
 if(boost&&s)hint='페이즈 · 2배 점수';
 if(r.splits){
   const mark=r.splits.findIndex(z=>r.z>=z&&r.z-z<r.velocity*.95);
   if(mark>=0)hint=mark?'최종 스프린트':'섹터 2/3';
 }
 const fork=g?.gold!==undefined&&intro<=0;
 if(fork)hint='골드 +1,000 · 페이즈 완충';
 $('cue').classList.toggle('fork',fork);
 set('cue',intro>0?'':hint)
}
function message(e){
 if(e.type==='split'){soundEvent(e);return}
 const score=e.type==='pass'||e.type==='gold';
 let color=e.type==='gold'?'#ffda62':e.type==='hit'?'#ff704f':e.type==='warp'?'#e3a1ff':'#81fff8';
 why='<span style="color:'+color+'">'+(score?'+'+fmt(e.value):e.msg)+'</span>'+(score?'<small>'+e.msg+'</small>':'');
 headUntil=race.time+(e.type==='hit'?.51:.36);soundEvent(e)
}
function pause(){
 if(phase!=='fly')return;
 stop();sheet('pause',tag(featureName(race)+' · '+km(courseDist(race)))+'<h1>Paused</h1><p class="lead">'+instructions()+' Fly through blue rings. Use Phase to pass through walls.</p><div class="stack">'+act('resume','Resume')+btn('again','Restart','flat','retry')+btn('home','메뉴로 나가기')+'</div>','resume')
}
function finishRace(){
 let r=race;
 stop();synth.finish(r.won);if(r.mission){finishMission();return}
 pref.open=Math.max(pref.open,r.sector);
 if(!r.practice){
  pref.races++;pref.far=Math.max(pref.far,r.z);pref.combo=Math.max(pref.combo,r.best);
  best=r.pts>pref.best[difficulty];pref.best[difficulty]=Math.max(pref.best[difficulty],r.pts);
  if(r.won)pref.clears++;
  if(type==='daily'){if(pref.day!==r.seed){pref.daily=0;pref.day=r.seed}pref.daily=Math.max(pref.daily,r.pts)}
 }
 save();results()
}
function results(){
 if(race.mission){missionResults();return}
 const r=race,g=r.ghost,beats=g&&r.pts>g.score;
 let headline=g?beats?'라이벌 격파':r.pts===g.score?'동률':'고스트 승리':r.won?'탈출 성공':best?'새 기록':'비행 종료';
 let note=g?'라이벌 점수 &nbsp; '+fmt(g.score):r.won?'전체 '+count+' 월드 클리어':r.practice?'연습 비행':modes[r.difficulty]+' · '+worlds[r.sector];
 let body=tag(note)+'<h2>'+headline+'</h2><div class="big aqua">'+fmt(r.pts)+'</div><div class="grid">'+stat('Distance',km(r.z))+stat('Rings',r.rings)+stat('Streak',r.best)+'</div><div class="tiny">'+r.time.toFixed(1)+' s &nbsp; · &nbsp; '+Math.round(r.velocity*3.6)+' km/h &nbsp; · &nbsp; '+r.near+' close calls</div>';
 body+='<p class="lead">'+(beats?'You beat the ghost. Send your own flight to a friend.':r.won?'You cleared the final gate. Send your ghost to the next pilot.':r.rings<3?'Aim the nose through the blue opening. Stay clear of red barriers.':'링 3개를 통과해 페이즈를 발동하면 벽을 뚫을 수 있습니다.')+'</p>';
 body+='<div class="stack">'+act('again','다시 레이스','retry')+(!r.practice?act('share','내 고스트 공유','share','secondary'):'')+'<div class="row endlinks">'+btn('film','Replay','flat','play')+btn('sectors','Worlds','flat','flag')+btn('home','Home')+'</div></div>';
 sheet('result',body)
}
function share(){
 const link=location.origin+location.pathname+'?'+(race.mission?'level='+(race.mission.i+1)+'&':'')+'race='+encode(race);
 const post='FLINCH에서 '+fmt(race.pts)+'점을 냈어요'+(race.mission?' · 레벨 '+(race.mission.i+1):'')+' · 비행 거리 '+km(courseDist(race))+'. 이길 수 있겠어요? 이 링크를 열면 제 고스트와 같은 코스에서 달립니다.';
 const url='https://x.com/intent/tweet?text='+encodeURIComponent(post)+'&url='+encodeURIComponent(link);
 sheet('share',tag((race.mission?'레벨 '+pad(race.mission.i+1):modes[race.difficulty])+' · '+fmt(race.pts)+' 점')+'<h1>내 고스트와 레이스</h1><p class="lead">이 링크를 연 누구나 같은 코스에서 당신의 비행과 레이스할 수 있습니다.</p><input aria-label="Flight link" id="link" value="'+link+'" readonly><div class="stack">'+act('copy','레이스 링크 복사','copy')+'<a class="action secondary" href="'+url+'" rel="noopener noreferrer" target="_blank">X에 글 쓰기 ↗</a>'+act('film','다시 보기 · 저장','play','secondary')+'<div class="row">'+(navigator.share?btn('native','Share','flat','share'):'')+btn('results','점수로 돌아가기')+'</div></div>','results')
}
function toggleCamera(){
 if(phase==='theater'){if(!film.recording)film.switch();return}
 if(phase!=='fly')return;
 race.pov=pref.pov=!race.pov;save()
}
function cinema(){
 view('theater','');
 film.open(hud,renderer,results,notice,!pref.motion)
}
async function copy(native,progressLink=false){
 let input=$('link'),url=input.value;
 try{if(native)await navigator.share(progressLink?{title:'FLINCH · My progress',url:input.value}:{title:'FLINCH',text:'I made it '+km(courseDist(race))+' in FLINCH and scored '+fmt(race.pts)+'. Race my ghost!',url});else{await navigator.clipboard.writeText(url);notice(progressLink?'Progress link copied':'레이스 링크 복사됨')}}catch(e){if(e.name==='AbortError')return;input.focus();input.select();try{if(document.execCommand('copy'))return notice('레이스 링크 복사됨')}catch{}notice('링크를 선택해 복사하세요')}
}
const actions={sensitivity(){pref.sensitivity=pref.sensitivity===1?1.32:pref.sensitivity===1.32?.77:1;save();settings()},campaign,transfer,mergeSave,goldDuel(){location.assign('?gold')},copySave:()=>copy(false,true),shareSave:()=>copy(true,true),challenge(){location.assign('?astra')},quick,hangar,camera:toggleCamera,film:cinema,bot(){guest=null;ghost=Rift.rival();duel()},home,settings,help,records,sectors,daily,pause,share,results,resume:()=>prepare(true),run:()=>start('run'),dailyGo:()=>start('daily'),ghost:()=>guest?launch(guestIndex,guest):start('ghost'),again:()=>race.mission?launch(race.mission.i,type==='invitation'?guest:null):start(type,practicing,true),native:()=>copy(true),copy:()=>copy(false),
 phase(){if(!race.activate()&&race.warp<=0)notice('Charge Phase with 3 blue rings or 1 gold')},
 sound(){pref.sound=!pref.sound;save();home();if(pref.sound)synth.click()},
 async full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();settings()}catch{notice('여기서는 전체 화면을 쓸 수 없습니다')}},
 reload(){location.reload()}
};
hud.addEventListener('click',e=>{
 if(e.target.closest('[aria-disabled=true]'))return;
 let el=e.target.closest('[data-do]');if(!el||el.disabled)return;
 let a=el.dataset.do;if(a!=='sound'&&a!=='pause'&&a!=='phase')synth.click();
 if(a.startsWith('go-')){launch(+a.slice(3));return}
 if(a.startsWith('brief-')){brief(+a.slice(6));return}
 if(a.startsWith('pick-')){let x=+a.slice(5);if(fleet[x].at<=unlocked()){pref.craft=x;save();hangar()}return}
 if(a.startsWith('mode')){pref.diff=+a.at(-1);save();quick();notice(['Sprint · 5 lives · 454 km/h start','인페르노 · 목숨 4개 · 558 km/h 시작','싱귤래리티 · 목숨 3개 · 667 km/h 시작'][pref.diff])}
 else if(a.startsWith('sector'))start('run',+a.slice(6));
 else if(a.startsWith('opt-')){let k=a.slice(4);pref[k]=!pref[k];save();settings()}
 else actions[a]?.();
});
let shut=false,missing=false;
const helm=new Rift.Helm();
const instructionLine=()=>desktop()?'밀어서 조종 · 클릭 불필요':'아무 곳이나 드래그해서 조종';
function chooseLane(n){
 if(!race||phase!=='fly')return;
 helm.keyboard(race,n);movement=race.time
}
function resetFinger(){
 helm.finger=null;helm.anchor();
 keys.clear()
}
function onDeck(e){
 helm.anchor(e.pointerType==='mouse'?e.clientX:null);
 if(phase!=='fly'||shut||e.button>0)return;
 const b=e.target.closest('button');
 if(b&&(b.id!=='power'||race.charge===3&&race.warp<=0))return;
 if(!helm.begin(race,e.pointerId,e.clientX,e.clientY,innerWidth,innerHeight,!pref.motion,pref.sensitivity))return;
 keys.clear();
 try{$('air').setPointerCapture(e.pointerId)}catch{}
 if(e.cancelable)e.preventDefault();
 if(synth.a?.state==='suspended'&&pref.sound)synth.wake()
}
function onDrag(e){
 if(e.pointerType==='mouse'&&!helm.finger){
   if(phase!=='fly'||shut||e.buttons||e.target.closest('button')||keys.size){
     helm.anchor(e.clientX);return
   }
   helm.glide(race,e.clientX,innerWidth,innerHeight,e.timeStamp,pref.sensitivity);
   return
 }
 if(phase!=='fly'||helm.finger?.id!==e.pointerId)return;
 helm.move(race,e.pointerId,e.clientX,e.clientY);
 if(e.cancelable)e.preventDefault()
}
function onSwipe(e){
 if(phase!=='fly'||shut||e.ctrlKey||e.metaKey||e.altKey||!e.deltaX)return;
 if(e.cancelable)e.preventDefault();
 if(Math.abs(e.deltaX)<Math.abs(e.deltaY)||keys.size||helm.finger)return;
 // With natural scrolling the wheel delta goes against the fingers.
 const natural=e.webkitDirectionInvertedFromDevice??/Mac|iPhone|iPad/.test(navigator.platform);
 const direction=natural!==!!pref.reverseSwipe?-1:1;
 const unit=e.deltaMode===1?16:e.deltaMode===2?Rift.thumbTravel(innerWidth,innerHeight):1;
 helm.swipe(race,direction*unit*e.deltaX,innerWidth,innerHeight,e.timeStamp,pref.sensitivity)
}
hud.addEventListener('wheel',onSwipe,{passive:false});
hud.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')helm.anchor()});
hud.addEventListener('pointerdown',onDeck,{passive:false});
hud.addEventListener('pointermove',onDrag,{passive:false});
for(const k of ['pointerup','pointercancel','lostpointercapture'])hud.addEventListener(k,e=>{
 if(phase==='fly')helm.end(race,e.pointerId,e.clientX,e.clientY,k!=='pointerup');
 if(e.pointerType==='mouse'&&k!=='lostpointercapture')helm.anchor(k==='pointerup'?e.clientX:null)
});
hud.addEventListener('contextmenu',e=>{if(phase==='fly')e.preventDefault()});
hud.addEventListener('touchmove',e=>{if(phase==='fly'&&e.cancelable)e.preventDefault()},{passive:false});

document.addEventListener('keydown',e=>{
 if(e.repeat||(e.target.tagName==='INPUT'&&phase!=='theater'))return;
 const k=e.code;
 if(k==='KeyC'){toggleCamera();return}
 if(phase==='theater'){
   if(k==='Escape')film.close();
   else if(k==='Space'){e.preventDefault();if(!film.recording)film.play(!film.playing)}
   return
 }
 if(k==='Escape'||k==='KeyP'){if(phase==='duel'||phase==='receive')home();else if(phase==='fly')pause();else if(phase==='pause')prepare(true);else if(phase==='campaign')home();else hud.querySelector('.exit button')?.click();return}
 if(phase==='fly'){
   if(k==='Space'||k==='ArrowUp'||k==='KeyW'){e.preventDefault();actions.phase();return}
   if(/^Digit[123]$/.test(k)){e.preventDefault();chooseLane(Number(k.slice(-1))-2);return}
   let direction=['KeyA','ArrowLeft'].includes(k)?-1:['KeyD','ArrowRight'].includes(k)?1:0;
   if(direction){e.preventDefault();keys.add(k);chooseLane(clamp(Math.round(race.target/4.9)+direction,-1,1))}
 }else if((k==='Space'||k==='Enter')&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A'){e.preventDefault();hud.querySelector('.action')?.click()}
});
document.addEventListener('keyup',e=>keys.delete(e.code));
// Mobile browser chrome can blur a game during a perfectly normal gesture.
// Only an explicit pause should ever open the pause sheet. Hidden pages freeze.
function freeze(){
 resetFinger();shut=true;
 if(synth.a?.state==='running')synth.a.suspend().catch(()=>{})
}
function thaw(){
 if(document.hidden||missing)return;
 previous=performance.now();shut=false;
 if(pref.sound&&synth.a)synth.a.resume().catch(()=>{})
}
addEventListener('blur',resetFinger);
addEventListener('pagehide',freeze);addEventListener('pageshow',thaw);
document.addEventListener('visibilitychange',()=>document.hidden?freeze():thaw());
function resize(){
 if(helm.finger&&helm.finger.width!==innerWidth)resetFinger();
 if($('steerText'))$('steerText').textContent=instructions();
 if(!renderer)return;let w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),m=w*h;
 let a=Math.min(2,devicePixelRatio||1,Math.sqrt((renderer.lens.gl?1980000*quality:647000)/m));
 let b=Math.min(2,devicePixelRatio||1,Math.sqrt((renderer.lens.gl?2170000*quality:890000)/m));
 for(let [canvas,scale] of [[bg,a],[fx,b]]){
   if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale);
   if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale);
 }
 waitResize=true
}
// Browsers can emit resize without changing the horizontal playing area.
// Keep the last pointer position so the very next turn still registers.
let steeringWidth=innerWidth;
addEventListener('resize',()=>{
 if(steeringWidth!==innerWidth){steeringWidth=innerWidth;helm.anchor()}
 resize()
});
bg.addEventListener('webglcontextlost',e=>{e.preventDefault();missing=true;freeze()});
bg.addEventListener('webglcontextrestored',()=>{renderer=new Velocity(bg,fx,images);resize();missing=false;thaw()});
let crash=0;
function tick(t){
 requestAnimationFrame(tick);if(!renderer||document.hidden||shut)return;
 if(phase==='theater'){film.step(t,waitResize);waitResize=false;previous=t;return}
 let gap=t-previous;
 if(phase!=='fly'&&phase!=='landing'&&!waitResize&&((phase!=='home'&&phase!=='duel')||gap<36||!pref.motion))return;
 let dt=clamp(gap/1000,0,.079);previous=t;waitResize=false;
 if(phase==='fly'){
  // Give every device the same scene. Adapt pixel density only under sustained load.
  badFrames=clamp(badFrames+(gap>30&&gap<150?1:gap<22?-.52:0),-80,25);
  if(quality>.48&&badFrames>=25){quality=+(quality-.18).toFixed(2);badFrames=0;resize()}
  else if(quality<1&&badFrames<=-80){quality=+(quality+.18).toFixed(2);badFrames=0;resize()}
  if(intro>0){
    intro=Math.max(0,intro-dt);
    race.x+=(race.target-race.x)*(1-Math.exp(-dt*17));
  }
  else{
   if(!startEmitted){startEmitted=true;synth.tone(139,43,0,.41,.53);synth.tone(600,2900,0,.7,.43,'wind',.41)}
   let left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD');
   if((left||right)&&race.time-movement>.32)helm.keyboard(race,Number(right)-Number(left));
   helm.apply(race);
   let n=Math.ceil(dt*120);
   for(let i=0;i<n;i++)race.step(dt/n);
   scoreSound(race);race.events.splice(0).forEach(message);
   if(!race.mission&&!practicing&&race.sector>pref.open){pref.open=race.sector;save()}
  }
  paintHUD();
  renderer.frame(race,false,!pref.motion,true);
  if(intro<=0)film.capture(race);
  if(race.over){phase='landing';crash=.63}
 }else if(phase==='landing'){
  crash-=dt;race.time+=dt;race.hit=Math.max(0,race.hit-dt*.74);renderer.frame(race,false,!pref.motion);
  if(crash<=0)finishRace()
 }else if(phase==='home'||phase==='duel'||phase==='loading'){
   let d=demo;
   if(pref.motion){
    menuTime+=dt;
    if(menuTime>8.9&&phase==='duel'&&guest){
      d=demo=make(guestIndex,guest);d.ghost=null;d.z+=117;d.time=.78;d.craft=finalInvite?3:pref.craft;menuTime=0;
    }else if(menuTime>8.9){
      let j=((d.tourIndex||0)+1)%chapters.length,k=chapters[j][0];d=demo=new Race(11119,0,null,k);d.course=chapters[j][1];d.craft=pref.craft;d.tourIndex=j;d.z+=111;d.time=.9;menuTime=0;
    }
    d.step(dt*.68,0,true);d.events.length=0;
    if(d.over||d.z>finish-2){resetDemo();d=demo}
   }
   renderer.frame(d,true,!pref.motion);
   if(pref.motion){
    const fade=Math.max(0,1-Math.min(menuTime,8.9-menuTime)/.29);
    if(fade>0){let c=fx.getContext('2d');c.save();c.resetTransform();c.fillStyle='rgba(1,6,14,'+fade+')';c.fillRect(0,0,fx.width,fx.height);c.restore()}
   }
   if($('preview'))$('preview').textContent=featureName(d)
 }else if(race)renderer.frame(race,false,true);
 else renderer.frame(demo,true,true)
}
async function load(){
 const fetchArt=k=>new Promise((yes,no)=>{let im=new Image();im.onload=()=>{images[k]=im;$('load').value++;yes()};im.onerror=no;im.src=(k===21?'wing':k)+'.webp'});
 $('load').max=Rift.art.length;await Promise.all(Rift.art.map(fetchArt));
 renderer=new Velocity(bg,fx,images);resize();resetDemo();menuTime=1;previous=performance.now();
 renderer.frame(demo,true,!pref.motion);
 if(incoming)receive();else if(ghost)duel();else if(query.has('routes'))sectors();else if(query.has('campaign'))campaign();else if(query.has('quick'))quick();else if(query.has('hangar'))hangar();else if(stages[guestIndex])brief(guestIndex);else home();requestAnimationFrame(tick)
}
load().catch(err=>{console.error(err);sheet('error',tag('발사 중단')+'<h2>코스를 불러오지 못했습니다</h2><p class="lead">연결을 확인하고 다시 시도하세요.</p>'+act('reload','다시 시도','retry'),'')});
})();
