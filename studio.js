// Replay data stays in memory. No camera, microphone, account or upload required.
(()=>{
'use strict';
const {min,max,floor,round}=Math;
const fmt=n=>round(n).toLocaleString('en-US'),clock=t=>floor(t/60)+':'+String(floor(t)%60).padStart(2,'0');
const continuous='time x z roll vx velocity warp slow hit flash gleam port flick ghostX ghostZ'.split(' ');
const record=[...continuous,...'combo i pts sector won rings golds charge near hull'.split(' ')];
function type(){
 if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream||!MediaRecorder.isTypeSupported)return '';
 return ['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8','video/webm'].find(s=>MediaRecorder.isTypeSupported(s))||''
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
class Reel{
 constructor(r){
  this.race=r;this.frames=[];this.capture(r);this.top=0;this.peak=0;this.focus=0;this.pov=false;
 }
 capture(r){
  let prev=this.frames.at(-1);
  if(prev&&r.time-prev.time<1/40&&!r.over)return;
  let item={};for(let k of record)item[k]=r[k];this.frames.push(item);
  if(prev&&item.pts>prev.pts&&!r.over){
    let rank=r.combo*3+r.warp*16+r.sector*10+(item.pts-prev.pts)/150;
    if(rank>this.top){this.top=rank;this.peak=r.time;this.focus=max(.04,r.time-.232)}
  }
 }
 get end(){return this.frames.at(-1).time}
 at(t){
  t=Rift.clamp(t,0,this.end);
  let l=0,h=this.frames.length-1;
  while(h>l+1){let u=(l+h)>>1;if(this.frames[u].time>t)h=u;else l=u}
  const a=this.frames[l],b=this.frames[h],f=(t-a.time)/max(.00001,b.time-a.time);
  let r={...this.race,...(f<1?a:b),pov:this.pov};
  for(let k of continuous)r[k]=a[k]+(b[k]-a[k])*f;
  if(r.ghostZ<0)r.ghostZ=-999;
  return r
 }
 render(t){
  let state=this.at(t);this.display.frame(state,false,this.calm);
  this.position=state.time;this.last=state;
  this.bar.value=state.time;this.counter.textContent=clock(state.time)+' / '+clock(this.end);
  this.pts.textContent=fmt(state.pts)+' PTS';
  return state
 }
 play(on){
  this.playing=on;this.start=performance.now();
  this.pause.textContent=on?'일시정지':'재생';
  if(on&&this.position>=this.end)this.position=0;
 }
 switch(){this.pov=!this.pov;this.cam.textContent=this.pov?'추적':'Cockpit';this.render(this.position)}
 open(host,renderer,exit,notify,calm){
  this.display=renderer;this.calm=calm;this.quit=exit;this.notify=notify;
  let codec=type();
  host.innerHTML='<section class="theater"><div class="film-head"><button id="back">‹ 점수</button><span id="film-pts"></span><button id="film-cam">조종석</button></div><div class="film-base"><div class="film-line"><button id="film-play">일시정지</button><input type="range" min="0" max="'+this.end+'" step=".001" value="0" aria-label="Replay time" id="timeline"><span id="clock"></span></div><div class="film-tools"><button id="photo">사진 저장</button><button id="slow">1× 속도</button>'+(codec?'<button id="clip">8초 클립 저장</button>':'')+'</div></div></section>';
  const get=id=>host.querySelector('#'+id);
  Object.assign(this,{bar:get('timeline'),counter:get('clock'),pts:get('film-pts'),pause:get('film-play'),cam:get('film-cam'),panel:get('back'),clip:get('clip'),live:true,rate:1,recording:false});
  this.panel.onclick=()=>this.close();
  this.pause.onclick=()=>this.play(!this.playing);
  this.cam.textContent=this.pov?'추적':'Cockpit';
  this.cam.onclick=()=>this.switch();
  this.bar.oninput=()=>{this.play(false);this.render(+this.bar.value)};
  get('photo').onclick=()=>this.photo();
  get('slow').onclick=e=>{this.rate=this.rate===1?.35:1;e.target.textContent=this.rate+'× 속도'};
  if(codec)this.clip.onclick=()=>this.movie(codec,host);
  this.render(max(0,(this.peak||this.end)-4.2));this.play(!calm);
 }
 close(){
  this.live=false;
  if(this.rec&&this.rec.state!=='inactive'){this.cancel=true;this.rec.stop()}
  this.quit()
 }
 step(t,resize){
  if(!this.live)return;
  let dt=Rift.clamp((t-this.start)*.001,0,.09);this.start=t;
  if(this.recording){
    let progress=Math.min(1,(t-this.begin)/(this.length*1000));
    this.render(this.cut+progress*this.length);
    this.drawCard(this.film,false);
    this.clip.textContent='저장 중 '+round(progress*100)+'%';
    if(progress===1&&this.rec.state==='recording'){this.rec.stop();this.recording=false}
  }else if(this.playing){
    this.render(this.position+dt*this.rate);
    if(this.position>=this.end)this.play(false)
  }else if(resize)this.render(this.position)
 }
 card(video=false){
  let c=document.createElement('canvas'),ratio=this.display.bg.width/this.display.bg.height;
  c.width=video?(ratio>1.1?1280:720):(ratio>1.1?1920:1080);
  c.height=video?(ratio>1.1?720:900):(ratio>1.1?1080:1350);
  return c
 }
 drawCard(cv,photo){
  let w=cv.width,h=cv.height,K=min(w,h),c=cv.getContext('2d'),r=this.last;
  for(let src of [this.display.bg,this.display.over]){
    let b=max(w/src.width,h/src.height),rw=src.width*b,rh=src.height*b;
    c.drawImage(src,(w-rw)/2,(h-rh)*.50,rw,rh);
  }
  c.save();
  const g=c.createLinearGradient(0,0,0,h);
  for(let [p,k]of [[0,'#010719df'],[.23,'#01051900'],[.72,'#01051900'],[1,'#010719f9']])g.addColorStop(p,k);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  const text=(val,x,y,sz,clr='#faffff',align='left')=>{
   c.font='italic 1000 '+sz*K+'px "Arial Black",Arial,sans-serif';c.fillStyle=clr;c.textAlign=align;
   c.shadowBlur=.01*K;c.shadowColor='#010718';c.fillText(val,x,y,w*.64)
  };
  const aqua='#6cfff5',edge=K*.052;
  text('FLINCH',edge,edge+K*.047,.064);text('R I F T   R A C E R',edge,edge+.081*K,.0175,aqua);
  text((r.course?.name||Rift.worlds[r.sector]).toUpperCase(),w-edge,edge+.029*K,.03,'#fff','right');
  text(round(r.velocity*3.6)+' KM/H',w-edge,edge+.068*K,.028,aqua,'right');
  text(photo?'내 고스트를 이겨봐':r.warp?'페이즈 시프트':r.combo+'×  연속',edge,h-edge-K*.095,.026,aqua);
  text(fmt(photo?this.race.pts:r.pts),edge,h-edge,.088);
  text(photo?(this.race.z/1000).toFixed(2)+' KM':(r.z/1000).toFixed(2)+' KM',w-edge,h-edge-K*.052,.039,'#fff','right');
  text('BIGAL1486.GITHUB.IO/FLINCH',w-edge,h-edge,.0215,aqua,'right');
  c.restore()
 }
 photo(){
  this.play(false);this.render(this.position);
  let card=this.card();this.drawCard(card,true);
  card.toBlob(blob=>{if(blob)download(blob,'FLINCH-'+this.race.pts+'.jpg');else this.notify('이 사진을 저장할 수 없습니다')},'image/jpeg',.94);
 }
 movie(mime,host){
  if(this.recording)return;
  this.play(false);this.cancel=false;
  const finish=()=>{
    if(this.stream)for(let t of this.stream.getTracks())t.stop();
    this.recording=false;this.stream=null;
    host.querySelectorAll('.theater button, .theater input').forEach(b=>b.disabled=false);this.clip.textContent='8초 클립 저장'
  };
  try{
   this.film=this.card(true);this.stream=this.film.captureStream(30);
   this.rec=new MediaRecorder(this.stream,{mimeType:mime,videoBitsPerSecond:7000000});
   let buffer=[];
   this.rec.ondataavailable=e=>{if(e.data.size)buffer.push(e.data)};
   this.rec.onstop=()=>{
    const ok=buffer.length&&!this.cancel;
    if(ok)download(new Blob(buffer,{type:mime.split(';')[0]}),'FLINCH-'+this.race.pts+(mime.includes('mp4')?'.mp4':'.webm'));
    finish()
   };
   this.rec.onerror=()=>{this.cancel=true;this.notify('클립 인코딩을 쓸 수 없습니다. 대신 사진을 저장하세요.');finish()};
   this.length=min(8,this.end);this.cut=Rift.clamp(this.position-this.length*.5,0,this.end-this.length);
   this.render(this.cut);this.drawCard(this.film,false);
   host.querySelectorAll('.theater button:not(#back), .theater input').forEach(b=>b.disabled=true);
   this.rec.start();this.begin=performance.now();this.recording=true;
  }catch{finish();this.notify('클립 인코딩을 쓸 수 없습니다. 대신 사진을 저장하세요.')}
 }
}
Rift.Reel=Reel;
})();
