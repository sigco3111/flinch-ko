(()=>{
'use strict';
const {sin,cos,PI,min,max,abs,sqrt,exp,pow}=Math, TAU=2*PI;
const sat=x=>max(0,min(x,1)),mix=(a,b,t)=>a+(b-a)*t, smooth=x=>sat(x)**2*(3-2*sat(x));
const palette=['#ffae62','#ff588a','#51faff','#ba97ff'];
const names=['Fastball','벤드 잇','하이 바운스','헤비 스핀','골드 러시','Redline','나이트 드리프트','롱 홀','불릿 트레인','Overdrive','Puffer','Orca','Angler','에잇 암즈','그레이트 화이트','Meteor','Satellite','퍼스트 콘택트','Meltdown','파이널 덕','슈거 크래시'];
const places=['애프터 아워즈','네온 마일','디 어비스','제로 그래비티'],worlds=['stadium','tokyo','sea','space','hero'];
const arena=id=>Math.min(3,Math.floor(id/5));
const score=ms=>ms>0&&ms<=500?1002-ms*2:0;
const grade=ms=>ms<=0?'IMPACT':ms>500?'너무 일러요':ms<=50?'아이스 콜드':ms<=100?'PERFECT':ms<=200?'GREAT':'SAFE';
function rand(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function halo(c,x,y,r,color,alpha=1,flat=1){
  if(r<1||alpha<=.001)return;
  c.save();c.globalAlpha=min(1,alpha);c.translate(x,y);c.scale(1,flat);
  let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(.26,color+'66');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,2*r);c.restore();
}
function streak(c,x,y,dx,dy,w,clr){
 c.strokeStyle=clr;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
}
function lighting(c,x,y,r,color,alpha){
  halo(c,x,y,r,color,alpha);halo(c,x,y,r*1.67,color,alpha*.74,.052);halo(c,x,y,r*.3,'#fffdeb',alpha*1.7,.38);
}
function pose(id,ms,dur,time,w,h,sign=1,dodge=0,reduced=false){
  let a=arena(id),m=min(w,h),u=sat(1-ms/dur),f=ms/1000,damp=reduced?.2:1;
  let speed=[7.6,8.4,6.4,9.4,9,5.1,5,5.3,7.7,5.15,5.6,5.3,5.6,5.3,5.8,8,6.6,5.9,8.1,6.6,6.1][id];
  let reach=[1.46,1.51,1.6,1.63,1.67,2.02,2.17,1.52,1.6,1.92,1.61,1.95,1.45,1.76,1.81,1.55,1.64,2.13,1.6,1.56,1.5][id];
  let feint=(id%5===4||id===6||id===17||id===11)?.21:.07;
  let travel=1+speed*f*(1+feint*sin(u*PI*(id%3+2))*smooth(f*3));
  let size=reach/max(.29,travel),r=m*size*.5;
  let x=w*.5,y=h*.47,yaw=0,pitch=0,spin=0;
  let arc=m*sign*damp*smooth(f*3),t=time;
  if(a===0){
    let curve=[.055,.25,.11,-.105,-.24][id];
    x+=arc*curve*sin(u*PI*1.34+.44);
    y+=m*(.05*(1-u)-damp*[.21,.15,.31,-.1,.19][id]*(id===2?abs(sin(PI*2.5*u)):sin(PI*u)))*smooth(f*3);
    yaw=sign*f*[2.7,-4,1.4,.64,4][id];
    pitch=f*[4,2.7,4.5,5.6,3][id];spin=sign*f*[2.6,2.2,1.5,.22,3.2][id];
  }else if(a===1){
    let lane=[.21,.29,.15,0,.23][id-5];
    x+=arc*lane*sin(u*PI*(id===6?2.6:1.3)+.65);
    yaw=sign*lane*.49*cos(u*5)*smooth(f*2);pitch=-.022;spin=.012*sin(t*9);
    y=h*.542-r*[.13,.19,.51,.57,.38][id-5]+m*(.002+size*.004)*sin(t*23);
  }else if(a===2){
    let sw=sin(5.8*t+id);
    x+=arc*(.22*sin(4.7*u+id)+.032*sw);
    y+=m*(.08*cos(5*u+id)+.033*sw)*smooth(f*2);
    yaw=sign*(.12*sw+.105*sin(6*u))*damp;spin=.15*sin(t*4.1+id)*damp;pitch=.087*sin(t*4.5)*damp;
  }else{
    x+=arc*.24*sin(6*u+id*2.32);y+=arc*.155*cos(5.2*u+id*.86);
    yaw=[.27*sin(t*1.9),.45*cos(t*2),.23*cos(t*4),f*1.27,.27*sin(t*3),t*2.25][id-15];
    pitch=(id===20?.46:.24)*cos(t*2.6);
    spin=id===17||id===19?.27*sin(t*4):sign*(id===18?.5:1.8)*f;
  }
  if(dodge){
    let p=smooth(dodge);x+=sign*p*(w*.74+min(3*m,r*1.6));y-=p*m*.09;
    spin+=p*sign*(a===1?.08:.66);yaw+=p*sign*.24;r*=1+p*.35;
  }
  return {x,y,r,spin,yaw,pitch,time,ms,lens:min(.52,r/m*.47),light:id===18?1.16:1};
}
function cracks(c,w,h,age,sig){
  let rng=rand(sig+1831),m=min(w,h),x=w*.51,y=h*.46;
  c.save();c.globalAlpha=sat(1.15-age*.9);
  for(let i=0;i<22;i++){
    let a=(i+rng()*.9)*TAU/22,r=0,px=x,py=y;
    for(let j=0;j<14;j++){
      a+=(rng()-.49)*.32;r+=m*(.009+.1*rng())*smooth(age*16);
      let ex=x+cos(a)*r,ey=y+sin(a)*r,z=m*(.001+rng()*.003)/(1+j*.37);
      streak(c,px,py,ex-px,ey-py,z*2.7,'#07152594');streak(c,px+z,py+z,ex-px,ey-py,z,'#e3fbffe0');
      if(rng()<.39)streak(c,ex,ey,cos(a+.64)*m*.075,sin(a+.64)*m*.075,.57*z,'#e1feffcb');
      px=ex;py=ey;
    }
  }
  c.restore();
}
class Stage {
  constructor(bg,over,images,aux=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a}){
    this.bg=bg;this.over=over;this.c=over.getContext('2d');this.images=images;this.r=new FlinchLens(bg,images,aux);
    let rnd=rand(177);
    this.dust=Array.from({length:420},()=>[rnd()-.5,rnd()-.5,rnd(),rnd(),rnd(),rnd()]);
  }
  particles(c,w,h,t,a,q,p,impact,calm){
    const m=min(w,h),bright=a===1||a===2||a===4,depth=a===4?.32:1;
    let n=calm?43:a===1?365:a===2||a===4?195:300, colors=['#ffd38f','#a2ddff','#a3faff','#ffdfbf','#b5edff'];
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){
      let [x,y,z,r,b,k]=this.dust[i];
      z=1.02-((z+t*(calm?.01:a===4?.029:.085)*depth+q*.36)%1);
      if(a===2||a===4)y=((y+12-t*.035*(k+.25))%1)-.5;
      let X=w*.5+x*w*1.98/z,Y=h*.495+y*h*1.8/z;
      if(a===1){Y=h*((20+y+t*(.58+k*.6))%1);X=w*(x+.5)+(Y-h*.5)*-.12}
      if(X< -25||X>w+25||Y< -22||Y>h+24)continue;
      let rad=min(m*.025,m*(.00065+.00155*r)/z),alpha=(.1+b*.63)*min(1,z*4);
      if(a===1) {
        c.globalAlpha=alpha*.72;streak(c,X,Y,rad*1.9,-rad*(5+11*r),min(2,.24*rad),i%4?'#b5dcff':'#ff85bb');continue;
      }
      if(a===2||a===4){
        X+=sin(r*18+t)*m*.019;c.globalAlpha=alpha*.6;
        if(i%4===0){let s=rad*1.95;c.strokeStyle=colors[a];c.lineWidth=max(.7,s*.13);c.beginPath();c.arc(X,Y,s,0,TAU);c.stroke();
          c.lineWidth=s*.27;c.beginPath();c.arc(X,Y,s*.76,3.85,5.1);c.stroke()}
        else halo(c,X,Y,rad*1.52,colors[a],alpha*.67);
      }else{
        c.globalAlpha=alpha*.9;
        if(a===0&&i%4===0)halo(c,X,Y,rad*2.4,colors[a],alpha*.56);
        else streak(c,X,Y,(X-w*.5)*(.004+q*.21),(Y-h*.47)*(.004+q*.21),min(2,rad*.7),i%4?colors[a]:'#bbebff');
      }
    }
    if(q>.02&&!calm){
      for(let i=0;i<155;i++){
        let [x,y,z,r,b,k]=this.dust[i],ang=z*TAU,dist=(.26+((k+t*.93)%1)*.62)*m;
        let s=sin(ang),co=cos(ang),l=dist*(.02+.34*b)*q;
        c.globalAlpha=r*q*.53;streak(c,w*.5+co*dist,h*.48+s*dist,co*l,s*l,m*(.0004+.002*k),i%5?'#e7fbff':palette[a]);
      }
    }
    c.restore();
  }
  render(S){
    let {id=0,ms=2000,dur=2000,time:t=0,sign=1,home=false,age=-1,ok=false,calm=false,cx=0,cy=0,idle=false}=S;
    let a=home?4:arena(id),w=this.bg.width,h=this.bg.height,m=min(w,h),c=this.c,r=this.r;
    const hit=age>=0&&!ok&&ms<=0,skip=age>=0&&!hit,fly=calm?0:(skip?sat((age-.047)/.38):0);
    let left=hit?max(-38,-age*650):skip?ms*max(.07,1-age*4.6):ms;
    let p=pose(id,left,dur,t,w,h,sign,fly,calm);
    let q=idle||home?0:sat(1-left/680)**2*(age>=0?1-smooth(age*2.08):1);
    let shake=calm?0:hit?.037*m*exp(-age*8):q*m*(a===1?.003:.0015);
    let z=calm?0:1;
    let view={cx:z*(.009*sin(t*.83)+.017*cx),cy:z*(.008*cos(t*.77)+.012*cy),forward:z*(.012*sin(t*1.13)+q*.056),
      zoom:home?1.09:1.12,roll:z*(.006*sin(t*1.51)+sign*(skip?sin(fly*PI)*.063:.021*q)),
      dx:shake*cos(147*t),dy:shake*sin(124*t),offset:home?-.015:0};
    if(home){view.zoom=1.12;if(w/h>=1.5&&this.over.height/(globalThis.devicePixelRatio||1)<481){view.dx=.178*w;view.zoom=1.48}if(w/h<.78){view.zoom=.865;view.offset=-.132;}}
    if(!idle&&!home&&(a===1||a===0)){
      let ground=a===0?h*.555+p.r*.58:p.y+p.r*[.545,.66,1.12,1.1,.87][id-5];
      view.shadow={x:p.x,y:ground,r:p.r*(a===0?.85:1.34),ry:p.r*.18+m*.013};
    }
    r.begin();r.world(worlds[a],view);
    if(!idle&&!home&&fly<1)r.model(id,p);
    r.finish();
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.over.width,this.over.height);
    c.scale(this.over.width/w,this.over.height/h);c.save();
    if(home){let shade=c.createLinearGradient(0,h*.43,0,h*.8);shade.addColorStop(0,'#01081100');shade.addColorStop(1,'#010811');c.fillStyle=shade;c.fillRect(0,h*.43,w,h*.57)}
    c.globalCompositeOperation='lighter';
    if(a===0){halo(c,w*.5,h*.399,m*.34,'#fe8932',.32,.32);
      for(let s of [-1,1])lighting(c,w*.5+s*m*.588,h*.16,m*.34,'#cfeaff',.37+.11*sin(t*2.8+s))}
    if(a===2||a===4){
      halo(c,w*.37,0,m*.8,'#09d8f3',.33+.06*sin(t));
      for(let j=0;j<8;j++){
        let x=w*.36+m*(j-4)*.072,l=h*(.43+.18*cos(j));
        let g=c.createLinearGradient(0,0,0,l);g.addColorStop(0,'#bbffff14');g.addColorStop(1,'#4cdeff00');c.fillStyle=g;
        c.beginPath();c.moveTo(x,0);c.lineTo(x+m*.045,0);c.lineTo(x+m*((j-3)*.12+.06*sin(t+j)),l);c.fill();
      }
    }
    if(a===3)lighting(c,w*.5+max(w,h*1.5)*.36,h*.8,m*.31,'#ff941d',.70);
    if(!idle&&!home&&fly<1){
      const {x,y,r:R}=p;
      if(a===1){
        let off=[.64,.636,.7,.595,.36][id-5],high=[.01,-.135,.37,-.066,-.365][id-5];
        for(let s of [-1,1]){
          let X=x+s*R*off,Y=y+R*high;
          lighting(c,X,Y,R*.4+m*.052,id===9?'#ff981b':'#bbdcff',.85);
          halo(c,X,y+R*1.34,min(R*.28,m*.14),'#fea9bf',.34,3.6);
        }
        if(id===8)lighting(c,x,y-.90*R,.31*R,'#d4f7ff',1);
      }
      if(id===12)lighting(c,x+R*.425,y-.7*R,R*.4,'#25eeff',1);
      if(id===17)lighting(c,x,y+.14*R,R*.47,'#16d1fc',.93);
      if(id===4||id===15||id===18){
        halo(c,x,y,R*1.57,'#ff5100',.24);
        for(let i=0;i<110;i++){
          let [u,v,A,B,K,L]=this.dust[i],ang=A*TAU+t*.38,life=(K+t*1.63)%1;
          let dx=cos(ang)*R*(.88+.86*life),dy=sin(ang)*R*(.88+.84*life);
          c.globalAlpha=(1-life)*B*.95;
          streak(c,x+dx,y+dy,dx*.077,dy*.077,max(.6,m*.003*L),'#ff992b');
          if(i%4===0)halo(c,x+dx,y+dy,R*.18,'#ff5906',.33*(1-life));
        }
      }
    }
    c.restore();
    this.particles(c,w,h,t,a,q,p,hit,calm);
    let v=c.createRadialGradient(w/2,h*.45,m*.17,w/2,h*.45,Math.hypot(w,h)*.58);
    v.addColorStop(0,'#02040900');v.addColorStop(.63,'#00041014');v.addColorStop(1,'#010414b0');
    c.fillStyle=v;c.fillRect(0,0,w,h);
    if(age>=0) {
      if(hit&&!calm)cracks(c,w,h,age,id*45);
      if(ok&&!calm){
        c.save();c.globalCompositeOperation='lighter';
        let x=w*.5,y=h*.51;
        for(let i=0;i<144;i++){
          let [u,v,A,B,K,L]=this.dust[i],ang=A*TAU,r=m*(.09+K*.75)*(1-exp(-age*5)),dx=cos(ang)*r,dy=sin(ang)*r+age*age*m*.17;
          c.globalAlpha=sat(1.14-age*1.5)*B;streak(c,x+dx,y+dy,dx*.17*L,dy*.14*L,m*.0045*K+.5,i%3?'#cafd58':'#fffed8');
        }
        c.restore();
      }
      c.save();c.globalAlpha=calm?.04:exp(-age*9)*.46;c.fillStyle=ok?'#dcff8a':'#ff4915';c.fillRect(0,0,w,h);c.restore();
    }
  }
}
globalThis.FX={Stage,pose,names,places,worlds,palette,arena,score,grade,rand,sat,smooth,halo,lighting,TAU};
})();
