// FLINCH: one small table drives the level selector, contract, race and results.
// [title, metres, number of gates, starting m/s, lives, objective, target, course seed]
(()=>{
'use strict';
const {levels,Race,gateX,parse,encode,rng}=Rift;
const canyon={name:'레드 내로우즈',sky:'narrows',theme:'canyon',shore:.631,light:[.285,.374],color:'#ff9b45',music:58.27,spans:[460,1410,2100,2670]};
const north={name:'오로라 사운드',sky:'polar',theme:'polar',shore:.655,light:null,color:'#38ffe1',music:73.416,spans:[580,1300,1990,2590]};
const chapters=[
 [0,levels[0],[
 ['첫 비행',2860,18,121,5,'rings',11,17301],
 ['미스트 러너',3020,19,125,5,'chain',6,17302],
 ['Slipstream',3180,20,129,5,'rival','Kite',17303]]],
 [1,levels[1],[
 ['아이스 드리프트',3350,22,133,5,'rings',16,17321],
 ['Whiteout',3520,23,137,5,'phase',2,17322],
 ['콜드 프론트',3690,25,141,5,'rival','Frost',17323]]],
 [0,canyon,[
 ['선 처이서',3870,26,145,4,'chain',10,17331],
 ['아치 런',4050,28,149,4,'phase',3,17332],
 ['Afterburn',4240,30,153,4,'rival','Flare',17333]]],
 [2,levels[2],[
 ['하버 라이츠',4430,32,157,4,'rings',26,17341],
 ['레인 댄스',4630,34,161,4,'chain',15,17342],
 ['네온 러시',4830,36,165,4,'rival','Cipher',17343]]],
 [3,levels[3],[
 ['애시 클라우드',5030,38,169,4,'phase',4,17351],
 ['레드 라인',5240,40,173,3,'rings',36,17352],
 ['Meltdown',5460,42,177,3,'rival','Cinder',17353]]],
 [1,north,[
 ['폴라 나이트',5680,45,181,3,'chain',22,17361],
 ['스카이 리본',5900,47,185,3,'phase',5,17362],
 ['파이널 라이트',6130,50,189,3,'rival','Nova',17363]]]
];
const stages=chapters.flatMap(([k,course,table],chapter)=>table.map(([name,len,n,speed,life,kind,goal,seed],j)=>({k,course,chapter,j,name,len,n,speed,life,kind,goal,seed})));
stages.forEach((s,i)=>{s.i=i;s.from=0;s.end=s.len;s.next=stages[i+1]?.course.sky;
 s.bend=Math.min(1.18,.765+.024*i);s.shift=(s.seed*179)%3937});
const fleet=[
 {name:'Kestrel',at:0,flame:'#11dfff'},
 {name:'Manta',at:3,flame:'#157dff'},
 {name:'Solstice',at:9,flame:'#ff9a16'},
 {name:'Phantom',at:15,flame:'#c34cff'}
];

// Original ghost links stay on the track they were recorded on.
// New races use a local origin, independent of the 3 km Quick Race legs.
const shortRoutes=[
 [1820,12,121,4,7301],[2240,14,132,5,7302],[2750,18,134,5,7303],
 [2090,14,134,5,7321],[2400,17,139,5,7322],[2870,20,142,5,7323],
 [2210,15,146,5,7331],[2620,20,148,5,7332],[2890,21,153,5,7333],
 [2210,17,151,5,7341],[2620,20,155,5,7342],[2930,23,160,5,7343],
 [2350,18,159,5,7351],[2670,22,162,4,7352],[2970,24,165,4,7353],
 [2440,20,162,5,7361],[2690,22,170,4,7362],[2990,25,175,4,7363]
];
function resolve(s,g){
 if(g&&shortRoutes[s.i]?.[4]===g.seed){
  const [len,n,speed,life,seed]=shortRoutes[s.i],from=s.k*3000;
  return {...s,len,n,speed,life,seed,from,end:from+len,bend:1,shift:0,original:true}
 }
 return s
}
function shortCourse(s){
 const r=new Race(s.seed,0,null,s.k),rand=rng(s.seed);
 r.mission=s;r.course=s.course;r.practice=false;r.i=0;r.phaseUses=0;r.list=[];
 r.maxHull=r.hull=s.life;r.charge=s.kind==='phase'?3:0;
 let last=0;
 for(let j=0;j<s.n;j++){
   const first=[0,0,1,0,-1,0,1,-1,0,1,0,-1];
   let lane=s.i===0?first[j]:j===0?0:last===0?(rand()>.5?1:-1):rand()<.76?0:-last;
   if(s.kind==='chain'&&j>0&&j%6===0)lane=last;
   let z=s.from+235+j*((s.len-423)/(s.n-1));
   let amp=(j>1&&s.i>2&&rand()<(s.i>=10?.53:.31))?.56+.036*s.i:0;
   r.list.push({k:s.k,j,z,x:lane*4.9,open:j<(s.i===0?3:s.i<6?2:1),choice:j>2&&j%7===0,amp,phase:rand()*Math.PI*2,rad:2.8-.027*s.i});
   last=lane
 }
 return r
}

// Place gates in time, accounting for acceleration. Each course builds from
// long, legible turns into a quicker middle and a compressed final sector.
const errorsByRank=[[.24,.51,.78],[.26,.55,.82],[.3,.68],[.35,.76],[.51],[.35]];
function rivalErrors(s){return errorsByRank[Math.min(5,s.chapter)].map(f=>Math.round(s.n*f))}
// Pick forks after laying out the full course. Keep both rings far apart,
// protect the timing lines and leave old ghosts and the blue route intact.
function forks(r,cuts){
 const s=r.mission,total=Math.max(2,Math.round(s.n/10)),skip=s.kind==='rival'?rivalErrors(s):[];
 let last=-1;
 for(let i=0;i<total;i++){
  const mark=(i+.74)*s.n/(total+.42);
  let best=Infinity,gate;
  for(const g of r.list){
   if(!g.x||g.open||g.j<4||g.j>r.list.length-2||g.j<last+4||skip.includes(g.j)||cuts.includes(g.j))continue;
   const repeat=(r.list[g.j-1].x===-g.x||r.list[g.j+1].x===-g.x);
   const cost=Math.abs(mark-g.j)+(repeat?1.75:0)+(r.list[last]?.gold===-g.x?2.8:0);
   if(cost<best){gate=g;best=cost}
  }
  if(gate){
   gate.choice=false;gate.gold=-gate.x;gate.goldRad=1.94-.025*Math.min(17,s.i);last=gate.j
  }
 }
}
function setup(s){
 if(s.original)return shortCourse(s);
 const r=new Race(s.seed,0,null,s.k),rand=rng(s.seed),p=Math.min(1,s.i/17);
 r.mission=s;r.course=s.course;r.practice=false;r.i=0;r.phaseUses=0;r.list=[];
 r.maxHull=r.hull=s.life;r.z=r.saved=s.from;r.splits=[];
 let first=245,last=s.len-185;
 const at=d=>Math.log1p(.007*d/s.speed)/.007;
 const meters=t=>s.speed*Math.expm1(t*.007)/.007;
 const start=at(first),span=at(last)-start;
 const cuts=[Math.round(s.n/3),Math.round(s.n*2/3)];
 const weights=Array.from({length:s.n-1},(_,j)=>{
   const section=Number(j>=cuts[0])+Number(j>=cuts[1]);
   const change=cuts.includes(j+1);
   return 1+.088*(1-section)+.026*Math.cos((j+s.j)*Math.PI/2)+(change ? .19 : 0)
 });
 const total=weights.reduce((a,b)=>a+b,0);
 const training=[0,0,1,0,-1,0,0,1,0,-1,0,1,0,-1,0,1,0,0];
 // Organize the lane sequence into sweeps, chicanes and full-width switches.
 // Full crossings increase in number across the tour and avoid the opening gates.
 const crosses=Math.round(p*p*s.n*.31+p*2);
 let prev=0,side=rand()>.5?1:-1,used=0,t=0,consecutive=0;
 const switchAt=Array.from({length:crosses},(_,i)=>
   Math.round(2+(i+.45+rand()*.8)*(s.n-4)/(crosses+.22)));
 for(let j=0;j<s.n;j++){
   let x=0;
   if(s.i===0)x=training[j];
   else if(j){
     if(prev===0){
       if(rand()>.32+.14*p)side=-side;
       x=side
     }else if(used<crosses&&j>=3&&consecutive<2&&j>=switchAt[used]){
       x=side=-prev;used++
     }
   }
   if(j)t+=weights[j-1];
   const z=meters(start+span*t/total);
   if(cuts.includes(j))r.splits.push((z+r.list[j-1].z)*.5);
   const amp=j>1&&s.i>2&&rand()<.09+.63*p ? .4+.95*p : 0;
   const open=j<(s.i===0?4:s.i<3?3:s.i<6?2:1);
   const choice=!open&&s.i<13&&j>2&&j%(6+Math.floor(s.i/2))===0;
   r.list.push({k:s.k,j,z,x:x*4.9,open,choice,amp,phase:rand()*Math.PI*2,rad:2.87-.036*Math.min(18,s.i)});
   consecutive=Math.abs(x-prev)===2?consecutive+1:0;prev=x
 }
 forks(r,cuts);
 return r
}
const rivals=new Map();
function sameLevelGhost(s,g){
 s=resolve(s,g);
 if(!g||g.seed!==s.seed||g.end<=s.from||g.end>s.end+1||g.difficulty!==0)return;
 return {...g,path:g.path.map(p=>({x:p.x,z:p.z+s.from})),label:'Rival',from:s.from}
}
// Every rival flies the same physics as the player. Later pilots protect
// their streak, hit more centers and spend Phase on the fastest sections.
function rival(s){
 if(rivals.has(s.i))return rivals.get(s.i);
 const r=setup(s),rand=rng(s.seed+6101),rank=Math.min(5,s.chapter);
 const errors=rivalErrors(s);
 let i=-1,spent=0;
 while(!r.over){
   const g=r.list[r.i];
   if(g&&i!==g.j&&g.z-r.z<Math.min(88,r.velocity*.35)){
    i=g.j;
    const miss=errors.includes(i);
    const dx=(rand()-.5)*(3.8-rank*.36);
    r.target=miss?(g.x>0?-4.9:4.9):Rift.clamp(gateX(g,g.z)+dx,-6.97,6.97);
    if(!miss&&r.charge===3&&spent<rank&&i>errors.at(-1)+2){r.activate();spent++}
   }
   r.step(1/120)
 }
 const g=sameLevelGhost(s,parse(encode(r)));
 g.label=s.goal;g.bot=true;rivals.set(s.i,g);return g
}
function make(i,guest=null){
 const s=resolve(stages[i],guest),r=setup(s);
 if(s.kind==='rival')r.pacer=guest||rival(s);
 r.ghost=guest||r.pacer;
 return r
}
function goal(r){
 let s=r.mission;
 if(s.kind==='rival')return [r.pts,r.pacer.score+1,'격파 목표 '+s.goal+' · '+r.pacer.score.toLocaleString('en-US')+' 점'];
 if(s.kind==='rings')return [r.rings,s.goal,'링 '+s.goal+'개 통과'];
 if(s.kind==='chain')return [r.best,s.goal,'연속 '+s.goal+'개 링'];
 return [r.phaseUses,s.goal,'페이즈 사용 '+s.goal+'회']
}
function stars(r){if(!r.won)return 0;let [a,b]=goal(r);return 1+Number(a>=b)+Number(a>=b&&r.hull===r.maxHull)}
function lane(x,left,width){return Math.min(1,Math.max(-1,Math.floor(3*(x-left)/Math.max(width,1))-1))}
function laneX(n,g){
 return n*4.9+(g&&Math.round(g.x/4.9)===n?g.amp*.43*Math.sin(g.phase+g.z*.018):0)
}
// A recorded browser run using only the visible lane controls and Phase.
// Keep it bound to the specific track seed, even if new levels are appended.
const demoFlight=parse('30.deb.1bvm.4qa.gBgTgZgbgdgdgcgcgdgdMdKdJcJdbddbdddeTdIdHdHckdzc1e1dpdjdididvfzbzh1k2kOlLlelflfj2n4l4lPlHlHlgk0f1f1eodeededdQfJfIeIeoeyezfzehfdedddfigydzgzk1mbmLnKmcmemfmKnHoXm0n0n1nLjKfJgefhfhfgg0f3f4gUfIgHfHfbhfffffhLfIgHeZifffgffwg0g0k1o2nMpKo0n2pkpgpgoRpHoHo1o4p4h4hPhKhJhbhfgfifgNiKhJgpi1g1hrihhhiegLiKgJpJqpp1pjrgqgqKpJqvr1r1pJqIrbohiihZiKkJhJjyi1i2jyifiejfiKjIiIiJkJiJjJiJj');
// Recorded on the public finale with the mobile controls, using all five forks.
const goldFlight=parse('30.deb.1qt4.4qa.gBgUgYgbgcgcgegdgdgbOdKdJdJdYddcdddcNdHdHfIiom0k1kkjililrkzlzl1k2l2l2k2i2kqkglql3lamHkHmvl1m1mokdmdlehLeIeIeJetezezf1eiedediflNmKnKlKmKoKmWldnenfmInHmnn0g0g1lmoKnOnhmhnyo4m4ptnInHoamfnfjfgzf1h2g2i2omngoun0oVpKoJnxp2p2oqngqgoMhHhHffh2h4g4g3iUhKhKhQgehfgfofpKqJpJpJqJpgpgqKqJpqq1q2qjlgigkgqNqKqir0q1q2r2qkqirgqKrJreq0j1i2q2rerfrIrJrJrJsJr');
function challenge(hard=false){
 const run=hard?goldFlight:demoFlight;
 const stage=stages.find(s=>s.seed===run?.seed);
 if(!stage||stage.len!==run.end)return;
 const record=sameLevelGhost(stage,run);
 if(!record)return;
 return {...record,label:hard?'아스트라 골드':'Astra',bot:true,stage:stage.i}
}
// Portable campaign snapshots. A URL fragment stays in the browser. Import
// requires confirmation and always takes the better record for each level.
function pack(progress){
 const rows=stages.map((s,i)=>[progress.medals[i],progress.goldRuns[i],progress.scores[i].toString(36)].join(''));
 return '1.'+progress.craft+'.'+rows.join('-')
}
function unpack(token){
 if(typeof token!=='string'||token.length>8*stages.length+4)return;
 const [v,c,data,extra]=token.split('.');
 if(v!=='1'||!data||extra!==undefined||!/^\d$/.test(c)||!fleet[+c])return;
 const rows=data.split('-');
 if(rows.length>stages.length)return;
 const out={medals:[],goldRuns:[],scores:[],craft:+c};
 let locked=false,done=0;
 for(const s of stages){
   const row=rows[s.i]??'000';
   if(!/^[0-3][0-9][0-9a-z]{1,5}$/.test(row))return;
   const n=+row[0],gold=+row[1],points=parseInt(row.slice(2),36);
   if(locked&&(n||gold||points)||!n&&gold||points>Math.max(200000,s.n*3200)||gold&&gold>setup(s).list.filter(g=>g.gold!==undefined).length)return;
   out.medals.push(n);out.goldRuns.push(gold);out.scores.push(points);
   if(n)done++;else locked=true
 }
 if(fleet[out.craft].at>done)return;
 return out
}
function merge(local,incoming){
 const empty=!local.medals.some(Boolean);
 for(const key of ['medals','goldRuns','scores'])for(const s of stages){
  local[key][s.i]=Math.max(incoming[key][s.i],local[key][s.i])
 }
 if(empty)local.craft=incoming.craft
}
Rift.Campaign={pack,unpack,merge,challenge,chapters,stages,make,goal,stars,fleet,sameLevelGhost,lane,laneX};
})();
