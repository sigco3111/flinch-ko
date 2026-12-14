// World coordinates in metres. Navigation uses parallel transport on a sphere.
(()=>{
'use strict';
const {sin,cos,PI,pow,floor,abs,min,max,sqrt,exp,atan2,acos,hypot}=Math;
const {clamp,mix,soft,rng}=Rift, R=3950, tau=2*PI;
const mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 add=(a,b,f=1)=>[a[0]+b[0]*f,a[1]+b[1]*f,a[2]+b[2]*f],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm=a=>mul(a,1/max(.0000001,sqrt(dot(a,a)))),blend=(a,b,v)=>add(mul(a,1-v),b,v),
 mixn=(a,b,f)=>norm(blend(a,b,f)),dist=(a,b)=>acos(clamp(dot(a,b),-1,1))*R;
const sphere=(lon,lat)=>[sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat)],east=lon=>[cos(lon),0,-sin(lon)];
const project=(a,b)=>norm(add(b,a,-dot(a,b)));
const data=[
 ['wild',0,.21,.69,[[.95,.47],[.655,.47],[.47,.26],[.26,.59]],['블루 라군','나이프 리지','펀 캐니언']],
 ['icecap',PI*.5,-.285,.697,[[.20,.99],[.28,.77],[.48,.51],[.74,.58]],['글레이셔 게이트','더 서밋','Icefall']],
 ['delta',PI,.195,.70,[[.04,.62],[.284,.534],[.612,.53],[.755,.328]],['페리 크로싱','밀리언 라이츠','Skyline']],
 ['ember',PI*1.5,-.26,.69,[[.57,.995],[.52,.775],[.477,.476],[.25,.31]],['블랙 샌즈','Caldera','애시 리지']],
 ['icecap',.93,1.44,.29,[],[]],['icecap',-1.64,-1.48,.38,[],[]]
];
const N=224,stride=8;
function plane(cols,rows,make){
 let v=new Float32Array((cols+1)*(rows+1)*stride),idx=new Uint16Array(cols*rows*6),ii=0;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  let t=j*(cols+1)+i,s=t+cols+1;
  v.set(make(i/cols,j/rows,i,j),t*stride);
  if(i<cols&&j<rows){idx[ii++]=t;idx[ii++]=s;idx[ii++]=t+1;idx[ii++]=s;idx[ii++]=s+1;idx[ii++]=t+1}
 }
 return {v,idx}
}
function lod(){
 return plane(220,116,(u,v)=>{let n=sphere(u*tau,(.5-v)*PI);return [...mul(n,R-1.5),...n,u,v]})
}
class Island{
 constructor(index,colors){
  let [name,lon,lat,extent,marks,labels]=data[index];
  Object.assign(this,{index,name,lon,lat,extent,labels});
  this.up=sphere(lon,lat);this.e=east(lon);this.n=cross(this.up,this.e);
  this.points=marks.map(([u,v])=>this.fromUV(u,v));
  let heights=this.H=new Float32Array((N+1)**2),salt=rng(8831),raw=new Float32Array(heights.length);
  for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){
    let t=y*(N+1)+x,u=x/N,v=y/N,k=t*4,a=colors[k],b=colors[k+1],c=colors[k+2];
    let sea=c>1.18*a+12&&c>1.10*b+2||c>1.7*a&&c>b*.9;
    if(index===0)sea=c>1.25*a&&c>b*.78;
    if(index===3)sea=c>1.35*a+9&&c>1.2*b;
    let radius=hypot(u-.5,v-.5),edge=soft(31*min(u,v,1-u,1-v));
    let sc=sea?0:edge,hill=soft((.492-radius)*2.56),l=(a+b+c)/765;
    let A=.5+.5*sin(17*u+2*cos(19*v))*sin(14*v+cos(16*u)),B=.5+.5*cos(41*u+sin(39*v))*cos(v*39-u*32),rug=.25+.38*A+.18*B+.19*salt();
    let h=(index===0?(45+365*rug+86*l+155*hill)*(.34+.82*hill)*clamp((b-a+43)/66,.36,1.16):
        index===2?(b>a*1.15&&b>c*1.06?37+155*rug*hill:9+l*8):
        index===3?(33+472*(1-soft(hypot(u-.476,v-.476)*2.08))+108*rug-116*(1-soft(hypot(u-.476,v-.476)*11))):
        (33+147*rug+405*l*hill+132*hill)*(.49+hill*.63))*(index>=4?.43:1);
    raw[t]=h*sc;
  }
  // Filter overlapping scales of elevation while keeping the coastline pinned to sea level.
  let tmp=raw.slice();
  for(let pass=0;pass<6;pass++){
   for(let j=1;j<N;j++)for(let i=1;i<N;i++){
     let p=j*(N+1)+i;
     heights[p]=(tmp[p-1]+tmp[p+1]+tmp[p-N-1]+tmp[p+N+1]+2*tmp[p])/6;
     if(pass===5)heights[p]=raw[p]>.1?min(heights[p]*1.05,.89*heights[p]+.11*raw[p]):heights[p]*.56
   }
   tmp.set(heights)
  }
  this.mesh=plane(N,N,(u,v,i,j)=>{
   let k=j*(N+1)+i,p=this.fromUV(u,v),h=heights[k],du=(heights[k+(i<N?1:0)]-heights[k-(i>0?1:0)])*.5,dv=(heights[k+(j<N?N+1:0)]-heights[k-(j>0?N+1:0)])*.5;
   let scl=N/(2*extent*R),n=norm(add(add(p,this.e,-du*scl),this.n,dv*scl));
   return [...mul(p,R+h),...n,u,v]
  })
  this.towers=[];if(index===2)this.city(colors)
 }
 fromUV(u,v){return norm(add(add(this.up,this.e,(u-.5)*2*this.extent),this.n,(.5-v)*2*this.extent))}
 uv(n){
  let d=dot(n,this.up)*2*this.extent;if(d<=0)return null;
  let x=.5+dot(n,this.e)/d,y=.5-dot(n,this.n)/d;
  return x>=0&&x<1&&y>=0&&y<1?[x,y]:null
 }
 altitude(n){
  let q=this.uv(n);if(!q)return 0;
  return this.at(q[0],q[1])
 }
 at(u,v){
  let x=clamp(u*N,0,N-.0001),y=clamp(v*N,0,N-.0001),k=floor(y)*(N+1)+floor(x),a=x%1,b=y%1,H=this.H;
  return mix(mix(H[k],H[k+1],a),mix(H[k+N+1],H[k+N+2],a),b)
 }
 city(colors){
  const random=rng(35544);let pts=[],ix=[];
  const side=(P,n,W,D,H,seed,roof)=>{
    let b=pts.length/8;
    for(let i=0;i<4;i++)pts.push(...P[i],...n,(i===1||i===2?W:0)+seed,(i>=2?H:0)+roof);
    ix.push(b,b+1,b+2,b,b+2,b+3)
  };
  for(let j=0;j<77;j++)for(let i=0;i<77;i++){
   let u=(i+.3+random()*.33)/77,v=(j+.22+random()*.5)/77,b=(Math.round(v*N)*(N+1)+Math.round(u*N))*4;
   if(colors[b]<85||colors[b+2]>1.33*colors[b]||colors[b+1]>1.2*colors[b]||random()>.43)continue;
   let p=this.fromUV(u,v),E=norm(cross(this.n,p)),T=norm(cross(p,E)),Y=this.at(u,v);
   let H=18+pow(random(),2.8)*185+(random()<.024?118:0),W=9+random()*12,D=10+random()*10;
   let base=mul(p,R+Y-5),corners=[add(add(base,E,W),T,D),add(add(base,E,-W),T,D),add(add(base,E,-W),T,-D),add(add(base,E,W),T,-D)];
   let top=corners.map(a=>add(a,p,H)),ns=[T,mul(E,-1),mul(T,-1),E],seed=floor(77*random());
   for(let j=0;j<4;j++)side([corners[j],corners[(j+1)%4],top[(j+1)%4],top[j]],ns[j],(j%2?D:W)*.43,0,H/4,seed,0);
   side(top,p,1,0,.5,seed,-3);
   this.towers.push([p,Y+H,W+D])
  }
  this.blocks={v:new Float32Array(pts),idx:new Uint16Array(ix)}
 }
}
class Compass{
 constructor(isles,ringMask=0){
   this.isles=isles;this.mask=ringMask;
   this.time=0;this.travel=0;this.carved=0;this.boost=0;
   this.rings=isles.slice(0,4).flatMap((s,k)=>s.points.slice(1).map((point,j)=>({k,j,id:k*3+j,point,label:s.labels[j],alt:148+s.altitude(point)})));
   this.spawn(0)
 }
 ground(pos){
  let alt=0;
  for(let s of this.isles)if(dot(pos,s.up)>.67)alt=max(alt,s.altitude(pos));
  return alt
 }
 safe(pos){
  let alt=this.ground(pos),city=this.isles[2];
  if(dot(pos,city.up)>.715){
   for(let [c,h,r] of city.towers){let dp=1-dot(c,pos);if(dp<.00036)alt=max(alt,h*soft(1.28-sqrt(max(0,dp*2))*R/(r+47)))}
  }
  return alt
 }
 spawn(k){
   const S=this.isles[k];this.k=k;
   let j=S.labels.findIndex((a,i)=>(this.mask&(1<<(k*3+i)))===0);
   if(j<0)j=0;
   this.target=k*3+j;this.pos=S.points[j];this.face=project(this.pos,S.points[j+1]);
   this.lift=148;this.alt=this.safe(this.pos)+this.lift;this.speed=0;this.turn=0;this.pitch=0;this.roll=0;this.pulse=0;this.boost=0;this.catchup=0;
 }
 next(index){
   for(let j=1;j<=12;j++){let n=(index+j)%12;if(!(this.mask&(1<<n)))return n}
   return (index+1)%12
 }
 seek(){
   let g=this.rings[this.target].point,side=norm(cross(this.face,this.pos));
   return atan2(dot(side,g),dot(this.face,g))
 }
 step(dt,steer,climb,boost,assist){
  this.time+=dt;
  if(assist){
   if(this.mask===4095&&dist(this.pos,this.rings[this.target].point)<105)this.target=this.next(this.target);
   steer=clamp(this.seek()*2.25,-1,1);
   climb=clamp((148-this.lift)*.017,-1,1)
  }
  let angle=this.seek(),d=dist(this.pos,this.rings[this.target].point);
  this.boost=mix(this.boost,boost?1:0,1-exp(-6*dt));
  this.speed=mix(this.speed,(assist&&abs(angle)>.68&&d<850?58:139+this.boost*244),1-exp(-3.21*dt));
  this.turn=mix(this.turn,steer,1-exp(-6.9*dt));this.lift=clamp(this.lift+climb*dt*268,48,1540);
  this.roll=mix(this.roll,this.turn*.741,1-exp(-7*dt));this.pitch=mix(this.pitch,climb*.275,1-exp(-5*dt));
  let a=dt*this.turn*1.28,b=dt*this.speed/(R+this.alt),next=add(mul(this.face,cos(a)),cross(this.face,this.pos),sin(a));
  this.pos=norm(add(mul(this.pos,cos(b)),next,sin(b)));this.face=project(this.pos,next);
  this.travel+=b*R;this.k=this.nearest();
  let h=this.safe(this.pos),ahead=this.safe(norm(add(this.pos,this.face,.016))),further=this.safe(norm(add(this.pos,this.face,.043)));
  this.alt=max(h+38,mix(this.alt,max(h,ahead-17,further-85)+this.lift,1-exp(-9*dt)));
  this.pulse=max(0,this.pulse-dt);
  for(let g of this.rings){
    let flag=1<<g.id;
    if(!(this.mask&flag)&&dist(this.pos,g.point)<105&&abs(this.alt-g.alt)<178){
      this.mask|=flag;this.pulse=1;this.carved++;
      this.target=this.next(g.id);
      return g
    }
  }
 }
 count(){return this.rings.filter(g=>this.mask&(1<<g.id)).length}
 nearest(){
  let id=-1,d=-2;for(let i=0;i<this.isles.length;i++){
   let f=dot(this.isles[i].up,this.pos);if(f>d){id=i;d=f}
  }return id
 }
}
globalThis.Atlas={R,tau,data,N,norm,dot,mul,add,blend,mixn,cross,dist,sphere,east,project,Island,Compass,lod};
})();
