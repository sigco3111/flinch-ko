(()=>{
'use strict';
const {R,N,data,mul,add,norm,dot,cross,mixn,project,dist,sphere,east,Island,Compass,Planet,mapCamera,flightCamera,projectXY,camera}=Atlas;
const {PI,sin,cos,sqrt,abs,round,floor,min,max,exp,hypot,atan2,asin}=Math;
const {clamp,soft,mix,line,poly,halo,flare,worlds}=Rift;
const $=id=>document.getElementById(id),hub=$('hub'),canvas=$('planet'),glass=$('glass'),c=glass.getContext('2d'),params=new URLSearchParams(location.search);
const touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const images={},settings={sound:true},audio=new FlinchAudio(settings);
let islands,ship,sky,r,phase='loading',sel=0,yaw=0,lat=.21,tLon=0,tLat=.21,cam,C0,mode=0,guide=false,boost=false,pov=false,held=null,keys=new Set(),pulse=0,t=0,old=0,enter=0,finishTime=0,banner=0,bad=0,quality=1,drone,vol,wind,beat=0,firstT=0,selectedByDrag=false,delay=0,snap=0,sharedPos=null;
const icons={
 light:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',
 sound:'<path d="M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M2 9h5l5-5v16l-5-5H2ZM16 9l6 6m0-6-6 6"/>',
 play:'<path fill="currentColor" d="M6 3 21 12 6 21Z"/>',
 pause:'<path stroke-width="4" d="M7 4v16M17 4v16"/>',
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20M4 6h16M4 18h16"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
const btn=(action,txt,cl='',glyph='')=>'<button data-act="'+action+'" class="'+cl+'" aria-label="'+txt+'">'+(glyph?icon(glyph):'')+(cl==='round'?'':txt)+'</button>';
const day=()=>btn('light','조명 바꾸기','round','light'),speaker=()=>btn('sound',settings.sound?'음소거':'음소거 해제','round',settings.sound?'sound':'mute');
const back='<a href="./">레이스 모드 ↗</a>';
const count=()=>r.count()+' / 12 비콘';
const title=()=>r.k>3?(r.k===4?'북쪽 빙상':'남쪽 빙상'):dot(r.pos,islands[r.k].up)<.826?'외해':worlds[r.k];
const controls=touch?'드래그로 회전과 상승. 부스트를 누르고 있으면 가속.':'방향키나 WASD로 조종. 스페이스를 누르고 있으면 부스트.';
const fmt=d=>d<995?round(d)+' m':(d/1000).toFixed(1)+' km';
const lights=['Daylight','Sunset','Night'];
function set(id,v){let a=$(id);if(a&&a.textContent!==v)a.textContent=v}
function msg(v,d=1.6){set('message',v);banner=t+d}
function clear(){
 held=null;boost=false;keys.clear();msg('',0)
}
function tone(f,amp=.10,d=.36){audio.tone(f,f*1.002,0,d,amp,'sine',.019)}
function ambience(){
 audio.wake();let a=audio.a;if(!a||drone)return;
 drone=a.createOscillator();drone.type='triangle';drone.frequency.value=64;
 let src=a.createBufferSource();src.buffer=audio.buf;src.loop=true;wind=a.createBiquadFilter();wind.type='lowpass';wind.frequency.value=480;
 vol=a.createGain();vol.gain.value=.0001;drone.connect(vol);src.connect(wind);wind.connect(vol);vol.connect(audio.out);src.start();drone.start()
}
function soundtrack(){
 let a=audio.a;if(!a||!drone)return;
 let fly=phase==='fly'||phase==='dive',on=fly&&settings.sound;
 vol.gain.setTargetAtTime(on?.10+r.boost*.086:.0001,a.currentTime,.13);
 if(!on)return;
 wind.frequency.setTargetAtTime(560+1130*r.boost+480*abs(r.roll),a.currentTime,.13);
 drone.frequency.setTargetAtTime(40+r.speed*.088+abs(r.turn)*13,a.currentTime,.11);
 let bar=floor(t*2.4);if(bar===beat)return;beat=bar;
 let root=[55,65.4,49,73.4][min(3,r.k)],n=[0,7,12,19,14,7,3,12,0,12,17,19,22,19,12,7][bar%16];
 if(bar%2===0||r.boost>.4)audio.tone(root*4*2**(n/12),root*4.005*2**(n/12),0,1.61,.044,'sine',.29,sin(bar)*.7);
 if(bar%8===0)for(let f of [2,3,4.74])audio.tone(root*f,root*f*1.002,0,4.64,.061,'sine',1.2);
}
function resize(){
 let a=Math.min(2,devicePixelRatio||1,sqrt((innerWidth<700?1170000:1860000)*quality/(innerWidth*innerHeight)));
 canvas.width=glass.width=max(1,round(innerWidth*a));canvas.height=glass.height=max(1,round(innerHeight*a))
}
function region(i,init=false){
 sel=(i+4)%4;let site=islands[sel];
 tLon=yaw+atan2(sin(site.lon-yaw),cos(site.lon-yaw));tLat=site.lat;
 if(init){yaw=tLon+.23;lat=tLat+.098}
 selectedByDrag=false;sharedPos=null;
 if(phase==='map')mapLabel()
}
function mapLabel(){
 let progress=0;for(let j=0;j<3;j++)if(r.mask&(1<<(3*sel+j)))progress++;
 set('mapcount','섬 0'+(sel+1)+'   /   비콘 '+progress+' / 3');
 set('island',worlds[sel]);
 let entry=$('route');
 entry.hidden=progress<3;entry.style.display=progress<3?'none':'inline-flex';
 for(let b of hub.querySelectorAll('[data-region]')){
  let i=+b.dataset.region;
  b.className=(i===sel?'sel ':'')+((r.mask>>(i*3)&7)===7?'complete':'');
  b.setAttribute('aria-pressed',String(i===sel))
 }
}
function map(i,init=false){
 clear();phase='map';
 hub.innerHTML='<section class="map"><div class="header"><div class="wordmark"><img src="mark.svg" alt="FLINCH"><b>자유 비행</b></div><div class="actions">'+day()+speaker()+back+'</div></div><div class="panel"><div class="cap" id="mapcount"></div><h1 id="island"></h1><p>비콘 3개를 켜면 이 레이스 루트가 열립니다. 12개를 모두 찾으면 오로라가 열립니다.</p><div class="pager">'+worlds.slice(0,4).map((w,i)=>'<button data-region="'+i+'" aria-label="'+w+'">0'+(i+1)+'</button>').join('')+'</div>'+btn('dive','들어가기','cta','play')+'<a href="./?routes" id="route" hidden>레이스 루트 ↗</a></div><div class="tiny drag">드래그로 회전 &nbsp; · &nbsp; '+count()+'</div><div class="end">'+(r.count()===12?btn('reset','새 탐험'):btn('help','비행 조작'))+'</div></section>';
 region(i,init);
}
function help(){
 phase='help';hub.innerHTML='<div class="sheet"><div class="cap">자유 비행</div><h2>골드를 찾아라</h2><p>'+controls+' 기체는 지형을 자동으로 피합니다. 골드 화살표를 따라 각 비콘을 통과하세요. 가이드를 켜면 손을 떼고 루트를 날 수 있습니다.</p><p>섬에서 비콘 3개를 모두 켜면 레이스 출발점이 열립니다. 일시정지하면 엽서를 저장하거나 좌표를 보낼 수 있습니다.</p>'+btn('map','행성으로 돌아가기','cta')+'</div>'
}
function dive(here){
 if(phase!=='map')return;
 clear();r.spawn(sel);guide=false;
 if(here){
   r.pos=sphere(here[0],here[1]);let E=east(here[0]);r.face=add(mul(cross(r.pos,E),cos(here[2])),E,sin(here[2]));r.lift=here[3];r.alt=r.lift+r.safe(r.pos);r.k=r.nearest();mode=here[4];
   r.target=here[5]
 }
 if(r.count()<12&&(r.mask&(1<<r.target)))r.target=r.next(r.target);
 if(!here&&selectedByDrag){yaw=tLon;lat=tLat}
 if(!here&&abs(yaw-tLon)>.85)yaw=tLon;
 C0=orbital();enter=t;phase='dive';
 hub.innerHTML='<div class="footer"><div class="tiny">하강 중 · '+title()+'</div></div>';
 audio.tone(210,46,0,2.63,.22,'triangle',1.5);
 audio.tone(130,2590,0,2.47,.47,'wind',1.65,.67)
}
function fly(){
 clear();phase='fly';firstT=t;
 hub.innerHTML='<div class="play"><div class="header"><div><div id="beacons" class="cap"></div><div class="place" id="place"></div></div><div class="actions">'+day()+btn('cam','카메라 전환','round','camera')+btn('map','행성 지도','round','globe')+btn('pause','일시정지','round','pause')+'</div></div><div class="footer"><div class="metrics"><div class="tiny" id="height"></div><div id="velocity" class="num"></div><div class="tiny">km/h</div></div>'+btn('guide',guide?'가이드 켜짐':'가이드','guide')+btn('boost','부스트','boost')+'</div><div class="assist" id="hint"></div></div>';
 controlsHUD()
}
function controlsHUD(){
 set('place',title());set('beacons',count());set('height',round(r.alt)+' m');set('velocity',String(round(r.speed*3.6)));
 let b=hub.querySelector('.boost');if(b)b.classList.toggle('held',boost||keys.has('Space'));
 b=hub.querySelector('.guide');if(b){let k=r.count()===12?'Tour':'Guide';b.textContent=k+(guide?' on':'');b.setAttribute('aria-label',b.textContent);b.classList.toggle('on',guide);b.setAttribute('aria-pressed',String(guide))}
 let text=guide?'가이드 켜짐 · 조종하면 직접 제어':t-firstT<6?controls:'';
 if(r.count()===12)text=guide?'투어 켜짐 · 조종하면 직접 제어':t-firstT<4?(mode===2?'오로라 해금':'밤으로 바꾸면 오로라를 볼 수 있습니다'):'';
 let h=$('hint');h.hidden=!text;set('hint',text)
}
function pause(won=false){
 clear();phase='pause';
 hub.innerHTML='<div class="sheet"><div class="cap">'+count()+' · 비행 거리 '+fmt(r.travel)+'</div><h2>'+(won?'오로라 해금':title())+'</h2><p>'+(won?'4개 섬이 모두 밝혀졌습니다. 오로라 아래에서 계속 비행하세요.':'비행이 일시정지되었습니다. 이 화면을 저장하거나 친구에게 여기서 시작할 링크를 보내세요.')+'</p>'+btn('resume',won?'오로라 비행':'계속하기','cta','play')+'<div class="row">'+btn('postcard','사진 저장')+btn('share','위치 복사')+'</div><div class="row">'+btn('map','행성 지도')+speaker()+back+'</div>'+(r.count()===12?btn('reset','새 탐험'):'')+'</div>'
}
function shareLink(){
 let lon=atan2(r.pos[0],r.pos[2]),lat=asin(r.pos[1]),E=east(lon),A=atan2(dot(r.face,E),dot(r.face,cross(r.pos,E)));
 let u=new URL(location.href);u.search='';u.searchParams.set('at',[...([lon,lat,A].map(a=>a.toFixed(5))),round(r.lift),mode,r.target].join('_'));
 return u.href
}
async function share(){
 let link=shareLink();
 try{await navigator.clipboard.writeText(link);msg('Location copied')}catch{try{await navigator.share({title:'FLINCH',url:link})}catch{prompt('Copy flight link',link)}}
}
function postcard(){
 let out=document.createElement('canvas'),w=out.width=canvas.width,h=out.height=canvas.height,a=out.getContext('2d');
 let C=flightCamera(r,w,h,pov);
 sky.draw(C,t,light(C),r.count()===12&&mode===2?1:0);a.drawImage(canvas,0,0);
 let unit=min(w,h)/800,gr=a.createLinearGradient(0,h*.70,0,h);gr.addColorStop(0,'#02081400');gr.addColorStop(1,'#020814e9');a.fillStyle=gr;a.fillRect(0,0,w,h);
 a.fillStyle='#fff';a.font='italic 1000 '+unit*49+'px Arial';a.fillText(title().toUpperCase(),unit*44,h-unit*85);
 a.font='bold '+unit*21+'px Arial';a.fillStyle='#79fff2';a.fillText('FLINCH     /     자유 비행      ·      '+round(r.alt)+' M',unit*46,h-unit*43);
 out.toBlob(blob=>{if(!blob)return;let link=document.createElement('a');link.download='FLINCH-'+title().replaceAll(' ','-')+'.jpg';link.href=URL.createObjectURL(blob);document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),45000)},'image/jpeg',.96);
}
function orbital(){
 let w=canvas.width,h=canvas.height,view=mapCamera(yaw,lat,w,h);
 view.off=w>h*1.2?[.30,0]:[0,.155+max(0,(min(1,w/h)-.55)*.38)];
 if(w<=h*1.2&&w/h>.65)view.eye=mul(view.eye,1+(min(w/h,1.2)-.65)*1.11);
 return view
}
function light(C){
 let n=norm(C.eye),e=norm(cross([0,1,0],n));

 return norm(add(add(mul(n,[.73,.11,-.36][mode]),e,-.68),cross(n,e),.45))
}
function markers(C,amount){
 let w=glass.width,h=glass.height,m=min(w,h),sc=m/min(innerWidth,innerHeight);
 c.save();c.globalAlpha=amount;
 for(let point of r.rings){
   let p=point.point,delta=dot(C.eye,p)-R;
   if(delta<0)continue;
   let q=projectXY(C,mul(p,R+point.alt),w,h),done=r.mask&(1<<point.id);
   let col=done?'#6dffeb':'#ffcc4c',x=q[0],y=q[1],s=(point.k===sel?5.5:3)*sc;
   halo(c,x,y,s*3.74,col,.84);
   c.fillStyle=col;c.strokeStyle='#04142abc';c.lineWidth=sc*1.4;
   c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fill();c.stroke();
   if(point.k===sel){c.lineWidth=sc*1.29;c.strokeStyle=col;c.beginPath();c.arc(x,y,s*(1.9+.21*sin(3*t+point.id)),0,PI*2);c.stroke()}
 }
 c.restore()
}
function sights(C,amount){
 const w=glass.width,h=glass.height,m=min(w,h),sc=clamp(m/min(innerWidth,innerHeight),.65,2.8);
 c.save();c.globalAlpha=amount;
 let g=r.rings[r.target],q=projectXY(C,mul(g.point,R+g.alt),w,h),D=dist(r.pos,g.point);
 let x=q[0],y=q[1],z=q[3],gold='#ffd04a',cleared=r.count()===12;
 if(!cleared){
  let behind=z<1||D>R*1.14,off=behind||x<.115*w||x>.885*w||y<h*.219||y>h*.797;
  if(off){
    let theta=r.seek();x=clamp(.5+theta*.43,.142,.858)*w;y=clamp(!behind?y:.369*h,.27*h,.645*h);
    if(behind&&abs(theta)<.48)x=w*.5+sin(theta)*.33*w;
    c.save();c.translate(x,y);c.rotate(behind?theta:atan2(q[0]-x,y-q[1]));
    poly(c,[[-11*sc,7*sc],[0,-11*sc],[11*sc,7*sc],[0,3*sc]],gold);c.restore()
  }else{
    const R0=clamp(89*q[2],11*sc,1.3*h);
    c.save();c.translate(x,y);
    c.lineWidth=clamp(R0*.078,3*sc,32*sc);c.strokeStyle='#5c381b8a';
    c.beginPath();c.arc(0,0,R0,0,PI*2);c.stroke();
    c.lineWidth=clamp(R0*.054,2.4*sc,26*sc);c.strokeStyle=gold;c.shadowColor='#ff9e13';c.shadowBlur=10*sc;c.stroke();
    c.lineWidth=clamp(R0*.022,1*sc,8*sc);c.strokeStyle='#fffef2';c.stroke();
    c.shadowBlur=0;c.rotate(t*.45);
    for(let j=0;j<8;j++){c.beginPath();c.arc(0,0,R0*1.127,0,.279);c.strokeStyle=gold;c.stroke();c.rotate(PI*.25)}
    c.restore()
  }
  let name=g.label.toUpperCase()+'  ·  '+fmt(D).toUpperCase();
  if(abs(r.alt-g.alt)>171&&D<580)name=r.alt>g.alt?'다이브  ↓':'상승  ↑';
  c.font='800 '+12*sc+'px Arial';let box=c.measureText(name).width+21*sc;
  let X=clamp(x,box*.5+10,w-box*.5-10),Y=off?y+27*sc:clamp(y-max(32*sc,106*q[2]+15*sc),.199*h,h*.76);
  c.fillStyle='#031222bf';c.fillRect(X-box*.5,Y-sc*13,box,26*sc);c.fillStyle=gold;c.textAlign='center';c.fillText(name,X,Y+4*sc)
 }
 if(boost||r.boost>.06){
  let seed=Rift.rng(292);
  for(let i=0;i<196;i++){
   let a=seed()*PI*2,k=(seed()+t*1.14)%1;
   let dx=w*cos(a)*(.23+.58*k),dy=h*sin(a)*(.21+.64*k);
   c.globalAlpha=r.boost*amount*.47*k;
   line(c,[w/2+dx,h/2+dy],[w/2+dx*1.14,h/2+dy*1.14],sc*1.54,i%2?'#70fcff':'#ddb2ff')
  }
  c.globalAlpha=amount
 }
 if(pov){
  let W=w*1.045,H=clamp(W*.5,h*.726,h*.96);
  c.drawImage(images.canopy,(w-W)*.5,h-H*.982,W,H)
 }else ship.paint(c,{warp:r.boost>.61,roll:r.roll},w*.5,h*.705+sin(t*3.5)*sc*3,min(w*.431,h*.334),t,false,calm);
 if(r.pulse>0){c.save();c.globalCompositeOperation='lighter';halo(c,w*.5,h*.56,w*.86,'#ffb834',r.pulse**3*.68);c.restore()}
 c.restore()
}
function render(dt){
 const w=glass.width,h=glass.height;
 let C,alpha=0,orbitMarks=0;
 if(phase==='map'){
  if(!held){yaw=mix(yaw,tLon,1-exp(-dt*5.1));lat=mix(lat,tLat,1-exp(-dt*5.1))}
  C=orbital();orbitMarks=1
 }else{
  let flight=flightCamera(r,w,h,pov);C=flight;alpha=1;
  if(phase==='dive'){
    let f=clamp((t-enter)/(calm?.38:2.94)),u=soft(f);
    let a=C0.eye,b=flight.eye;
    let radial=mixn(norm(a),norm(b),soft(f*1.23)),ha=hypot(...a),hb=hypot(...b);
    let eye=mul(radial,mix(ha,hb,1-(1-u)**1.56)),ready=soft((f-.45)*1.82);
    let forward=mixn(mul(radial,-1),flight.F,ready);
    let baseUp=norm(cross(C0.S,forward));
    let rot=mixn(C0.U,norm(add(flight.U,flight.F,.5)),soft(f*1.38));
    let up=norm(add(rot,forward,-dot(forward,rot)));
    if(abs(dot(up,forward))>.99||dot(up,up)<.9)up=baseUp;
    C=camera(eye,forward,up,mix(C0.fov,flight.fov,u),0);
    C.off=mul([C0.off[0],C0.off[1],0],1-u).slice(0,2);
    alpha=soft((f-.78)*4.55);orbitMarks=1-soft(f*4);
    if(f>=1){fly();C=flight}
  }
 }
 sky.draw(C,t,light(C),r.mask===4095&&mode===2?1:0);
 cam=C;c.clearRect(0,0,w,h);
 if(orbitMarks>0)markers(C,orbitMarks);if(alpha>0)sights(C,alpha)
}
function tick(ms){
 requestAnimationFrame(tick);
 if(!sky||document.hidden)return;
 let elapsed=(ms-old)*.001;
 if((phase==='map'||phase==='pause'||phase==='help')&&elapsed<.033)return;
 old=ms;
 let dt=clamp(elapsed,0,.07);t+=dt;
 if(banner&&t>=banner){set('message','');banner=0}
 if(phase==='fly'){
  if(elapsed>.037&&elapsed<.15&&++bad===30){quality=.58;resize()}
  let steer=held?held.x:0,climb=held?held.y:0;
  if(keys.has('KeyA')||keys.has('ArrowLeft'))steer=-1;
  if(keys.has('KeyD')||keys.has('ArrowRight'))steer=1;
  if(keys.has('KeyW')||keys.has('ArrowUp'))climb=1;
  if(keys.has('KeyS')||keys.has('ArrowDown'))climb=-1;
  if(abs(steer)+abs(climb)>.02)guide=false;
  let steps=Math.ceil(dt*90);
  for(let i=0;i<steps;i++){
    let g=r.step(dt/steps,steer,climb,boost||keys.has('Space'),guide);
    if(g){
     try{localStorage.setItem('flinch.orbit.1',String(r.mask))}catch{}
     msg(((r.mask>>(g.k*3))&7)===7?worlds[g.k]+' · 루트 개방':g.label+' 점등');tone(548,.16);audio.tone(832,832,.085,.46,.13);audio.tone(1109,1109,.17,.68,.09);
     if(r.count()===12){mode=2;guide=false;finishTime=t+1.33}
    }
  }
  controlsHUD();
  if(finishTime&&t>=finishTime){finishTime=0;pause(true)}
 }
 soundtrack();render(dt)
}
hub.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button,a');
 if(b){if(b.dataset.act==='boost'){boost=true;b.setPointerCapture(e.pointerId)}return}
 if(phase!=='map'&&phase!=='fly')return;
 held={id:e.pointerId,a:e.clientX,b:e.clientY,x:0,y:0,lon:yaw,lat};hub.setPointerCapture(e.pointerId)
});
hub.addEventListener('pointermove',e=>{
 if(!held||held.id!==e.pointerId)return;
 let dx=e.clientX-held.a,dy=e.clientY-held.b,unit=min(innerWidth,innerHeight);
 if(phase==='map'){
  yaw=tLon=held.lon-dx*3.86/unit;lat=tLat=clamp(held.lat+3.08*dy/unit,-1.29,1.29);
  sel=((round(yaw/(PI*.5))%4)+4)%4;selectedByDrag=true;mapLabel()
 }else{
  let gain=max(57,unit*.15);
  held.x=clamp(dx/gain,-1,1);held.y=clamp(-dy/gain,-1,1)
 }
});
for(let event of ['pointerup','pointercancel','lostpointercapture'])hub.addEventListener(event,e=>{
 if(e.target.closest('[data-act=boost]'))boost=false;
 if(held&&held.id===e.pointerId){
   if(phase==='map'&&selectedByDrag){tLon=yaw+atan2(sin(islands[sel].lon-yaw),cos(islands[sel].lon-yaw));tLat=islands[sel].lat}
   held=null
 }
});
function act(a){
 if(a==='sound'){
  settings.sound=!settings.sound;
  if(settings.sound)ambience();
  let el=hub.querySelector('[data-act=sound]');if(el)el.outerHTML=speaker();return
 }
 if(a==='light'){mode=(mode+1)%3;msg(lights[mode]);return}
 if(a==='dive'){dive();return}
 if(a==='cam'){pov=!pov;return}
 if(a==='map'){map(phase==='help'?sel:r.k%4);return}
 if(a==='guide'){guide=!guide;held=null;controlsHUD();return}
 if(a==='pause'){pause();return}
 if(a==='resume'){fly();return}
 if(a==='help'){help();return}
 if(a==='share'){share();return}
 if(a==='postcard'){postcard();return}
 if(a==='reset'){if(!confirm('새 탐험을 위해 비콘과 루트 해금을 초기화할까요?'))return;r.mask=0;finishTime=0;try{localStorage.removeItem('flinch.orbit.1')}catch{}mode=0;map(0)}
}
hub.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.dataset.act!=='sound')ambience();
 if(b.hasAttribute('data-region')){region(+b.dataset.region);tone(440);return}
 if(b.dataset.act!=='boost')tone(660,.055,.169);
 act(b.dataset.act)
});
addEventListener('keydown',e=>{
 if(e.repeat)return;
 let k=e.code;
 if(phase==='loading')return;
 if(k==='KeyL')act('light');
 if(phase==='map'){
  if(k==='ArrowRight')region(sel+1);if(k==='ArrowLeft')region(sel-1);
  if(k==='Space'||k==='Enter'&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A'){e.preventDefault();ambience();dive()}
  return
 }
 if(phase==='pause'){if(k==='Escape'||k==='KeyP')fly();return}
 if(phase!=='fly')return;
 if(k==='Space')e.preventDefault();keys.add(k);
 if(k==='Escape'||k==='KeyP')pause();
 else if(k==='KeyC')act('cam');else if(k==='KeyG')act('guide');else if(k==='KeyM')act('map')
});
addEventListener('keyup',e=>keys.delete(e.code));
function hide(){if(phase==='fly')pause();if(audio.a)audio.a.suspend().catch(()=>{})}
addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
addEventListener('focus',()=>{if(settings.sound&&audio.a)audio.a.resume().catch(()=>{})});
addEventListener('resize',resize);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();hide()});
canvas.addEventListener('webglcontextrestored',()=>{sky=new Planet(canvas,images,islands);resize()});
async function boot(){
 resize();
 let list=[21,'canopy','vapor','tarmac','wild','icecap','delta','ember'];
 await Promise.all(list.map(key=>new Promise((ok,fail)=>{let pic=new Image();pic.onload=()=>{images[key]=pic;ok()};pic.onerror=fail;pic.src=(key===21?'wing':key)+'.webp'})));
 const aux=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a};
 ship=new Rift.Pilot(images,aux);
 let off=aux(N+1,N+1).getContext('2d',{willReadFrequently:true});
 islands=data.map(([file],k)=>{off.drawImage(images[file],0,0,N+1,N+1);return new Island(k,off.getImageData(0,0,N+1,N+1).data)});
 let mask=0;try{mask=(+localStorage.getItem('flinch.orbit.1')||0)&4095}catch{}
 r=new Compass(islands,mask);
 sky=new Planet(canvas,images,islands);map(0,true);
 let q=(params.get('at')||'').split('_').map(Number);
 if(q.length===6&&q.every(Number.isFinite)&&abs(q[0])<=PI+.001&&abs(q[1])<=1.571&&q[3]>=48&&q[3]<=1540&&[0,1,2].includes(q[4])&&Number.isInteger(q[5])&&q[5]>=0&&q[5]<12){
   yaw=q[0];lat=q[1];selectedByDrag=false;dive(q)
 }
 old=performance.now();requestAnimationFrame(tick)
}
boot().catch(err=>{
 console.error(err);
 hub.innerHTML='<div class="sheet"><h2>오프라인 비행</h2><p>자유 비행은 WebGL과 섬을 불러올 연결이 필요합니다.</p><button onclick="location.reload()">다시 시도</button>'+back+'</div>'
});
})();
