// FLINCH / Slipstream • Local physics, replay codec and flight projection.
(()=>{
'use strict';
const {PI,pow,cos,sin,sqrt,hypot,exp,abs,max,min,round,floor}=Math,TAU=PI*2;
const clamp=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,x)=>a+x*(b-a),soft=x=>clamp(x)**2*(3-2*clamp(x));
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const levels=globalThis.Flights;
const skies=levels.map(l=>l.sky),worlds=levels.map(l=>l.name),mood=levels.map(l=>l.color);
const modes=['Sprint','Inferno','Singularity'],ring='#58fff7',bad='#ff3015',gold='#ffd75b';
const distance=3000,finish=distance*levels.length,tick=.15;
const codec='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const today=()=>Number(new Date().toISOString().slice(0,10).replaceAll('-',''));
function parse(str){
 if(!str||!/^3[012]\.[0-9a-z]{1,7}\.[0-9a-z]{1,7}\.[0-9a-z]{1,4}\.[a-zA-Z0-9_-]{2,30000}$/.test(str))return;
 let [level,a,b,c,d]=str.split('.'),seed=parseInt(a,36),score=parseInt(b,36),end=parseInt(c,36);
 if(seed>4294967295||score>levels.length*225000||end>finish||end<=0)return;
 let path=[],z=0;if(d.length%2)return;
 for(let i=0;i<d.length;i+=2){
   z+=codec.indexOf(d[i+1]);
   path.push({x:((codec.indexOf(d[i]))/63-.5)*14,z});
 }
 return {difficulty:+level[1],seed,score,end,path};
}
function encode(r){
 return ['3'+r.difficulty,r.seed.toString(36),round(r.pts).toString(36),min(finish,round(r.z)).toString(36),r.record.join('')].join('.');
}
function gates(seed,diff){
 let random=rng(seed),list=[],last=0;
 for(let k=0;k<levels.length;k++){
   let n=Math.min(34,levels[k].gates+diff*2);
   for(let j=0;j<n;j++){
     let step=4.9,lane=(j===0?0:random()>.52?1:-1);
     if(j&&last!==0&&random()<.64)lane=0;
     if(j&&lane===last)lane=lane===0?(random()<.5?1:-1):0;
     if(j===1&&k===0)lane=1;if(j===2&&k===0)lane=0;
     let open=k===0&&j<(diff===0?3:1),choice=!open&&j%6===0;
     list.push({k,j,z:k*distance+275+j*(distance-492)/n,x:lane*step,open,choice,
       amp:k===0||j===0?0:min(1.8,.52+.33*Math.min(3,k)+.18*diff)*(random()>.43?1:0),
       phase:random()*TAU,rad:2.74-diff*.21-Math.min(k,3)*.12});
     last=lane;
   }
 }
 return list;
}
function gateX(g,z){return g.x+g.amp*sin(g.phase+z*.018)}
class Race {
 constructor(seed,difficulty=0,ghost=null,sector=0){
   this.seed=seed;this.difficulty=difficulty;this.ghost=ghost;this.practice=sector>0;
   this.list=gates(seed,difficulty);this.sector=sector;this.z=sector*distance;this.i=this.list.findIndex(e=>e.k===sector);
   this.x=0;this.target=0;this.vx=0;this.time=0;this.pts=0;this.hull=[5,4,3][difficulty];this.maxHull=this.hull;
   this.golds=0;this.gleam=0;this.combo=0;this.charge=0;this.warp=0;this.hit=0;this.slow=0;this.pulse=0;this.flash=0;this.port=0;this.rings=0;
   this.best=0;this.won=false;this.over=false;this.events=[];this.record=[];this.ghostIndex=0;this.ghostX=0;this.ghostZ=0;
   this.velocity=0;this.flick=0;this.roll=0;this.nextTime=0;this.newSector=0;this.saved=this.z;this.bursts=[];this.near=0;
 }
 event(type,msg='',value=0,dir=0){this.events.push({type,msg,value,dir});if(this.events.length>12)this.events.shift()}
 activate(){if(this.charge<3||this.warp>0||this.over)return false;
   if(this.mission)this.phaseUses++;this.charge=0;this.warp=2.15;this.pulse=1;this.flick=1;this.slow=0;
   this.event('warp','페이즈 시프트');return true;
 }
 step(dt,steer=0,auto=false){
   if(this.over)return;
   dt=min(.08,dt);
   if(auto){
     let g=this.list[this.i];
     if(g&&g.z-this.z<199)this.target=gateX(g,g.z);
     if(this.charge>=3&&this.i%5===2)this.activate();
   }
   if(steer)this.target=clamp(this.target+steer*dt*28,-7,7);
   this.time+=dt;
   let f=clamp(this.time*2.4),d=this.difficulty;
   let boost=this.warp>0,slow=this.slow>0;
   // Cap the boost multiplier as cruise speed climbs. This keeps a full
   // course crossing controllable on phones while still exceeding 1,000 km/h.
   const thrust=this.splits?1.35-.006*Math.min(18,this.mission.i):1.35;
   this.velocity=(this.mission?this.mission.speed+(this.z-this.mission.from)*.007:(126+min(12000,this.z)/191)*[1,1.23,1.47][d])*(boost?thrust:slow?.43:1)*(.65+.35*f);
   const previousZ=this.z;
   this.z=min(this.mission?.end??finish,this.z+this.velocity*dt);
   if(this.splits)for(const z of this.splits)if(this.z>=z&&previousZ<z)this.event('split');
   let prev=this.x;
   const steering=this.splits?(boost?26:14+.19*Math.min(this.mission.i,18)):13;
   this.x+=(this.target-this.x)*(1-exp(-dt*steering));this.vx=mix(this.vx,(this.x-prev)/max(.002,dt),1-exp(-17*dt));
   this.roll=mix(this.roll,clamp(this.vx*.024,-.79,.79),1-exp(-10*dt));
   for(let n of ['warp','hit','pulse','slow','gleam','flash','port','flick','newSector'])this[n]=max(0,this[n]-dt);
   if(this.time>=this.nextTime){let Z=round(this.z);this.record.push(codec[round((this.x+7)*63/14)]+codec[clamp(Z-this.saved,0,63)]);this.saved=Z;this.nextTime+=tick}
   if(this.ghost){
     let path=this.ghost.path,idx=this.time/tick,j=floor(idx),a=path[j],b=path[j+1]||a;
     if(a){this.ghostX=mix(a.x,b.x,idx-j);this.ghostZ=mix(a.z,b.z,idx-j);this.ghostIndex=j}else this.ghostZ=-999;
   }
   let g=this.list[this.i];
   if(g&&this.z>=g.z){
     let x=gateX(g,g.z),offset=abs(this.x-x),near=offset<=g.rad-.18,center=offset<.83;
     const bonusGate=g.gold!==undefined&&abs(this.x-g.gold)<=g.goldRad;
     if(bonusGate){offset=abs(this.x-g.gold);near=true;center=offset<.83}
     let wall=!g.open&&(g.choice?abs(this.x-(x<=0?6:-6))>g.rad: true)&&!near;
     if(near){
       this.rings++;this.combo++;this.best=max(this.combo,this.best);
       let bonus=(center?200:100)*min(5,1+floor(this.combo/4))*(boost?2:1);
       this.flash=.42;
       if(bonusGate){
         this.charge=3;this.golds++;this.gleam=.42;bonus+=1000;
         this.event('gold','골드 · 페이즈 충전 완료',bonus,this.x/8)
       }else{
         if(!boost)this.charge=min(3,this.charge+1);
         if(!center&&offset>g.rad-.74&&!boost){this.near++;this.slow=.156}
         this.event('pass',center?'BULLSEYE':this.slow?'아슬아슬':'CLEAN',bonus,this.x/8)
       }
       this.pts+=bonus;
     }else if(wall){
       if(boost){this.pts+=350;this.pulse=.68;this.event('shatter','SHATTER',350)}
       else {this.hull--;this.hit=.61;this.slow=.216;this.combo=0;this.event('hit','기체 피격');if(!this.hull)this.over=true}
     }else{this.combo=0;if(g.choice){this.pts+=50;this.event('pass','BYPASS',50)}}
     this.i++;
   }
   if(this.mission){
     if(this.z>=this.mission.end&&!this.over){this.won=this.over=true;this.pts+=this.hull*150;this.event('win','CLEARED',150*this.hull)}
     return
   }
   if(this.z>=finish){this.won=this.over=true;this.pts+=500*this.hull;this.pts+=round(max(0,90-this.time)*50);this.event('win','ESCAPED',500*this.hull)}
   else if(floor(this.z/distance)!==this.sector){
    this.sector++;this.port=.95;this.hull=min(this.maxHull,this.hull+1);this.pts+=1000;this.newSector=1.4;
    this.event('portal',worlds[this.sector],1000);
   }
 }
}
// Road coordinates are in metres. The view follows a filtered tangent as the craft banks.
const center=z=>15*sin(z*.0084)+6.8*sin(z*.014+2.3)+2.2*cos(z*.026),
      slope=z=>.126*cos(z*.0084)+.0952*cos(z*.014+2.3)-.0572*sin(z*.026),
      height=z=>0;
function halo(c,x,y,r,col,a=1,flat=1){
 if(a<=0||r<.25)return;
 c.save();c.translate(x,y);c.scale(1,flat);c.globalAlpha*=clamp(a);
 let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(.24,col+'70');g.addColorStop(1,col+'00');
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill()}
function line(c,a,b,w,col){
 c.lineWidth=max(.4,w);c.strokeStyle=col;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
}
function flare(c,x,y,r,col,alpha){
 halo(c,x,y,r,col,alpha);halo(c,x,y,r*1.98,col,alpha*.7,.055);halo(c,x,y,r*.42,'#ffffff',alpha,.3)
}
class View {
 constructor(r,w,h,calm=false,menu=false){
   let a=this.p=r.z,s=this.s=calm?0:1;
   this.w=w;this.h=h;this.m=min(w,h);this.t=r.time;
   this.bend=r.mission?.bend??1;this.shift=r.mission?.shift??0;
   this.first=!!r.pov&&!menu; this.x0=this.bend*center(a+this.shift)+r.x*(this.first?.965:menu?.84:.455);this.y0=height(a);
   // Face the chord through the next turn so the visible opening agrees with
   // steering even as a tight corner moves under the camera.
   const q=a+this.shift;
   this.aim=this.bend*(menu?slope(q+15):(center(q+90)-center(q))/90);this.tilt=0;
   this.bank=s*(-r.roll*.117+.177*(this.bend*slope(a+this.shift+68)-this.aim)+r.hit*.037*sin(this.t*69));
   this.c=cos(this.bank);this.b=sin(this.bank);
   this.f=min(h*(this.first?.865:1.064),w*1.51)*(1-.129*s*min(r.warp,1));
   this.eye=this.first?6:17;this.elev=this.first?2.62:1.82+(menu?(w<h*1.2?.16:.205):.294)*h*this.eye/this.f;
   this.ox=w*(menu&&w>h*1.2?.663:.5)+r.hit*this.m*.018*cos(94*this.t)*s;this.oy=h*((this.first?.471:menu?.449:.443)+.008*sin(a*.011))+r.hit*this.m*.024*sin(138*this.t)*s;
 }
 at(x,y,z) {
   let delta=z-this.p,D=max(1.75,delta+this.eye),s=this.f/D;
   let X=s*(x+this.bend*center(z+this.shift)-this.x0-this.aim*delta);
   let Y=s*(this.y0+this.elev-y-height(z)+this.tilt*delta);
   return [this.ox+X*this.c-Y*this.b,this.oy+Y*this.c+X*this.b,s,.69-1.68/D];
 }
}
class Pilot {
 constructor(images,aux){
   let cv=this.cv=aux(620,430);this.lens=new FlinchLens(cv,images,aux,true);this.images=images;
 }
 paint(c,r,x,y,width,t,ghost=false,calm=false,view=null){
   let jet=r.warp>0||ghost,roll=(calm?.49:1)*r.roll;
   c.save();c.translate(x,y);c.rotate(roll*.79);
   if(ghost){c.globalAlpha=.56;c.globalCompositeOperation='lighter';c.drawImage(this.images[21],-width/2,-width/6,width,width/3)}
   else{
     const a=this.lens,wx=view?.wx,sky=wx?.key;
     const daylight=!['harbour','polar','caldera'].includes(sky);
     const pulse=r.gleam>0?1:r.flash>0?.5:0;
     const tint=r.gleam>0?[1,.52,.08]:jet?[.94,.34,1]:r.flash>0?[.2,1,1]:
       sky==='caldera'?[1,.27,.06]:sky==='harbour'?[.85,.47,.91]:sky==='islands'||sky==='canyon'?[1,.75,.39]:[.45,.84,1];
     const shade=view?.shade||0;
     const exposure=(daylight?.89+.06*cos(t*.91)+.046*sin(r.z*.062):.714+.106*(wx?.shock||0))*(1-.36*shade);
     const glint=pulse*.48+(daylight?.58:.31)*(1-.89*shade);
     a.begin();
     a.model(21+(r.craft||0),{x:310,y:210,r:274,yaw:-roll*.48,pitch:.055+.035*sin(t*4),spin:0,time:t,ms:0,light:exposure+(jet?.21:0),lens:.17,tint,glint,azimuth:clamp((view?.sun?.[0]??x)-x,-width,width)*.37/width-.037});
     a.finish();
     if(view){
       const q=view.at(r.x,-1.45,r.z),strength=sky==='harbour'?.25:sky==='islands'?.18:.126;
       c.save();c.rotate(-roll*.79);c.translate(q[0]-x,q[1]-y);c.scale(1,-.77);c.rotate(roll*.79);
       for(let n=0;n<14;n++){
          const y=93+n*17;let dx=.017*sin(n*33+r.z*.72);
          c.globalAlpha=strength*(.76+.24*sin(n*43+r.z*.46));
          c.drawImage(this.cv,0,y,620,18,width*(dx-310/548),width*(y-210)/548,width*620/548,width*18/548)
       }
       c.restore()
     }
     c.drawImage(this.cv,-width*310/548,-width*210/548,width*620/548,width*430/548);
   }
   let col=ghost?'#ffac4c':jet?'#ec52ff':(Rift.Campaign?.fleet[r.craft||0]?.flame||'#11dfff');
   c.globalCompositeOperation='lighter';
   for(let s of [-1,1]){
     let off=s*width*[.133,.145,.153,.135][r.craft||0]-width*roll*.064,h=[.081,.067,.061,.077][r.craft||0]*width,radius=width*(.032+.009*sin(t*71+s));
     let len=width*(jet?.94:.53)*(.92+.08*sin(43*t));
     let g=c.createLinearGradient(off,h,off,h+len);g.addColorStop(0,'#f6ffff');g.addColorStop(.12,col+'ef');g.addColorStop(.47,col+'69');g.addColorStop(1,col+'00');
     c.fillStyle=g;c.beginPath();c.moveTo(off-radius,h);c.lineTo(off+radius,h);c.quadraticCurveTo(off+radius*.63,h+len*.53,off+s*radius*1.55,h+len);c.lineTo(off+s*radius*.9,h+len);c.closePath();c.fill();
     flare(c,off,h,width*.105,col,.86);
     halo(c,off,h,width*.031,'#ffffff',1);
     flare(c,width*.47*s,h,width*.042,'#ff863a',.88)
   }
   c.restore()
 }
}
globalThis.Rift={levels,center,slope,height,Race,View,Pilot,clamp,mix,soft,parse,encode,today,skies,worlds,modes,mood,ring,bad,gold,distance,finish,gateX,halo,line,poly,flare,rng,TAU};
})();
// Live rival. Run the bot through exactly the same flight physics, then play its recording.
Rift.rival=function(){
 let r=new Rift.Race(630631,0),intent=0,last=-1;
 let random=Rift.rng(638);
 while(!r.over){
   let g=r.list[r.i];
   if(g&&r.i!==last&&g.z-r.z<r.velocity*.305){
    last=r.i;
    let x=Rift.gateX(g,g.z);
    let misread=[5,10,16,22,26,31,39,42,48].includes(last);
    intent=misread?(x>0?-5:5):Rift.clamp(x+(random()-.5)*2.55,-6.9,6.9);
   }
   r.target=intent;
   if(r.charge===3&&[7,18,32,46].includes(r.i))r.activate();
   r.step(1/120)
 }
 return {...Rift.parse(Rift.encode(r)),bot:true}
}
