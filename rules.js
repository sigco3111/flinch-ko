(()=>{
'use strict';
const {score,rand,arena}=FX;
const day=()=>new Date().toISOString().slice(0,10),dateSeed=()=>+day().replaceAll('-','');
const points=arr=>arr.reduce((s,x)=>s+score(x),0);
const modes={rush:'Quick play',daily:'Daily five',story:'Campaign',endless:'Endless',duel:'Duel',gauntlet:'Gauntlet'};
const records={v:3,world:[null,null,null,null],rush:0,daily:0,date:'',endless:0,gauntlet:0,fast:0,dodges:0,runs:0,clean:0,duels:0,perfect:0,sound:true,music:true,shake:true,vibrate:true};
const badgeList=[
 ['퍼스트 무브','첫 회피 성공',s=>s.dodges>0],
 ['아이스 콜드','50ms 이하로 회피',s=>s.fast&&s.fast<=50],
 ['클린 스윕','퀵 런에서 5개 모두 회피',s=>s.clean>0],
 ['러시 아워','퀵 플레이에서 4,000점 달성',s=>s.rush>=4000],
 ['챔피언','4개 아레나 모두 클리어',s=>s.world.every(Boolean)],
 ['스틸 히어','엔들리스에서 15회 회피',s=>s.endless>=15],
 ['라이벌','친구와의 듀얼 승리',s=>s.duels>0],
 ['언플린칭','21라운드 건틀릿 완주',s=>s.gauntlet>=21]
];
function generate(mode,seed,level=0){
  let rng=rand(seed),pick=x=>Math.floor(rng()*x),list=[];
  function add(id,ms){list.push({id,dur:Math.round(ms),sign:rng()>.5?1:-1})}
  if(mode==='rush'){
    // An immediately recognizable warm-up, then four new silhouettes.
    let line=[0,5+pick(2),14,[15,17,18][pick(3)],19];
    line.forEach((id,i)=>add(id,[2550,2130,2370,1770,1500][i]+pick(220)));
  }else if(mode==='daily'){
    let order=[0,1,2,3];for(let i=3;i;i--){let j=pick(i+1);[order[i],order[j]]=[order[j],order[i]]}
    order.forEach((a,i)=>add(5*a+pick(4),2260-153*i+pick(410)));
    add([4,9,14,19,20][pick(5)],1280+pick(610));
  }else if(mode==='story'){
    for(let i=0;i<5;i++)add(level*5+i,2600-260*level-i*193+pick(360));
  }else if(mode==='gauntlet'){
    for(let i=0;i<21;i++)add(i,2100-62*i+pick(260));
  }
  return list;
}
function encode(list,results) {
  if(list.length!==5||results.length!==5)return '';
  return list.map(({id,dur,sign},i)=>(id*2+(sign>0?1:0)).toString(36).padStart(2,'0')+dur.toString(36).padStart(3,'0')+results[i].toString(36).padStart(3,'0')).join('');
}
function decode(data){
  if(!data||!/^[0-9a-z]{40}$/.test(data))return null;
  let list=[],results=[];
  for(let i=0;i<40;i+=8){
    let n=parseInt(data.slice(i,i+2),36),dur=parseInt(data.slice(i+2,i+5),36),ms=parseInt(data.slice(i+5,i+8),36);
    if(n>41||dur<880||dur>3100||ms>dur)return null;
    list.push({id:n>>1,sign:n%2?1:-1,dur});results.push(ms);
  }
  return {list,results};
}
class Run {
 constructor(mode,seed,level=0,ghost=null){
   this.mode=mode;this.ghost=ghost;this.level=level;this.seed=seed;
   this.rng=rand(seed);this.index=0;this.list=ghost?ghost.list:generate(mode,seed,level);
   this.results=[];this.attempts=[];this.attempt=0;this.dodges=0;this.streak=0;this.bestStreak=0;
   this.total=0;this.hearts=mode==='story'||mode==='endless'?3:mode==='gauntlet'?1:0;
   this.done=false;this.won=false;this.extend();
 }
 extend(){
   if(this.mode!=='endless'||this.index<this.list.length)return;
   let r=this.rng,id=Math.floor(r()*21);
   if(this.index&&id===this.list.at(-1).id)id=(id+6)%21;
   this.list.push({id,dur:Math.floor(Math.max(710,2160-this.index*66)+r()*470),sign:r()>.5?1:-1});
 }
 get round(){return this.list[this.index]}
 resolve(ms){
   if(this.done)return;
   ms=Math.min(Math.round(ms),this.round.dur);
   let earned=score(ms),ok=earned>0,idx=this.index;
   this.total+=earned;this.attempts.push(ms);this.attempt++;
   if(ok){this.dodges++;this.streak++;this.bestStreak=Math.max(this.streak,this.bestStreak)}
   else {this.streak=0;if(this.hearts)this.hearts--}
   let retry=this.mode==='story'&&!ok&&this.hearts>0;
   if(!retry){this.index++;this.results.push(ms)}
   let dead=['story','endless','gauntlet'].includes(this.mode)&&this.hearts===0;
   this.done=dead||(this.mode!=='endless'&&this.index===this.list.length);
   this.won=this.done&&!dead;
   if(!this.done)this.extend();
   return {ok,earned,idx,ms,retry,dead};
 }
 persist(s){
   let earned=badgeList.map(a=>a[2](s)),ms=this.attempts.filter(m=>score(m));
   if(ms.length)s.fast=Math.min(...ms,s.fast||501);
   s.runs++;s.dodges+=this.dodges;s.perfect+=ms.filter(m=>m<=100).length;
   let prev=0,metric=this.total;
   if(this.mode==='story'){
     prev=s.world[this.level]?.total||0;
     if(this.won){
       let stars=1+(this.total>=2750)+(this.total>=4000&&this.attempts.length===5);
       s.world[this.level]={total:Math.max(prev,this.total),stars:Math.max(stars,s.world[this.level]?.stars||0)};
       this.stars=stars;
     }
   }else if(this.mode==='duel'){
     prev=points(this.ghost.results);if(this.total>prev)s.duels++;
   }else{
     if(this.mode==='daily'&&s.date!==this.seed){s.date=this.seed;s.daily=0}
     if(this.mode==='rush'&&this.dodges===5)s.clean++;
     if(this.mode==='endless'||this.mode==='gauntlet')metric=this.dodges;
     prev=s[this.mode];s[this.mode]=Math.max(metric,prev);
   }
   this.record=metric>prev&&this.mode!=='duel'&&(this.mode!=='story'||this.won);
   this.newBadges=badgeList.filter((a,i)=>!earned[i]&&a[2](s)).map(a=>a[0]);
 }
}
globalThis.Rules={Run,decode,encode,records,badgeList,modes,points,dateSeed,day};
})();
