(()=>{
'use strict';
const {PI,abs,cos,sin,min,max,hypot,floor,sqrt,exp}=Math;
const {View,Scenery,Pilot,clamp,mix,soft,skies,mood,ring,bad,gold,distance,finish,gateX,halo,line,poly,flare,rng,TAU}=Rift;
class Velocity{
 constructor(bg,over,images,aux=(w,h)=>{let b=document.createElement('canvas');b.width=w;b.height=h;return b}){
  this.bg=bg;this.over=over;this.c=over.getContext('2d');this.im=images;
  this.lens=new Rift.Water(bg,images,aux);this.land=new Scenery(images);this.land.relief=this.lens.relief;this.land.mesh=this.lens.mesh;this.pilot=new Pilot(images,aux);
  let random=rng(1149);this.dust=Array.from({length:360},()=>[random(),random(),random(),random(),random()]);
 }
 buoy(c,v,r,z,s){
   const salt=floor(z/16),large=salt%4===0;
   const water=v.at(s*(9.69+.51*sin(salt*17.92+s)),.01,z),d=water[2],u=v.t*(1.45+.21*s)+salt*13.32;
   const W=d*(large?1.28:.693),H=W*1.48;
   if(W<1.1||water[0]<-W||water[0]>v.w+W||water[1]>v.h+H)return;
   c.save();c.translate(water[0],water[1]);c.rotate(v.bank);
   const alpha=soft((205-z+v.p)/108);
   c.globalAlpha=alpha;
   halo(c,0,0,W*1.39,'#021119',.85,.22);
   const bob=sin(u)*.05*W;
   c.rotate(.056*cos(u*.63));
   let im=this.im.regatta;
   c.save();c.scale(1,-.7);c.globalAlpha*=.28;
   c.drawImage(im,325,380,598,865,-W/2,-H+bob,W,H);c.restore();
   c.drawImage(im,325,380,598,865,-W/2,-H+bob,W,H);
   if(v.wx.key==='caldera'||v.wx.key==='polar'){
     c.save();c.globalCompositeOperation='multiply';c.globalAlpha*=.44;
     c.fillStyle=v.wx.key==='polar'?'#235482':'#8a3b30';
     poly(c,[[-W*.38,0],[-W*.1,-H*.93],[W*.1,-H*.93],[W*.38,0]],c.fillStyle);c.restore()
   }
   c.globalCompositeOperation='screen';
   if(large)flare(c,0,bob-H*.94,max(2,W*.41),'#ffb053',.87);
   for(let j=0;j<3;j++){
     c.beginPath();c.ellipse(0,0,W*(.51+j*.19+.057*sin(u+j)),W*(.054+j*.054),0,.3,2.94);
     c.strokeStyle=['#edfaffaa','#d3f8fe67','#fffdec39'][j];c.lineWidth=max(.48,d*.04);c.stroke()
   }
   c.restore()
 }
 floatWall(c,v,r,z,lo,hi,salt){
   const width=hi-lo,ctr=.5*(lo+hi),p=v.at(ctr,0,z),m=p[2];
   if(p[0]<-.6*width*m||p[0]>v.w+.6*width*m)return;
   const im=this.im.regatta,W=m*width,H=m*(2.97+.09*sin(salt+v.t*2.7));
   const hot=r.warp>0?'#e051ff':'#ff310e';
   c.save();c.translate(p[0],p[1]);c.rotate(v.bank);c.scale(ctr>0?-1:1,1);
   if(width<1.14){
    c.drawImage(im,319,379,605,867,-.6*W,-H*.79,1.2*W,H*.79);
    line(c,[0,0],[0,-H*.69],.34*m,hot);
    flare(c,0,-.67*H,m*.91,hot,.9);c.restore();return
   }
   // End caps keep their roundness on shorter inflatable booms.
   const px=min(W*.16,H*.25);
   const caps=(y,h)=>{
     c.drawImage(im,0,2,76,354,-W/2,y,px+.5,h);
     c.drawImage(im,75,2,1092,354,-W/2+px,y,W-px*2,h);
     c.drawImage(im,1166,2,88,354,W/2-px-.5,y,px+.5,h)
   };
   c.save();c.globalAlpha*=.34;
   c.scale(1,-.8);caps(-H,H);c.restore();
   halo(c,0,0,W*.71,'#0d0813',.88,.089);
   // A low band of broken reflected light and the shadow at the waterline.
   for(let j=0;j<8;j++){
    let f=(j+.5)/8;
    let x=sin(j*91+v.t*7)*H*.099;
    c.save();c.globalAlpha*=(1-f)*.31;
    c.drawImage(im,15,306-f*241,1224,21,x-W*.47,H*f*.86,W*.94,H*.066);c.restore()
   }
   caps(-H,H);
   c.save();c.globalCompositeOperation='screen';
   line(c,[-W*.46,-H*.868],[W*.46,-H*.868],m*.048,'#fff2d591');
   for(const side of [-1,1]){
     flare(c,side*(W/2-px*.96),-H*.866,m*.99,hot,.88);
     halo(c,side*(W/2-px),-.02*H,m*1.28,'#d7fbff',.37,.12)
   }
   halo(c,0,0,W*.58,hot,.41,.109);
   if(r.warp)halo(c,0,-H*.5,W*.81,'#a837ff',.69,.48);
   c.restore();c.restore()
 }
 spray(c,v,r){
   if(v.first||!v.s||r.velocity<35||v.wx.key==='harbour')return;
   const pulse=clamp(.29+r.velocity/277+.46*abs(r.roll));
   c.save();c.globalCompositeOperation='screen';
   for(const side of [-1,1]){
    const cold=v.wx.key==='ice'||v.wx.key==='polar';
    const tint=cold?'#c7e8ff':v.wx.key==='caldera'?'#ffb68b':'#eefffc';
    const slip=r.vx/max(100,r.velocity);
    const strength=(.63+side*r.roll*.49)*pulse;
    for(let i=0;i<56;i++){
     let [a,b,k,q,seed]=this.dust[i+(side>0?60:0)];
     const u=(a+v.t*(2.6+2.2*b))%1,dist=5.63*u+.19;
     const X=r.x+side*(1.54+dist*(.34+k*.34))-slip*dist;
     const Y=.11+(.3+1.67*q*q)*pulse*sin(u*PI);
     const p=v.at(X,Y,r.z-dist);
     if(p[1]>v.h+v.m*.04)continue;
     const alpha=strength*(1-u)*(.5+.73*sin(PI*u));
     c.globalAlpha=alpha;
     if(i%8===0)halo(c,p[0],p[1],p[2]*(.74+u*1.16),tint,.55,.52);
     else{
       const end=v.at(X+side*(.045+.09*seed),Y+.059*(.5-u),r.z-dist-.15-.24*u);
       line(c,p,end,max(.55,p[2]*(.012+.036*seed)),tint)
     }
    }
   }
   c.restore()
 }
 guidance(c,v,r){
   const g=r.list[r.i];if(!g||g.z-r.z>248)return;
   const aim=r.target, z=g.z, gap=z-r.z, x=gateX(g,z),m=v.m;
   const ok=abs(x-aim)<=g.rad-.18,golden=g.gold!==undefined&&abs(aim-g.gold)<=g.goldRad;
   const ink=golden?'#ffd553':ok?'#79fff4':'#fffcf3';
   c.save();c.lineJoin='round';c.lineCap='round';
   // Track the point where the ship will cross the next opening. The dotted
   // line feeds back continuous stick motion even when the camera is banking.
   const alpha=soft((gap-3)/16);
   if(gap>6){
    const crop=v.first?3:7;
    for(let j=0;j<9;j++){
      const z0=r.z+crop;
      const d0=1/(z0-r.z+v.eye),d1=1/(gap+v.eye);
      let u=(j+.04)/9;
      let at=f=>v.at(aim,1.94,r.z+1/mix(d0,d1,f)-v.eye);
      const a=at(u),b=at(u+.035);
      c.globalAlpha=alpha*(.98-u*.38);
      line(c,a,b,m*.0066,'#081225a8');
      line(c,a,b,m*.00365,ink)
    }
   }
   const q=v.at(aim,1.94,z),size=clamp(q[2]*1.04,m*.0125,m*.027);
   c.translate(q[0],q[1]);c.rotate(v.bank);
   c.globalAlpha=.98*alpha;
   const thick=max(1,m*.0032);
   for(let s of [-1,1]){
     let L=[s*size*1.14,-size*.17],R=[s*size*.47,-size*.17],tip=[0,size*.27];
     line(c,L,R,thick*2.4,'#04101aaa');line(c,R,tip,thick*2.4,'#04101aaa');
     line(c,L,R,thick,ink);line(c,R,tip,thick,ink)
   }
   c.restore()
 }
 runway(c,v,r){
  const k=r.sector,t=r.time,w=v.w,h=v.h,col=r.course?.color||mood[k],m=v.m,jet=r.warp>0?'#ff46ed':ring;
  const at=(...p)=>v.at(...p);
  let first=floor((r.z-v.eye+1)/4),last=first+72;
  for(let i=last;i>first;i--){
    let z=i*4; if(z-r.z<-v.eye+1)continue;
    c.globalAlpha=clamp((r.z+272-z)/96);
    for(let s of [-1,1]){
      let a=at(s*8.42,.05,z-4),b=at(s*8.42,.05,z),e=at(s*9.52,.052,z),d=at(s*9.52,.052,z-4),top=at(s*8.42,.67,z-4),up=at(s*8.42,.67,z);
      let L=a[2],tri=[top,up,e,d];poly(c,tri,i%4===0?'#616371':'#434959');
      line(c,d,e,L*.04,'#cad2e3');
      line(c,at(s*9.23,.28,z-4),at(s*9.23,.28,z),L*.12,'#141425');
      poly(c,[a,b,up,top],i%3===0?'#111622':'#060b15');
      line(c,a,b,.2*L,col+'bb');line(c,top,up,.095*L,'#bac6d8');
      line(c,at(s*8.41,.49,z-4),at(s*8.41,.49,z),.087*L,'#626c7a');
      if(i%2===0){
        let l=at(s*8.74,1.06,z-4),g=at(s*8.74,1.06,z);
        line(c,l,g,L*.088,'#222e3e');line(c,at(s*8.74,.2,z-4),l,.14*L,'#2d3447');
        line(c,l,g,L*.032,'#c2cccd')
      } else {
        line(c,at(s*8.74,1.06,z-4),at(s*8.74,1.06,z),L*.084,'#2d3944')
      }
      line(c,at(s*8.05,.1,z-4.06),at(s*8.05,.1,z),.091*L,jet);
      line(c,at(s*7.81,.1,z-4.06),at(s*7.81,.1,z),.022*L,'#d8ebff89');
      if(i%3===0){
       line(c,at(s*6.97,.04,z-2.6),at(s*6.97,.04,z),L*.16,'#fffbdfb6');
       line(c,top,at(s*8.42,1.55,z-4),L*.19,'#172130');
       line(c,at(s*8.42,1.1,z-4),at(s*8.42,1.59,z-4),L*.109,'#fffbe3');
       let b=at(s*8.42,1.48,z-4);
       flare(c,b[0],b[1],L*.92,col,.77);
      }
      if(!this.lens.gl&&!this.lens.offline&&i%2===0)line(c,at(s*2.48,0,z-2.55),at(s*2.48,0,z),L*.052,'#eeffff66')
      if(i%8===0&&i<last-7){
        let p=at(s*8.89,.26,z),p1=at(s*8.89,3.7,z),p2=at(s*8.52,4.15,z);
        poly(c,[p,p1,p2,at(s*8.63,.26,z)],'#151925');line(c,p,p1,L*.072,col);line(c,p1,p2,L*.182,'#efffff');
      }
    }
    if(i%12===0&&i<last-7){
      let p=at(0,.145,z),L=p[2];line(c,at(-8.3,.05,z),at(8.3,.05,z),L*.031,'#edf4ff26')
    }
  }
  c.globalAlpha=1;
 }
 arch(c,v,r,z,portal){
   const k=r.sector,t=r.time,u=v.at(0,.15,z),P=u[2],m=v.m;
   if(P<1)return;
   const rad=portal?9.52:10.93,col=portal?'#84fff0':(r.course?.color||mood[k]),alpha=clamp((r.z+202-z)/68);
   c.save();c.translate(u[0],u[1]);c.rotate(v.bank);c.globalAlpha*=alpha;
   let R=P*rad;
   let arc=(radius,a,b,w,clr)=>{c.lineWidth=w;c.strokeStyle=clr;c.beginPath();c.arc(0,0,radius,a,b);c.stroke()};
   arc(R,PI,2*PI,P*1.33,'#0d1119');
   arc(R+P*.54,PI,TAU,P*.2,'#78848d');
   arc(R-P*.53,PI,TAU,P*.16,col);
   for(let j=0;j<36;j++){
    let a=PI+j*PI/36;
    arc(R,a+.006,a+PI/36-.006,P*.61,j%3?'#2e3441':'#667581');
    if(j%3===0)arc(R,a+.013,a+PI/36-.012,P*.19,'#e8fcff');
   }
   c.save();c.beginPath();c.rect(-R*1.3,-R*1.32,R*2.6,R*1.32);c.clip();
   c.drawImage(this.im.phase,-1.13*R,-1.13*R,2.26*R,2.26*R);c.restore();
   if(portal){
     // A live preview of the next world is visible inside the rift.
     let next=this.im[skies[(k+1)%skies.length]];
     c.save();c.beginPath();c.arc(0,0,R*.926,0,TAU);c.clip();
     if(r.mission||k===skies.length-1){
       c.fillStyle='#001627';c.fillRect(-R,-R,2*R,2*R);
       c.fillStyle='#c7fff8';c.font='italic 1000 '+(R*.232)+'px Arial';c.textAlign='center';c.fillText('FINISH',0,-R*.29)
     }else {c.globalAlpha*=.97;c.drawImage(next,-R*2,-R*1.36,R*4,R*2)} c.restore();
     c.globalCompositeOperation='lighter';for(let i=0;i<7;i++){
       let a=t*(i%2?1.5:-.93)+i*1.44;arc(R*(.8+.025*i),a,a+1.65,max(1,P*.07),i%2?'#ffffff':'#52feff');
     }
     arc(R*.915,0,TAU,P*.35,'#9dffffdc');halo(c,0,-R*.45,1.18*R,'#36d8ff',.49)
   }
   c.restore()
 }
 timing(c,v,r,z,final){
   let p=v.at(0,0,z),u=p[2],color=final?'#ffbe58':'#72fcff';
   if(u<1)return;
   const point=(x,y)=>[u*x,-u*y];
   c.save();c.translate(p[0],p[1]);c.rotate(v.bank);
   const edge=(a,b,size,col)=>line(c,point(...a),point(...b),u*size,col);
   for(let side of [-1,1]){
     const x=side*9.16;
     edge([x,0],[x,10.22],.86,'#081222');
     edge([x-.21*side,.35],[x-.21*side,10.1],.15,'#9bb6c6');
     edge([x,.27],[x,9.01],.094,color);
     edge([x,5],[x-side*3.71,9.47],.41,'#0a121f');
     edge([x,5],[x-side*3.72,9.47],.086,color);
     flare(c,x*u,-10.46*u,1.04*u,color,.91);
   }
   edge([-9.62,9.65],[9.62,9.65],2.42,'#101625');
   edge([-9.62,10.84],[9.62,10.84],.13,'#90909a');
   edge([-9.62,8.51],[9.62,8.51],.11,color);
   edge([-8.21,.037],[8.21,.037],.132,color);
   for(let side of [-1,1])for(let j=0;j<4;j++){
    let x=side*(8.78-j*.86);
    edge([x,10.41],[x-.57*side,9.66],.23,color);
    edge([x-.57*side,9.66],[x,8.91],.23,color);
   }
   c.font='italic 900 '+1.44*u+'px Arial';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
   c.fillText(final?'최종 스프린트':'섹터 02',0,-9.53*u,10.5*u);
   c.restore()
 }
 wall(c,v,r,z,lo,hi,salt){
   if(hi-lo<.16)return;
   if(v.wx.key!=='harbour')return this.floatWall(c,v,r,z,lo,hi,salt);
   let Y=4.46+.25*sin(salt),b=v.at(lo,0,z),l=b[2],a=(x,y,d=0)=>v.at(x,y,z+d),col=r.warp>0?'#ff51eb':bad;
   let p0=a(lo,.05),p1=a(lo,Y),p2=a(hi,Y),p3=a(hi,.05),top=a(lo,Y,2.45),top2=a(hi,Y,2.45);
   let shade=c.createLinearGradient(0,p1[1],0,p0[1]);shade.addColorStop(0,'#421b26');shade.addColorStop(.42,'#230a19');shade.addColorStop(1,'#791925');
   poly(c,[p0,p1,p2,p3],shade);poly(c,[p1,p2,top2,top],'#596478');
   poly(c,[p1,top,a(lo,0,2.45),p0],'#381121');poly(c,[p2,top2,a(hi,0,2.45),p3],'#211120');
   poly(c,[p0,p1,p2,p3],shade);
   c.save();c.translate(p1[0],p1[1]);c.rotate(v.bank);
   if(hi<=1){c.translate((hi-lo)*l,0);c.scale(-1,1)}
   let pic=this.im.barricade,ww=hi-lo,count=Math.max(1,Math.round(ww/8.9));
   for(let i=0;i<count;i++){
    let W=ww/count;
    c.drawImage(pic,0,0,Math.min(pic.width,pic.width*(W/6.4)),pic.height,i*W*l,0,l*W+1,l*Y)
   }
   c.restore();
   for(let x of [lo+.14,hi-.14]){
    line(c,a(x,0),a(x,Y),l*.38,'#242537');line(c,a(x,.12),a(x,Y-.1),l*.17,col);
    let p=a(x,Y);flare(c,...p.slice(0,2),l*1.83,col,.94);
   }
   let center=a((lo+hi)*.5,Y*.54),R=l*.58;
   c.save();c.translate(center[0],center[1]);c.rotate(v.bank);
   if(hi-lo>2.1){
     c.fillStyle='#21020eef';c.beginPath();c.arc(0,0,R*1.37,0,TAU);c.fill();
     line(c,[-R*.54,-R*.54],[R*.54,R*.54],R*.34,'#fff3eb');
     line(c,[-R*.54,R*.54],[R*.54,-R*.54],R*.34,'#fff3eb')
   }
   c.restore();
   c.save();c.globalCompositeOperation='lighter';let P=a((lo+hi)*.5,-.3);
   halo(c,P[0],P[1],(hi-lo)*l*.76,col,.48,.32);c.restore()
 }
 goldGate(c,v,r,g){
   const P=v.at(g.gold,2.06,g.z),R=P[2]*g.goldRad,A=r.time*v.s;
   c.save();c.translate(P[0],P[1]);c.rotate(v.bank);
   const arc=(s,a,b,line,color)=>{
     c.strokeStyle=color;c.lineWidth=max(.83,R*line);
     c.beginPath();c.arc(0,0,s*R,a,b);c.stroke()
   };
   arc(1,0,TAU,.32,'#432208');arc(1.08,0,TAU,.14,'#ffc43e');
   arc(.98,0,TAU,.115,'#ffffdb');arc(.89,0,TAU,.063,'#ff940a');
   for(let j=0;j<12;j++){
    let t=TAU*j/12+A*1.31;
    arc(1.2,t,t+.33,.11,j%3?'#ffaf1d':'#fff6ae')
   }
   c.save();c.scale(R*.48,R*.48);
   const bolt=[[.08,-1.15],[-.7,.16],[-.08,.16],[-.36,1.17],[.72,-.25],[.109,-.25],[.42,-1.15]];
   poly(c,bolt,'#ffe247');c.lineJoin='round';c.strokeStyle='#93420e';c.lineWidth=.086;c.stroke();
   c.restore();c.globalCompositeOperation='lighter';
   halo(c,0,0,R*1.58,'#ff8700',.47);
   arc(1.12,0,TAU,.52,'#ff911332');
   flare(c,0,-R,R*.8,'#ffc518',.85);
   halo(c,0,R,R*1.59,'#ffab12',.8,.27);
   c.restore();
   for(let j=0;j<3;j++){
     let d=g.z-5-3*j;if(d<r.z-4)continue;
     let p=v.at(g.gold,.16,d+1.38);
     for(let side of [-1,1])line(c,p,v.at(g.gold+side*.74,.16,d),p[2]*.176,'#ffda4a')
   }
 }
 gate(c,v,r,g){
   let x=gateX(g,r.z),z=g.z,p=v.at(x,1.94,z),l=p[2],R=l*g.rad,T=r.time;
   if(g.gold!==undefined){
     const pair=[[x-g.rad,x+g.rad],[g.gold-g.goldRad,g.gold+g.goldRad]].sort((a,b)=>a[0]-b[0]);
     this.wall(c,v,r,z,-8.42,pair[0][0],g.j);
     this.wall(c,v,r,z,pair[0][1],pair[1][0],g.j);
     this.wall(c,v,r,z,pair[1][1],8.42,g.j);
     this.goldGate(c,v,r,g);
   }else if(!g.open){
     let L=x-g.rad,H=x+g.rad;
     if(!g.choice||x<=0)this.wall(c,v,r,z,-8.42,L,g.j);
     else this.wall(c,v,r,z,-3.12,L,g.j);
     if(!g.choice||x>0)this.wall(c,v,r,z,H,8.42,g.j);
     else this.wall(c,v,r,z,H,3.12,g.j)
   }
   c.save();c.translate(p[0],p[1]);c.rotate(v.bank);
   const arc=(s,a,b,th,col)=>{c.lineWidth=max(1,l*th);c.strokeStyle=col;c.beginPath();c.arc(0,0,R*s,a,b);c.stroke()};
   c.save();let cutoff=1.94*l;
   c.beginPath();c.rect(-1.42*R,-1.42*R,2.84*R,1.42*R+cutoff);c.clip();
   let P2=v.at(x,1.94,z+1.3);
   c.drawImage(this.im.phase,(P2[0]-p[0])-R*1.18,(P2[1]-p[1])-R*1.18,2.36*R,2.36*R);
   c.rotate(T*.43);
   c.drawImage(this.im.phase,-R*1.21,-R*1.21,R*2.42,R*2.42);c.restore();
   // Brushed metal frame, inner glass strip and moving marker lights.
   const metal=c.createLinearGradient(0,-R,0,R);
   for(const [at,col] of [[0,'#f6ffff'],[.115,'#44556c'],[.26,'#0c1b26'],[.44,'#9cb5c3'],[.52,'#273547'],[.86,'#102435'],[1,'#e7faff']])metal.addColorStop(at,col);
   const a0=-PI*1.224,a1=PI*.224;
   arc(1.046,a0,a1,.59,'#081824');
   arc(1.046,a0,a1,.49,metal);
   arc(1.021,a0,a1,.335,'#063245');
   arc(1,-PI*1.235,PI*.235,.233,'#01efff');
   arc(.987,-PI*1.235,PI*.235,.093,'#f4fffe');
   for(let j=0;j<16;j++){
      let a=(j/16*TAU-T*.9)%TAU;if(sin(a)>.64)continue;
      arc(1.115,a,a+.155,.057,'#3dfff0')
   }
   c.globalCompositeOperation='lighter';
   arc(1,-PI*1.23,PI*.23,.49,'#15fdff48');halo(c,0,0,R*1.18,ring,.24);
   flare(c,0,-R,R*.62,ring,.79);halo(c,0,R*.8,R*1.06,ring,.8,.35);
   let diamond=R*(.187+.034*cos(T*7)),w=diamond*(.64+.31*abs(sin(T*5)));
   poly(c,[[0,-diamond],[w,0],[0,diamond],[-w,0]],'#39fff5');poly(c,[[0,-diamond],[w,0],[0,diamond]],'#fff');
   halo(c,0,0,diamond*2,ring,.53);c.restore();
   // Glowing guide fins lie within the moving opening.
   for(let k=0;k<3;k++){
     let Z=z-5-k*3;if(Z<r.z-5)continue;
     let P=v.at(x,.16,Z+1.38);
     for(let s of [1,-1])line(c,P,v.at(x+s*.77,.16,Z),P[2]*.149,'#98ffffbf')
   }
 }
 motes(c,V,r){
  const m=V.m,t=r.time,jet=r.warp>0,force=clamp(r.velocity/194,.46,1.7);
  const {key,intensity,wind,spray,rain,shock}=V.wx;
  const sea=key==='harbour',frost=key==='ice'||key==='polar',fall=key==='islands',hot=key==='caldera';
  const count=sea?352:frost?344:jet?321:fall?219:236;
  c.save();
  c.globalCompositeOperation='screen';
  if(sea&&shock>.01){
    halo(c,V.w*.3,0,V.h*1.4,'#bdcfff',.26*shock);
    halo(c,V.w*.3,V.h*.33,V.h,'#83bdff',.16*shock)
  }
  // Moving banks of spray, powder, ash and blowing sand cross the waterline.
  const tint=sea?'#799ec5':frost?'#afdfff':fall?'#f5ffeb':hot?'#f89c77':'#ffbc72';
  for(let j=0;j<9;j++){
    const u=(r.z*.0036+.1674*j)%1,dir=j%2?-1:1;
    const A=V.at(dir*(18+cos(7*j+t)*10),1+2.8*sin(.83*t+j),V.p+(1-u)*172);
    halo(c,A[0],A[1],A[2]*(11+u*24),tint,sin(PI*u)*intensity*(fall?.32:.16),.36+.18*sin(4*j))
  }
  for(let i=0;i<count;i++){
    const [a,b,u,q,s]=this.dust[i];
    const D=1.025-((u+r.z*(.0045+.0024*q))%1),z=1/D;
    const x=(a-.5)*V.w*1.14*z,y=(b-.5)*V.h*1.16*z;
    const X=V.ox+x+m*(frost?.13*sin(t*1.21+13*b):hot?.068*sin(t*2+10*b):0);
    const Y=V.oy+y+m*(sea?.33*sin(2*t+6*q):frost?.112*sin(t+q*6):hot?.145*cos(t*2+12*s):0);
    if(X<0||Y<0||X>V.w||Y>V.h)continue;
    const near=clamp(1.25-D),k=m*(.00094+.00181*q);
    if(jet&&i%3===0){
      c.globalAlpha=(.19+.57*q)*near;
      line(c,[X,Y],[X+x*.43*s,Y+y*.43*s],k*1.13,i%2?'#924fff':'#53fcef');continue
    }
    if(sea){
      const l=force*(.013+.13*s)*near;
      c.globalAlpha=(.16+.52*q)*near*rain;
      line(c,[X,Y],[X+x*l-.022*m*(.29+wind),Y+y*l+m*(.014+.058*s)],k*.81,i%5?'#badcff':'#ffb3e0');
    }else if(frost){
      c.globalAlpha=(.28+q*.63)*(.58+intensity*.42)*near;
      const L=m*(.00092+.0043*q)*near;
      if(i%4===1){
       c.fillStyle='#effdff';c.beginPath();c.arc(X,Y,L*.91,0,TAU);c.fill()
      }else line(c,[X,Y],[X+x*.061*s*force+m*.01*wind,Y+y*.061*s*force+m*.005],L,'#ecfaff')
    }else if(hot){
      c.globalAlpha=.18+.69*q;
      line(c,[X,Y],[X+x*.098*s*force,Y+y*.098*s*force-m*.016],k*near*1.52,i%4?'#ff7818':'#ffe36b');
      if(i%4===0)halo(c,X,Y,m*.012,'#ff3408',.71)
    }else if(fall&&spray>.05&&i%3!==0){
      c.globalAlpha=spray*.73*near;
      c.fillStyle='#effdff';c.beginPath();c.arc(X,Y,k*near,0,TAU);c.fill()
    }else if(i%3===0){
      c.globalAlpha=(.2+.49*q)*near;
      line(c,[X,Y],[X+x*.047*force*s,Y+y*.047*force*s],k,fall?'#ffeabc':'#ffcc94')
    }else if(fall&&i%7===0&&abs(x)>V.w*.22){
      // A handful of leaves peel off the river bank in the slipstream.
      c.save();c.globalCompositeOperation='source-over';c.globalAlpha=near*.91;
      c.translate(X,Y);c.rotate(t*(3+5*q)+30*u);
      c.fillStyle=i%3?'#8c9a1f':'#ffd263';c.beginPath();
      c.ellipse(0,0,k*5,k*(.4+1.39*abs(sin(t*11+i))),0,0,TAU);c.fill();
      line(c,[-k*4,0],[k*4,0],k*.49,'#ebda6b');c.restore()
    }
  }
  c.restore()
 }
 frame(r,menu=false,calm=false,live=false){
  let w=this.bg.width,h=this.bg.height,c=this.c,lens=this.lens,v=new View(r,w,h,calm,menu),k=r.sector,t=r.time,m=v.m;
  let fog=r.course?.color||mood[k],sun=r.course?.sky||skies[k];
  let world=lens.begin();this.land.mesh=lens.mesh;
  this.land.background(world,v,r,menu);lens.finish(v,r,this.im.tarmac);
  c.resetTransform();c.clearRect(0,0,this.over.width,this.over.height);
  c.scale(this.over.width/w,this.over.height/h);
  c.save();c.globalCompositeOperation='lighter';halo(c,w*.5,v.oy,m*.78,fog,.082,.24);c.restore();
  if(v.wx.key==='harbour')this.runway(c,v,r);
  else for(let i=floor((v.p+204)/16);i*16>v.p-v.eye+2;i--){
   if(abs(r.list[r.i]?.z-i*16)<5||abs(r.list[r.i+1]?.z-i*16)<5)continue;
   const change=sin(i*5.3+v.wx.map.seed);
   for(const s of [-1,1]){
     if(i%4!==0&&(s*change<.12||i%4===2))continue;
     const z=i*16+(i%4?change*3.1:0);
     if(z>v.p-v.eye+2)this.buoy(c,v,r,z,s)
   }
  }
  c.save();c.globalCompositeOperation='lighter';
  let van=v.at(0,0,r.z+154);halo(c,van[0],van[1],m*.51,fog,.126,.14);
  if(v.sun){
   let [sx,sy]=v.sun,alpha=(r.course||Rift.levels[k]).theme==='islands'?.61:.29;
   alpha*=v.light;
   if(v.wx.key==='islands'||v.wx.key==='canyon'){
     const haze=v.wx.spray, noon=.78+.22*sin(t*.94);
     halo(c,sx,sy,h*.39,fog,.22*alpha*noon);
     // Backlight becomes visible as the craft passes a bank of spray.
     if(v.wx.key==='islands'&&v.s&&haze>.02&&sx>-w*.3&&sx<w*1.3){
       let g=c.createLinearGradient(sx,sy,v.ox,v.oy+h*.15);
       g.addColorStop(0,'#ffefafee');g.addColorStop(1,'#e2eaf000');
       c.save();
       for(let j=0;j<12;j++){
         const x=v.ox+h*(.28*sin(j*13.2)+.1*cos(t*.31))+(v.ox-sx)*.7;
         c.globalAlpha=alpha*haze*(.08+.092*sin(j)**2);
         poly(c,[[sx,sy],[x,v.oy+h*.3],[x+.02*h*(1.1+sin(j*12)),v.oy+h*.3]],g)
       }
       c.restore()
     }
   }
   flare(c,sx,sy,h*.107,fog,alpha);
   if(v.s)for(let [u,l,clr] of [[.55,.029,'#ffc08a'],[1.35,.041,'#8db8ff'],[1.61,.08,'#ff9873'],[1.81,.024,'#ffe1ca']]){
    let px=sx+(w*.5-sx)*u,py=sy+(h*.5-sy)*u;
    halo(c,px,py,h*l,clr,alpha*.17)
   }
  }
  c.restore();
  let items=[];
  if(r.splits){
    r.splits.forEach((z,j)=>{if(z>r.z&&z<r.z+240)items.push([z,3+j])})
  }else for(let j=floor(r.z/750)+1;j*750<r.z+200;j++)if(j*750%distance!==0&&(!r.mission||j*750<r.mission.end-130))items.push([j*750,0]);
  let portal=r.mission?.end??(k+1)*distance;
  if(portal-r.z<219)items.push([portal,2]);
  for(let j=r.i;j<r.list.length;j++){
    let g=r.list[j];if(g.z>r.z+299||g.k!==k)break;items.push([g.z,1,g]);
  }
  items.sort((a,b)=>b[0]-a[0]);
  for(let [z,type,g]of items){
    c.save();c.globalAlpha=clamp(((type===1?299:242)-z+r.z)/62);
    if(type>=3)this.timing(c,v,r,z,type===4);else if(type===1)this.gate(c,v,r,g);else this.arch(c,v,r,z,type===2);
    c.restore()
  }
  if(!calm){
   this.motes(c,v,r);this.spray(c,v,r);
   if(v.shade>.001){
     c.save();
     let shade=c.createLinearGradient(0,0,0,h);
     shade.addColorStop(0,'#00112563');shade.addColorStop(.44,'#04162c02');shade.addColorStop(1,'#030c24a1');
     c.globalAlpha=v.shade;c.fillStyle=shade;c.fillRect(0,0,w,h);
     c.restore()
   }
  }
  if(live)this.guidance(c,v,r);
  let p=v.at(r.x,1.77+.06*sin(14*t),r.z),width=p[2]*(menu?6.45:4.53);
  let a=v.at(r.x,.04,r.z);
  if(!v.first){
  c.save();c.translate(a[0],a[1]);c.rotate(v.bank);
  halo(c,0,0,width*.68,'#020111',.92,.26);
  c.globalCompositeOperation='lighter';halo(c,0,p[2]*.76,width*.41,r.warp?'#d425ff':'#00ceff',.68,.43);c.restore();
  }
  if(r.ghost&&r.ghostZ>-1&&r.z<r.ghost.end){
    let q=v.at(r.ghostX,2.7,r.z+(v.first?12:0)+clamp(7+(r.ghostZ-r.z)*.116,3.4,42));
    this.pilot.paint(c,{roll:0,warp:0},q[0],q[1],q[2]*3.32,t,true);
    c.save();c.font='bold '+max(11,m*.02)+'px Arial';c.fillStyle='#fff2b6';c.textAlign='center';c.fillText((r.ghost.label||'RIVAL').toUpperCase(),q[0],q[1]-q[2]*.8);c.restore();
  }
  if(r.flick>0&&!calm){
    let u=1-r.flick;for(let j=0;j<8;j++){c.save();c.globalAlpha=(1-u)*.24;c.beginPath();c.ellipse(p[0],p[1],width*(.6+u*4+j*.05),width*(.18+u*2),v.bank,0,TAU);c.lineWidth=m*.007;c.strokeStyle=j%2?'#f9b1ff':ring;c.stroke();c.restore()}
  }
  // Curved ion trails follow angular velocity and decay aft.
  if(!v.first&&!calm){
   c.save();c.translate(p[0],p[1]);c.rotate(r.roll*.79);c.globalCompositeOperation='lighter';
   for(let side of [-1,1]){
    let off=side*width*[.133,.145,.153,.135][r.craft||0]-width*r.roll*.064,start=width*.08,len=width*(r.warp?1.2:.93);
    let g=c.createLinearGradient(off,start,off,len);g.addColorStop(0,'#cdffff92');g.addColorStop(.21,r.warp?'#dd74ff65':(Rift.Campaign?.fleet[r.craft||0]?.flame||'#27e1ff')+'61');g.addColorStop(1,'#59cfff00');
    for(let n=0;n<5;n++){
     let dx=off+n*width*.006,ex=dx+width*(side*.15-r.roll*.6);
     c.beginPath();c.moveTo(dx,start);c.quadraticCurveTo(dx,start+len*.43,ex,start+len);c.strokeStyle=g;c.lineWidth=width*(n? .007:.042);c.stroke()
    }
   }c.restore()
  }
  if(!v.first&&r.velocity>110&&!calm){
   // Vapor condenses over the wing tips under lateral load.
   c.save();c.translate(p[0],p[1]);c.rotate(r.roll*.79);
   let power=clamp(abs(r.roll)*1.42+(r.warp?.41:0));
   if(power>.02){
     c.globalCompositeOperation='screen';
     for(let d of [-1,1]){
       let x=d*width*.46,y=width*.045,L=width*(.27+power*.51);
       let g=c.createLinearGradient(0,y,0,y+L);
       g.addColorStop(0,'#e6ffffc9');g.addColorStop(1,'#a9d7ff00');c.globalAlpha=power*.85;
       c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+d*width*.02,y+L*.37,x+width*(.12*d-.59*r.roll),y+L);c.lineWidth=width*.009;c.strokeStyle=g;c.stroke()
     }
   } c.restore()
  }
  if(!v.first)this.pilot.paint(c,r,p[0],p[1],width,t,false,calm,v);
  else{
   c.save();
   let W=max(w*1.045,min(h*1.18,w*1.47)),H=clamp(W*.5,h*.74,h*.96);
   c.translate(.5*w,h+v.s*h*(.012+.006*sin(r.time*24)));
   c.rotate(-v.s*r.roll*.038);
   c.drawImage(this.im.canopy,-W*.5,-H,W,H);
   c.save();c.globalCompositeOperation='screen';
   for(let side of [-1,1]){
     let fall=clamp(.35+.19*cos(r.z*.056+side)+.24*v.wx.intensity);
     halo(c,W*.39*side,-H*.104,.213*W,fog,fall*.57,.26);
     // Ambient sky light along the two curved edges of the windscreen.
     c.beginPath();c.moveTo(w*.48*side,0);
     c.quadraticCurveTo(w*.435*side,-h*.36,w*.582*side,-h*.68);
     c.strokeStyle=fog+'32';c.lineWidth=m*.003;c.stroke()
   }
   c.restore();
   c.save();c.translate(-W*.117,-H*.093);c.rotate(-v.bank-r.roll*.23);
   let q=min(w,h)*.026;
   line(c,[-q,-q*.1],[q,-q*.1],q*.069,'#abfff5');c.restore();
   let needle=-3.77+clamp(r.velocity/310)*4.6,xx=W*.149,yy=-H*.094;
   line(c,[xx,yy],[xx+cos(needle)*W*.029,yy+sin(needle)*H*.052],m*.0027,'#ffbd42');
   c.globalCompositeOperation='lighter';
   for(let s of [-1,1]){halo(c,s*W*.148,-H*.076,W*.137,r.warp?'#a548ff':ring,.118+r.flash*.4,.6)}
   c.restore()
  }
  const hit=r.hit>0,shift=r.warp>0,burn=hit?r.hit/.61:shift?min(1,r.warp*2):r.flash/.42;
  if(burn>0){
   c.save();let g=c.createRadialGradient(p[0],p[1],m*.24,p[0],p[1],hypot(w,h)*.69);
   let color=hit?bad:shift&&!r.gleam?'#8a30ff':r.gleam?gold:ring;g.addColorStop(0,color+'00');g.addColorStop(1,color+'be');
   c.globalAlpha=burn*.48;c.fillStyle=g;c.fillRect(0,0,w,h);
   c.globalCompositeOperation='lighter';
   if(!calm)for(let i=0;i<(hit?120:83);i++){
    let [a,b,d,s,u]=this.dust[359-i],dist=(1-burn)*m*(.49+b),x=cos(TAU*a)*dist,y=sin(TAU*a)*dist;
    if(shift){x+=m*(d-.5)*2;y+=m*(s-.5)*2}
    c.globalAlpha=burn*(.21+d*.45);
    line(c,[p[0]+x,p[1]+y],[p[0]+x*1.13,p[1]+y*1.17],m*(.001+.006*u),hit?'#ff981b':r.gleam?'#ffd337':shift?'#ba73ff':'#8effff')
   }
   c.restore()
  }
  if(!r.won&&(r.port>0||portal-r.z<44)){
   c.save();c.globalAlpha=clamp(max(r.port**3,1-(portal-r.z)/44))*(calm?.24:1);c.fillStyle='#e6ffff';c.fillRect(0,0,w,h);c.restore()
  }
  let g=c.createLinearGradient(0,0,0,h);
  for(let [u,clr]of [[0,'#01040fa1'],[.25,'#01041200'],[.74,'#01041200'],[1,'#01031485']])g.addColorStop(u,clr);
  c.fillStyle=g;c.fillRect(0,0,w,h);
 }
}
Rift.Velocity=Velocity;
})();
