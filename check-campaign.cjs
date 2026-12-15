// Node only, with no packages. Test game logic and controls at 20 through 120 fps.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(let k of ['levels','rift','campaign','passages','scenery','studio'])require('./'+k);
const {stages,make,lane,laneX,sameLevelGhost,stars,goal}=Rift.Campaign;
for(let key of Rift.art)assert(fs.existsSync(path.join(__dirname,(key===21?'wing':key)+'.webp')),key);
for(let [l,width] of [[0,320],[0,393],[0,768],[18,222],[30,245],[0,910]])for(let n=-1;n<=1;n++){
 for(let x of [-.132,0,.132])assert.equal(lane(l+((n+1)/3+1/6+x)*width,l,width),n)
}
// A longer distance alone is not enough. Verify that even with acceleration
// the flight lasts longer and its typical timing window gets shorter.
assert(!Rift.art.includes('flyby'));
assert.equal(stages.length,new Set(stages.map(s=>s.seed)).size);
let time=0,gap=Infinity,pace=0,priorScore=0,priorN=0,priorLen=0,lives=Infinity;
for(const s of stages){
 const r=make(s.i);
 const sec=z=>Math.log1p(.007*(z-s.from)/s.speed)/.007;
 const marks=r.list.map(g=>sec(g.z));
 const mean=(marks.at(-1)-marks[0])/(marks.length-1);
 const intervals=marks.slice(1).map((t,i)=>t-marks[i]);
 const widths=[[],[],[]];
 intervals.forEach((d,i)=>widths[r.splits.filter(z=>z<r.list[i].z).length].push(d));
 const averages=widths.map(a=>a.reduce((x,y)=>x+y,0)/a.length);
 assert(averages[2]<averages[1]&&averages[1]<averages[0],'check sectors on '+s.name);
 assert(s.speed>pace&&s.life<=lives&&s.len>priorLen&&s.n>priorN,s.name);
 assert(sec(s.end)>time&&mean<gap,'adjust speed and length for '+s.name);
 assert(r.splits.length===2&&r.splits[0]<r.splits[1]);
 assert(intervals.every(t=>t>.455),'insufficient steering time in '+s.name);
 if(r.pacer){
   assert(r.pacer.score>priorScore,s.name);priorScore=r.pacer.score;
   assert.equal(r.pacer.end,s.end)
 }
 time=sec(s.end);pace=s.speed;gap=mean;priorN=s.n;priorLen=s.len;lives=s.life;
}
console.log('Progressive lengths, starting speeds, rival scores and ring cadence passed');
for(let fps of [20,24,30,60,120]){
 let passed=0,length=0;for(let s of stages){
  const r=make(s.i),rec=new Rift.Reel(r),delay=.27;
  let j=-1,picked=0,f=0,passedAt=0,markers=0;
  assert.equal(r.z,s.from);assert(s.len<=Rift.finish);
  while(!r.over&&f++<55*fps){
   let g=r.list[r.i];
   if(g&&g.j!==j&&(j<0||r.time-passedAt>=delay-1e-6)){
    j=g.j;
    picked=lane((1.5+Math.round(g.x/4.9))*130,0,390);
    if(r.charge===3)r.activate()
   }
   r.target=laneX(picked,g);
   let n=Math.ceil(120/fps);
   for(let j=0;j<n;j++){
     const i=r.i;r.step(1/(fps*n));if(i!==r.i)passedAt=r.time;
   }
   markers+=r.events.splice(0).filter(e=>e.type==='split').length;
   rec.capture(r)
  }
  assert.equal(markers,2);assert(r.won,'level '+(s.i+1));assert.equal(r.rings,s.n,'gate on level '+(s.i+1));assert.equal(r.z,s.end);
  assert.equal(rec.at(rec.end).z,s.end);assert.equal(rec.at(rec.end).pts,r.pts);
  const g=sameLevelGhost(s,Rift.parse(Rift.encode(r)));
  assert(g);assert.equal(g.end,s.end);assert.equal(g.score,r.pts);
  assert(Math.abs(g.path.at(-1).z-r.z)<63,'ghost endpoint '+(s.i+1));
  if(s.kind==='rival')assert(r.pacer.end===s.end);
  assert.equal(stars(r),3,'level '+(s.i+1)+' '+goal(r));
  const idle=make(s.i);while(!idle.over)idle.step(.011);
  assert(!idle.won,'idle '+s.i);
  passed++;length+=s.len
 }
 console.log(fps+' fps:',passed,'missions,',length,'m, all gates and stars, replay and shared ghost passed')
}
// Guest flights on the original short tracks must be repeatable.
for(let [i,seed,z] of [[0,7301,1820],[10,7342,8620],[14,7353,11970],[17,7363,5990]]){
 if(!stages[i])continue;
 const old=sameLevelGhost(stages[i],{seed,end:z,difficulty:0,score:0,path:[{x:0,z:1}]});
 assert(old);const r=make(i,old);
 assert.equal(old.path[0].z,r.z+1);assert.equal(r.mission.end,z);
 assert.equal(r.seed,seed);
 while(!r.over)r.step(1/120,0,true);
 assert.equal(r.z,z);assert.equal(r.won,true)
}
console.log('Original campaign invitations passed');
{
 const {pack,unpack,merge}=Rift.Campaign;
 const incoming={medals:stages.map(s=>s.i<4?2:0),goldRuns:stages.map(s=>s.i<3?2:0),scores:stages.map(s=>s.i<4?23150:0),craft:1};
 const next=unpack(pack(incoming));
 assert.deepEqual(next,incoming);
 const local=unpack('1.0.3030-100');
 merge(local,next);
 assert.equal(local.medals[0],3);assert.equal(local.medals[2],2);
 assert.equal(local.goldRuns[0],2);assert.equal(local.scores[0],23150);
 const fresh=unpack('1.0.000');merge(fresh,next);assert.deepEqual(fresh,next);
 for(const token of ['1.3.000','1.0.010','1.0.000-100','1.0.301-301.bad','1.0.398','3.0.fff','1.0.20zzzzz','<script>'])assert.equal(unpack(token),undefined);
 console.log('Portable save, merge, unlock and invalid input tests passed')
}

