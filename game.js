(()=>{
'use strict';
const {Stage,names,places,worlds,score,grade,arena}=FX;
const {Run,encode,decode,badgeList,modes,points,records,dateSeed}=Rules;
const $=id=>document.getElementById(id),ui=$('ui'),bg=$('world'),topLayer=$('effects'),images={};
const symbols={
 play:'<path d="M6 3 21 12 6 21Z" fill="currentColor"/>',
 volume:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 muted:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6"/>',
 settings:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 trophy:'<path d="M6 3h12v6a6 6 0 1 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/>',
 medal:'<circle cx="12" cy="15" r="6"/><path d="M9 9 5 3h5l2 3 2-3h5l-4 6"/>',
 sword:'<path d="m3 16 4 5M3 21l6-6M15 9l6-6v4l-4 4M3 3v4l14 14M3 3l18 18m0-5-5 5"/>',
 flag:'<path d="M4 21V4q4-3 8 0t8-1v11q-4 3-8 1t-8 0"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5 3 3 5-5"/>',
 endless:'<path d="M12 12C9 8 8 7 6 7a5 5 0 1 0 0 10c4 0 8-10 12-10a5 5 0 1 1 0 10c-2 0-3-1-6-5Z"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 rotate:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 10 7-4m0 12-7-4"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
 star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
 heart:'<path d="M12 21S2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-10 13-10 13Z"/>',
 flash:'<path d="M13 2 4 14h6l-1 8 11-13h-7Z"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m4 19 5-5 3 3 5-6 4 5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
 music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+symbols[k]+'</svg>';
const btn=(action,label,style='plain',ic='',aria='')=>'<button type="button" data-act="'+action+'" class="'+style+'"'+(aria?' aria-label="'+aria+'"':'')+'>'+(ic?icon(ic):'')+label+'</button>';
const circle=(act,ic,label)=>btn(act,'','circle',ic,label);
const fmt=n=>n.toLocaleString('en-US'), stars=n=>'<span class="stars">'+[1,2,3].map(i=>'<span class="'+(i<=n?'starred':'')+'">'+icon('star')+'</span>').join('')+'</span>';
const media=matchMedia('(prefers-reduced-motion: reduce)');
const storage='flinch_3d_v3';
let stats={...records,world:[null,null,null,null],shake:!media.matches};
try{let old=JSON.parse(localStorage.getItem(storage));if(old?.v===3&&old?.world?.length===4)Object.assign(stats,old)}catch{}
function save(){try{localStorage.setItem(storage,JSON.stringify(stats))}catch{}}
const sound=new FlinchAudio(stats),offline=!/^https?:$/.test(location.protocol);
let stage=null,screen='loading',run=null,round=null,start=0,entered=0,at=0,elapsed=0,res=null,seed,previous='',last=0,pointerX=0,pointerY=0,px=0,py=0,timeout=0,seq=0,painted=false,pausedFrom=null;
let ghost=decode(new URLSearchParams(location.search).get('d')),inside=!!ghost;
let challengeData='',cardStatus='',filesReady,low=0;
const markFile=()=>window.FlinchAssets?.['mark.svg']||'mark.svg';
const path=k=>window.FlinchAssets?.[k+'.webp']||k+'.webp';
function read(key){
  if(images[key])return Promise.resolve(images[key]);
  return new Promise((yes,no)=>{let img=new Image();img.onload=()=>{images[key]=img;yes(img)};img.onerror=()=>no(Error('art'));img.src=key==='mark'?markFile():path(key)});
}
function resize(){
  if(!stage)return;let w=innerWidth||1,h=innerHeight||1,limit=stage.r.gl?(low?1100000:2220000):353000;
  let d=Math.min(devicePixelRatio||1,2,Math.sqrt(limit/(w*h))),over=Math.min(devicePixelRatio||1,2,Math.sqrt(2100000/(w*h)));
  bg.width=Math.round(w*d);bg.height=Math.round(h*d);topLayer.width=Math.round(w*over);topLayer.height=Math.round(h*over);painted=false;
}
function toast(msg){$('toast').textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',2500)}
function set(view,html){
  screen=view;painted=false;ui.innerHTML=html;ui.scrollTop=0;
  if(!['ready','flying','response'].includes(screen)){$('toast').textContent='';document.title='FLINCH • How close can you get?'}
}
function sheet(view,body,back='home'){
  set(view,(back?'<div class="exit">'+circle(back,'close','Close')+'</div>':'')+'<div class="view sheet"><section class="panel">'+body+'</section></div>');
}
function home(){
  seq++;run=null;round=null;sound.clear();inside=false;
  if(ghost&&!offline)try{history.replaceState(null,'',location.pathname)}catch{}
  set('home','<div class="view home"><div class="top">'+btn('stats',stats.fast?'최고 '+stats.fast+' ms':'기록','record','trophy')+'<div class="row">'+circle('audio',stats.sound?'volume':'muted',stats.sound?'음소거':'사운드 켜기')+circle('settings','settings','게임 설정')+'</div></div><img class="logo" alt="FLINCH" src="'+markFile()+'"><p class="hook">충돌 직전에 탭하세요.<br>더 가까울수록 점수가 높아집니다.</p>'+btn('rush','지금 플레이','major','play')+'<nav class="modes" aria-label="게임 모드">'+btn('map','캠페인','','flag')+btn('daily','데일리 5라운드','','calendar')+btn('endless','엔들리스','','endless')+'</nav></div>');
}
function settings(){
  const toggle=(k,label,ic)=>'<button data-act="opt-'+k+'" class="switch" aria-pressed="'+!!stats[k]+'">'+icon(ic)+'<span>'+label+'</span><i></i></button>';
  sheet('settings','<h1>설정</h1><div class="block">'+toggle('sound','사운드','volume')+toggle('music','음악','music')+toggle('shake','카메라 움직임','flash')+('vibrate' in navigator?toggle('vibrate','진동','heart'):'')+(document.fullscreenEnabled?btn('full',document.fullscreenElement?'전체 화면 종료':'전체 화면','switch','full'):'')+'</div><p class="lead">충돌까지 마지막 500밀리초에 아무 곳이나 탭하거나 스페이스를 누르세요. 0에 가까울수록 고득점. Esc로 일시정지.</p>'+btn('code','듀얼 코드 입력','plain','sword')+'<div>'+btn('home','완료','major')+'</div>');
}
function statsPage(){
  function stat(a,b){return '<div><div class="micro">'+a+'</div><div class="title">'+b+'</div></div>'}
  sheet('stats','<div class="eyebrow">'+icon('trophy')+'개인 기록</div><h1>'+fmt(stats.dodges)+' 회피</h1><div class="statrow">'+stat('최근접',stats.fast?stats.fast+' ms':'—')+stat('퀵 플레이',fmt(stats.rush))+stat('엔들리스',fmt(stats.endless))+'</div><div class="block">'+badgeList.map(([name,sub,pred])=>'<div class="award '+(pred(stats)?'green':'subtle')+'">'+icon(pred(stats)?'medal':'lock')+'<span>'+name+'<small>'+sub+'</small></span></div>').join('')+'</div><div class="micro">'+stats.runs+'회 플레이 · 듀얼 '+stats.duels+'승 · 이 기기에 저장됨</div>'+btn('code','듀얼 코드 입력','plain','sword'));
}
function campaign(){
  run=null;round=null;
  let complete=stats.world.every(Boolean),progress=stats.world.filter(Boolean).length;
  let body='<div class="eyebrow">캠페인 · '+progress+' / 4개 아레나</div><h1>'+(complete?'월드 챔피언':'아레나 선택')+'</h1><p class="lead">5개를 연속으로 피하거나 목숨을 써서 재시도하세요.<br>보스를 클리어하면 다음 아레나가 열립니다.</p>';
  places.forEach((name,i)=>{
    let lock=i>progress,s=stats.world[i];
    body+='<button class="battle '+(i===progress?'chosen':'')+'" style="--image:url('+path(worlds[i])+')" data-act="world-'+i+'" '+(lock?'disabled':'')+'><span class="name"><span class="micro">0'+(i+1)+' &nbsp; '+(lock?'잠김':s?fmt(s.total)+' 점':'목숨 3개')+'</span><span class="title">'+name+'</span></span><img class="boss" alt="" src="'+path(i*5+4)+'">'+(lock?icon('lock'):s?stars(s.stars):icon('play'))+'</button>';
  });
  body+='<button class="battle" style="--image:url('+path('hero')+')" data-act="gauntlet" '+(!complete?'disabled':'')+'><span class="name"><span class="micro">'+(complete?'최고 '+stats.gauntlet+' / 21':'4개 아레나 모두 클리어')+'</span><span class="title">Gauntlet</span></span>'+icon(complete?'flash':'lock')+'</button><div class="micro" style="margin-top:16px">4,000점, 노미스로 별 3개 획득</div>';
  sheet('map',body);
}
function info(mode){
  let d=mode==='daily',g=mode==='gauntlet',title=g?'One life':d?'데일리 5라운드':'Endless',sub=d?'모두 같은 5라운드 · 00:00 UTC에 초기화':g?'최종 도전':'Survival';
  let best=d?(stats.date===dateSeed()?stats.daily:0):stats[mode];
  sheet('info','<div class="eyebrow">'+icon(d?'calendar':g?'flash':'endless')+sub+'</div><h1>'+title+'</h1><p class="lead">'+(g?'21개 조우를 순서대로 상대하세요. 한 번 놓치면 끝납니다.':d?'5개를 모두 피하고 점수를 공유하세요. 오늘의 최고 기록이 반영됩니다.':'목숨 3개. 회피할 때마다 최고 속도에 가까워집니다. 얼마나 오래 버틸 수 있나요?')+'</p><p class="green">충돌까지 마지막 500ms에 탭하세요.</p><div class="block micro">최고 &nbsp; '+fmt(best)+(d?' 점':' 회피')+'</div>'+btn('start-'+mode,(g?'건틀릿':title)+' 플레이','major','play'),g?'map':'home');
}
function duel(){
  run=null;round=null;inside=true;
  sheet('duel','<div class="eyebrow">'+icon('sword')+'도전장이 도착했습니다</div><h1>목표 '+fmt(points(ghost.results))+'</h1><div class="duellist">'+ghost.list.map(a=>'<img src="'+path(a.id)+'" alt="'+names[a.id]+'">').join('')+'</div><p class="lead">같은 5라운드, 같은 속도.<br>충돌 직전 마지막 0.5초에 탭하세요.<br>늦게 탭할수록 고득점.</p>'+btn('start-duel','듀얼 수락','major','play')+'<div>'+btn('home','혼자 플레이')+'</div>');
}
async function begin(mode,level=0){
  const n=++seq;sound.wake();
  try{
    if(!filesReady){set('loading','<div class="loading"><img class="logo" alt="FLINCH" src="'+markFile()+'"><p>아레나를 준비하는 중…</p></div>');await loaded}
    if(n!==seq)return;
    seed=mode==='daily'?dateSeed():Math.floor(Math.random()*4294967295);
    run=new Run(mode,seed,level,mode==='duel'?ghost:null);
    next();
  }catch(e){loadError()}
}
function next(){
  round=run.round;res=null;at=0;elapsed=0;
  stage.r.prep(worlds[arena(round.id)]);stage.r.prep(round.id);
  let head=run.mode==='endless'?'회피 '+(run.dodges+1):modes[run.mode]+' &nbsp; '+(run.index+1)+' / '+run.list.length;
  let life=run.hearts?'<div class="hearts">'+Array.from({length:run.mode==='gauntlet'?1:3},(_,i)=>'<span class="'+(run.hearts<=i?'lost':'')+'">'+icon('heart')+'</span>').join('')+'</div>':'';
  let label=run.mode==='story'&&run.index===4?'Boss':run.attempt?'Ready':'준비';
  let hint=run.mode==='duel'?'라이벌 '+(score(run.ghost.results[run.index])?run.ghost.results[run.index]+' ms':'miss'):'Impact';
  set('ready','<div id="field" class="view field" role="button" tabindex="0" aria-label="Tap in the last 500 milliseconds before impact"><div class="hud"><div class="hud-left"><div class="caps">'+head+'</div><div class="title">'+names[round.id]+(run.mode==='story'&&run.index===4?'<em>BOSS</em>':'')+'</div>'+life+'</div><div class="hud-right"><div><div class="micro">점수</div><b id="value" class="score">'+fmt(run.total)+'</b></div>'+circle('pause','pause','Pause')+'</div></div><div class="ready title" id="ready">'+label+'</div><div class="gauge" id="gauge"><div class="call" id="call">Tap in the last 500 ms</div><div><span class="digits" id="digits">'+round.dur+'</span><span class="unit">ms</span></div><div class="meter"><b></b><i style="width:'+(50000/round.dur)+'%"></i><b class="remain" id="remain" style="transform:scaleX(0)"></b></div><div class="labels"><span class="green">탭 존</span><span>'+hint+'</span></div></div></div>');
  entered=performance.now();start=entered+(run.attempt?745:1360);document.title=names[round.id]+' • FLINCH';
}
function launch(t){
  screen='flying';$('ready').remove();start=t;sound.start(round.id,round.dur);
}
function resolve(ms){
  if(screen!=='flying')return;
  res=run.resolve(ms);screen='response';at=performance.now();elapsed=round.dur-ms;
  sound.result(res.ok,ms,round.sign);
  let word=grade(ms),info=res.ok?'+'+fmt(res.earned)+' 점':ms>500?'초록을 기다리세요':'0이 되기 전에 탭';
  if(res.retry)info+=' · '+run.hearts+(run.hearts===1?' life':' 목숨')+' 남음';
  if(run.mode==='duel'){
    let dif=run.total-points(ghost.results.slice(0,run.index));info+=' · '+(dif>0?'Ahead by '+dif:dif<0?'Behind by '+(-dif):'Tied');
  }else if(res.ok&&run.streak>1)info+=' · '+run.streak+' streak';
  $('field').classList.remove('go');$('value').textContent=fmt(run.total);$('gauge').remove();
  $('field').insertAdjacentHTML('beforeend','<div aria-live="polite" class="result"><strong class="'+(res.ok?'green':'coral')+'">'+word+'</strong><div class="display">'+(ms?ms+' ms':'0 ms')+'</div><div class="delta">'+info+'</div></div>');
}
function tap(t){
  if(screen!=='flying')return;
  let before=round.dur-(t-start);
  if(t<start)return;
  resolve(before<=0?0:Math.max(1,Math.round(before)));
}
function pause(){
  if(!['ready','flying','response'].includes(screen))return;
  pausedFrom=screen;sound.clear();
  sheet('paused','<div class="eyebrow">'+modes[run.mode]+'</div><h1>Paused</h1><p class="lead">'+(pausedFrom==='response'?'탭이 저장되었습니다.':'이 라운드를 다시 시작합니다.')+'</p>'+btn('resume','Resume','major','play')+'<div class="row">'+btn('again','Restart','plain','rotate')+btn('home','런 종료')+'</div>','resume');
}
function resume(){if(pausedFrom==='response'&&run.done)finish();else next()}
function finish(){
  if(screen==='finish')return;
  run.persist(stats);save();sound.finish(run.won&&run.dodges>0);results();
}
function results(){
  let a=run.mode==='story',b=run.mode==='duel',s=run.mode==='endless',g=run.mode==='gauntlet',nextWorld=a&&run.won&&run.level<3;
  let best=run.results.filter(x=>score(x)),fast=best.length?Math.min(...best):0;
  let title=a?(run.won?nextWorld?'아레나 클리어':'챔피언':'목숨 소진'):b?(run.total>points(ghost.results)?'듀얼 승리':run.total===points(ghost.results)?'동률':'라이벌 승리'):s?'런 종료':g?(run.won?'언플린칭':'건틀릿 종료'):run.dodges===5?'완벽한 회피':run.dodges===0?'다시 시도':run.record?'새 기록':'런 완료';
  let body='<div class="eyebrow">'+(a?places[run.level]:modes[run.mode])+(a&&run.won?' &nbsp; '+stars(run.stars):'')+'</div><h2>'+title+'</h2><div class="big display '+(run.dodges?'green':'coral')+'">'+fmt(run.total)+'</div>';
  let row=(x,y)=>'<div><div class="micro">'+x+'</div><div class="title">'+y+'</div></div>';
  body+='<div class="statrow">'+row('Dodges',run.dodges+' / '+run.attempts.length)+row('Closest',fast?fast+' ms':'—')+row(b?'Rival':s||g?'Best':'Streak',b?fmt(points(ghost.results)):s||g?stats[run.mode]:run.bestStreak)+'</div>';
  if(!s&&!g){
    const mark=ms=>ms===0?'Impact':ms>500?'Early':ms+' ms';
    if(b)body+='<div class="summaryrow micro"><span>Round</span><b>You</b><b>Rival</b></div>';
    run.results.forEach((ms,i)=>{let id=run.list[i].id;body+='<div class="summaryrow"><img alt="" src="'+path(id)+'"><span>'+names[id]+'</span><b class="'+(score(ms)?ms<=100?'green':'':'coral')+'">'+mark(ms)+'</b><b class="vs">'+(b?mark(ghost.results[i]):'+'+fmt(score(ms)))+'</b></div>'})
  }
  if(a&&run.won)body+='<p class="hint green">'+(nextWorld?places[run.level+1]:'The 21-round gauntlet')+' 해금</p>';
  else if(run.newBadges.length)body+='<p class="hint green">'+icon('medal')+' '+run.newBadges.join(' · ')+'</p>';
  else if(!run.dodges)body+='<p class="hint">타이머가 초록색으로 변하면, 0이 되기 전에 탭하세요.</p>';
  challengeData=encode(run.list,run.results);
  body+='<div class="actions">'+(nextWorld?btn('world-'+(run.level+1),'다음 아레나','major','play'):a&&run.won?btn('gauntlet','건틀릿 플레이','major','flash'):btn('again',b?'리매치':'다시 플레이','major','rotate'))+(challengeData?btn('share','친구에게 도전','major alt','share'):'')+'<div class="row">'+btn('card','스코어 카드','plain','image')+(a||g?btn('map','아레나','plain','flag'):'')+btn('home','홈')+'</div></div>';
  sheet('finish',body,'home');
}
function share(){
  let link=offline?challengeData:location.origin+location.pathname+'?d='+challengeData;
  let head=offline?'Duel code':'듀얼 링크';
  sheet('share','<div class="eyebrow">목표 '+fmt(run.total)+'</div><h1>'+head+'</h1><p class="lead">'+(offline?'이 코드를 친구에게 보내세요. 친구는 설정의 듀얼 코드 입력에 붙여넣으면 됩니다.':'친구는 같은 5라운드를 플레이하며 당신의 타이밍이 나란히 표시됩니다.')+'</p><input id="link" aria-label="'+head+'" readonly value="'+link+'"><div class="actions">'+btn('copy',(offline?'코드':'링크')+' 복사','major','copy')+(navigator.share?btn('native','도전 공유','major alt','share'):'')+btn('back','결과로 돌아가기')+'</div>','back');
}
function enterCode(){
  sheet('code','<h1>듀얼 플레이</h1><p class="lead">친구의 FLINCH 코드나 링크를 붙여넣으세요.</p><input type="text" autocomplete="off" maxlength="280" placeholder="Duel code" aria-label="Duel code" id="code"><div class="actions">'+btn('accept','듀얼 불러오기','major','play')+'</div>','settings');
}
async function send(act){
  let l=$('link'),value=l.value;
  try{
    if(act==='native'){await navigator.share({title:'FLINCH',text:'FLINCH에서 '+fmt(run.total)+'점. 내 5라운드를 이길 수 있나요? '+(offline?'듀얼 코드 '+value:''),...(offline?{}:{url:value})})}
    else{await navigator.clipboard.writeText(value);toast('Copied')}
  }catch(e){if(e.name==='AbortError')return;l.focus();l.select();try{if(document.execCommand('copy')){toast('Copied');return}}catch{}toast('Select the text to copy it')}
}
async function card(){
  let a=document.createElement('canvas');a.width=1080;a.height=1350;let c=a.getContext('2d');
  c.fillStyle='#020911';c.fillRect(0,0,1080,1350);c.drawImage(images.hero,-160,0,1400,933);
  let g=c.createLinearGradient(0,410,0,865);g.addColorStop(0,'#01081000');g.addColorStop(1,'#020911');c.fillStyle=g;c.fillRect(0,410,1080,540);
  c.drawImage(images.mark,147,564,786,146);
  function word(s,y,n,col='#fff'){c.fillStyle=col;c.font='italic 1000 '+n+'px Arial, sans-serif';c.textAlign='center';c.fillText(s,540,y,1010)}
  word(modes[run.mode].toUpperCase(),802,42);word(fmt(run.total)+' 점',960,153,'#d2ff5e');
  let closest=run.results.filter(x=>score(x));word(run.dodges+' 회피'+(closest.length?'   /   '+Math.min(...closest)+' MS 여유':''),1040,47);
  if(run.results.length===5){run.list.forEach((item,i)=>{let x=170+i*185,im=images[item.id],k=138/Math.max(im.width,im.height);c.drawImage(im,x-im.width*k/2,1145-im.height*k/2,im.width*k,im.height*k)})}
  word('얼마나 아슬아슬하게 피할 수 있나요?',1300,47,'#ff653b');
  try{let l=document.createElement('a');l.download='FLINCH-'+run.total+'.png';l.href=a.toDataURL('image/png');l.click();toast('Score card created')}catch{toast('Image downloads are unavailable in this browser')}
}
const actions={home,settings,rush:()=>begin('rush'),stats:statsPage,map:campaign,code:enterCode,daily:()=>info('daily'),endless:()=>info('endless'),gauntlet:()=>info('gauntlet'),pause,resume,again:()=>begin(run.mode,run.level),back:results,share,copy:()=>send('copy'),native:()=>send('native'),card,
  audio(){stats.sound=!stats.sound;save();home();if(stats.sound)sound.click()},
  async full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();settings()}catch{toast('여기서는 전체 화면을 쓸 수 없습니다')}},
  accept(){let d=decode($('code').value.trim().split('?d=').at(-1));if(d){ghost=d;duel()}else toast('Please check the duel code')},
  reload(){location.reload()}
};
ui.addEventListener('click',ev=>{
  let b=ev.target.closest('[data-act]');if(!b||b.disabled)return;
  let a=b.dataset.act;if(a!=='audio'&&a!=='pause')sound.click();
  if(a.startsWith('opt-')){let k=a.slice(4);stats[k]=!stats[k];if(k==='sound'){sound.clear();sound.click()}save();settings()}
  else if(a.startsWith('start-'))begin(a.slice(6));
  else if(a.startsWith('world-'))begin('story',+a.slice(6));
  else actions[a]?.();
});
function eventTime(e){let now=performance.now();return e.timeStamp>0&&Math.abs(now-e.timeStamp)<250?Math.min(now,e.timeStamp):now}
ui.addEventListener('pointerdown',e=>{if(screen==='flying'&&e.isPrimary&&e.button===0&&!e.target.closest('button')){e.preventDefault();tap(eventTime(e))}});
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.target.tagName==='INPUT'){if(e.code==='Enter'&&screen==='code')actions.accept();else if(e.key==='Escape')$('ui').querySelector('.exit button')?.click();return}
  if(e.code==='Escape'||e.code==='KeyP'){
    if(screen==='paused')resume();else if(['ready','flying','response'].includes(screen))pause();else if(e.code==='Escape')ui.querySelector('.exit button')?.click();return;
  }
  if(e.code==='Space'||e.code==='Enter'){
    if(screen==='flying'&&e.target.tagName!=='BUTTON'){e.preventDefault();tap(eventTime(e))}
    else if(e.target.tagName!=='BUTTON'){let b=ui.querySelector('.major');if(b){e.preventDefault();b.click()}}
  }
});
window.addEventListener('pointermove',e=>{pointerX=e.clientX/innerWidth-.5;pointerY=e.clientY/innerHeight-.5});
window.addEventListener('resize',resize);window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();sound.clear()}});
bg.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});bg.addEventListener('webglcontextrestored',()=>{stage=new Stage(bg,topLayer,images);resize()});
function tick(t){
  requestAnimationFrame(tick);
  if(!stage||document.hidden||screen==='loading')return;
  const playing=['ready','flying','response'].includes(screen);
  if(!playing&&painted&&(!stats.shake||t-last<40))return;
  if(screen==='paused'&&painted)return;
  let gap=t-last;last=t;
  if(playing&&gap>29&&gap<130&&low<12&&++low===12)resize();
  let ms=round?.dur||2000,age=-1;
  if(screen==='ready'&&t>=start)launch(t);
  if(screen==='flying'){
    elapsed=t-start;ms=round.dur-elapsed;
    if(ms<=-40)resolve(0);
    else{
      $('digits').textContent=Math.max(0,Math.ceil(ms));$('remain').style.transform='scaleX('+Math.min(1,elapsed/round.dur)+')';
      $('call').textContent=ms<=500?'지금 탭':ms<=1040?'잠깐…':'마지막 500ms에 탭';$('field').classList.toggle('go',ms>0&&ms<=500);
    }
  }
  if(screen==='response'){
    ms=res.ms;age=Math.max(0,(t-at)/1000);
    if(age>(res.ok?1.16:1.42)){if(run.done)finish();else next();return}
  }
  px+=(pointerX-px)*.057;py+=(pointerY-py)*.057;
  let sceneTime=playing?(elapsed*.001+(age>0?age*.3:0)+round.id*1.17):t*.001;
  stage.render({home:!round,idle:!playing||screen==='ready',id:round?.id??0,time:sceneTime,sign:round?.sign??1,dur:round?.dur,ms,age,ok:res?.ok,calm:!stats.shake,cx:px,cy:py});
  painted=true;
}
function loadError(){
  sheet('error','<h2>아레나를 불러오지 못했습니다</h2><p class="lead">연결을 확인하고 다시 시도하세요.</p>'+btn('reload','Retry','major','rotate'),'');
}
let loaded;
async function boot(){
  await read('hero');stage=new Stage(bg,topLayer,images);resize();requestAnimationFrame(tick);
  if(ghost)duel();else home();
  loaded=Promise.all(['mark',...worlds.slice(0,4),...Array.from({length:21},(_,i)=>i)].map(read)).then(()=>{filesReady=true});
  loaded.catch(()=>{});
}
boot().catch(loadError);
})();