const benchmark=Rift.Campaign.challenge();
if(benchmark){
 assert.equal(benchmark.score,62050);
 assert.equal(benchmark.path.length,182);
 assert.equal(benchmark.end,stages[benchmark.stage].end);
 const race=make(benchmark.stage,benchmark);
 assert.equal(race.ghost.label,'아스트라');
 assert.equal(race.ghost.seed,race.seed);
 assert(Math.abs(benchmark.path.at(-1).z-race.mission.end)<50);
 while(!race.over){
  let g=race.list[race.i];
  if(g)race.target=laneX(Math.round(g.x/4.9),g);
  if(race.charge===3)race.activate();
  race.step(1/120)
 }
 assert(race.won&&race.pts>benchmark.score);
 console.log('Astra replay is beatable with normal lane controls and Phase',race.pts)
}

// Exercise every optional gold route with the steering sampled from a
// 320px phone, a tablet and desktop. Until selected, the fork is optional.
for(const fps of [20,24,30,60,120]){
 let count=0;
 for(const s of stages){
  let reference;
  for(const size of [320,844,1440]){
   const r=make(s.i),reel=new Rift.Reel(r),forks=r.list.filter(g=>g.gold!==undefined);
   const n=Math.ceil(120/fps);
   let chosen=0,last=-1,stamp=0,earned=0;
   assert(forks.length>=2);
   for(const g of forks){
    assert(Math.abs(g.gold-g.x)>g.goldRad+g.rad+g.amp);
    assert(!g.choice&&!g.open&&g.goldRad<g.rad-.18)
   }
   while(!r.over){
    let g=r.list[r.i];
    if(g&&g.j!==last&&(last<0||r.time-stamp>=.27-1e-6)){
      last=g.j;
      const direction=Math.round((g.gold??g.x)/4.9);
      chosen=lane(size*(1.5+direction)/3,0,size);
      if(r.charge===3)r.activate()
    }
    r.target=laneX(chosen,g);
    for(let i=0;i<n;i++){
      const before=r.i;r.step(1/(fps*n));
      if(before!==r.i)stamp=r.time;
      for(const e of r.events.splice(0)){
        if(e.type==='gold'){
         assert(e.value>=1100&&r.charge===3&&r.gleam>0);
         earned++
        }
      }
    }
    reel.capture(r)
   }
   assert.equal(earned,forks.length,'gold count at '+fps+' fps in '+s.name);
   assert.equal(stars(r),3);assert.equal(r.rings,s.n);
   assert.equal(reel.at(reel.end).golds,earned);
   assert.equal(r.pts,reference??r.pts);
   reference=r.pts;
   if(size===320)count+=earned
  }
 }
 console.log(fps+' fps: all '+count+' gold rings, equal scores at three sizes')
}

// The expert target must be reachable through the same public lane choices.
const expert=Rift.Campaign.challenge(true);
if(expert){
 assert.equal(expert.score,81400);assert.equal(expert.path.length,168);
 assert.equal(expert.end,stages[expert.stage].end);
 assert(expert.end-expert.path.at(-1).z<63);
 for(const fps of [20,24,30,60,120]){
  const r=make(expert.stage,expert);
  let last=0,chosen=0;
  while(!r.over){
    let g=r.list[r.i];
    if(g&&r.time-last>.184)chosen=Math.round((g.gold??g.x)/4.9);
    if(r.charge===3&&r.time-last>.309)r.activate();
    r.target=laneX(chosen,g);
    for(let j=0;j<120/fps;j++){
      const before=r.i;r.step(1/120);
      if(before!==r.i)last=r.time
    }
  }
  assert(r.won&&r.pts>expert.score);
  assert.equal(r.golds,5);assert.equal(r.rings,50);assert.equal(stars(r),3);
  console.log('Astra Gold beaten at '+fps+' fps with '+r.pts+' points')
 }
}

// Exercise real terrain geometry generation independently of a GPU driver.
// The visual tests also run in-browser, including the shader compilation.
require('./water');
{
 const mesh=Object.create(Rift.Relief.prototype);
 mesh.verts=new Float32Array(7*6*14*80);
 let frames=0,peak=0;
 mesh.paint=function(){
   assert(this.n<=this.verts.length);
   const vertex=this.verts.subarray(0,this.n);
   assert(vertex.every(Number.isFinite));
   peak=Math.max(peak,vertex.length/7)
 };
 const image={width:1760,height:770};
 const world=new Rift.Scenery(new Proxy({},{get:()=>image}));
 world.relief=mesh;
 const noPaint=()=>{};
 const gradient=()=>({addColorStop:noPaint});
 const c=new Proxy({},{get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?gradient:noPaint});
 for(const s of stages)for(const [w,h] of [[320,568],[390,844],[844,390],[1366,768]]){
  const r=make(s.i);
  for(r.z=0;r.z<s.len;r.z+=168){
   r.pov=Boolean(frames++%2);r.x=Math.cos(r.z)*4.9;r.roll=Math.sin(r.z)*.78;
   world.background(c,new Rift.View(r,w,h),r,false)
  }
 }
 assert(peak>0);console.log('Terrain geometry passed across',frames,'views. Peak vertex count',peak)
}
