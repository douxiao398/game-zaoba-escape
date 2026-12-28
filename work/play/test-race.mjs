import assert from 'node:assert/strict';
import {Race,STEP,meters,timeAt,LAP,ENTER,EXIT,inHall,mod,clamp} from './race.js';
export function guide(r,margin=0){
 const o=r.rows.find(row=>!row.hit&&row.s-r.s>-.495);if(!o)return;
 const eta=(o.s-r.s)/r.speed;
 if(o.guide!==r.lane&&eta<1.18&&r.turn>.41&&eta>.128)return o.guide<r.lane?'left':'right';
 if(eta<.472+margin&&eta>.16&&r.time-r.lastAction>.084){
   const p=o.pattern[r.lane+1];
   if(p==='L'&&r.y<.004)return 'jump';
   if(p==='H'&&r.slide<.18)return 'duck'
 }
}
function trial(seed,seconds,margin=0){
 const events=[];const r=new Race((k,o)=>{events.push([k,r.time,r.s,o?.row?.n])},seed);
 const count=Math.ceil(seconds/STEP);let maxObj=0;
 for(let n=0;n<count;n++){
   if(n%4===0){const a=guide(r,margin);if(a)r.action(a)}
   r.step(STEP);maxObj=Math.max(maxObj,r.objects.length);
   if(r.hits){
     const row=r.rows.find(i=>i.hit);
     throw Error(JSON.stringify({seed,margin,time:r.time,s:r.s,lane:r.lane,row,events:events.slice(-5)}))
   }
   if(n%300===0){
     assert(Math.abs(r.s-meters(r.time))<.001);
     assert(Math.abs(r.time-timeAt(r.s))<.001);
     assert(r.objects.length<100)
   }
 }
 assert(!r.finished&&r.present);assert.equal(events.filter(e=>e[0]==='bell').length,1);
 assert(r.bursts>0&&r.pearls>24);
 return {meters:Math.round(r.s),bursts:r.bursts,pearls:r.pearls,passed:r.dodges,maxObj};
}
function tests(){
 const s=trial(759,60);
 console.log(s);assert.equal(s.meters,288);
 const runs=+(process.argv[2]||23);
 for(let i=0;i<runs;i++)trial(759+i*2713,189,.105*(i%3-1));
 for(const reaction of [0,.033,.124,.255,.51,.592]){
    let order;
    const runner=new Race((k,row)=>{if(k==='hint')order=[row.cue,runner.time+reaction]});
    while(!runner.finished&&runner.s<41){
      if(order&&runner.time>=order[1]-1e-8){runner.action(order[0]);order=null}
      runner.step()
    }
    assert(!runner.hits,'first prompts failed with '+reaction+'s response');
 }
 const idle=new Race();
 while(!idle.finished&&idle.time<61)idle.step();
 assert(idle.finished&&!idle.present&&idle.hits===2);
 console.log(runs,'seeded runs, 3 timing offsets, 189s each passed. Idle end at',idle.s);
 idle.reset();assert(!idle.hits&&!idle.finished&&!idle.present&&!idle.charge&&!idle.burst&&!idle.s);
 idle.action('right');idle.action('right');assert.equal(idle.lane,1);
 idle.action('left');idle.action('left');assert.equal(idle.lane,-1);
 idle.action('jump');for(let i=0;i<42;i++)idle.step();idle.action('duck');
 for(let i=0;i<27;i++)idle.step();assert(idle.y===0&&idle.crouch>.84);
 for(const type of ['X','H','L']){
    const r=new Race();r.crash({row:{},type});assert(!r.finished&&r.danger);
    r.cool=0;r.crash({row:{},type});assert(r.finished);
    r.reset();r.burst=2;r.crash({row:{},type});assert(!r.hits&&r.crush)
 }
}
if(process.argv[1]?.endsWith('test-race.mjs')&&process.argv[2]!=='marathon')tests();

export function marathon(seed,seconds,margin=0,shield=false,period=4){
 const kinds=new Set();let rows=0,maxObjects=0,count=0,bells=0,first=0,highGap=0,lastId=0;
 const r=new Race((k,o)=>{
  if(k==='section'){kinds.add(o.mode);if(!first)first=r.time}
  if(k==='bell')bells++;
  if(k==='pass')rows++;
  if(k==='turn')count++;
 },seed);
 if(!shield)r.energy=()=>{};
 const stop=Math.round(seconds/STEP);
 for(let i=0;i<stop;i++){
   if(i%period===0){
      const a=guide(r,margin);if(a)r.action(a)
   }
   r.step(STEP);maxObjects=Math.max(maxObjects,r.objects.length);
   if(r.hits){
    throw new Error(JSON.stringify({seed,margin,period,shield,time:r.time,s:r.s,v:r.speed,x:r.x,lane:r.lane,jump:r.time-r.jumpAt,slide:r.time-r.duckAt,y:r.y,near:r.rows.slice(0,4)}))
   }
   if(i%600===0){
     assert(r.objects.length<170);
     assert(Math.abs(meters(r.time)-r.s)<.001);
     assert(Math.abs(r.time-timeAt(r.s))<.001)
   }
 }
 assert.equal(bells,1);
 assert(r.present&&!r.finished);
 return {seed,seconds,margin,shield,period,rows,turns:count,maxObjects,first,kinds:[...kinds],events:r.eventCount,meters:r.s,speed:r.speed,hits:r.hits}
}
if(process.argv[2]==='marathon'){
  const length=Number(process.argv[3]||900),n=Number(process.argv[4]||11);
  for(let i=0;i<n;i++){
     const r=marathon(759+21431*i,length,[0,.085,-.095,.124,-.137][i%5],i%3===1,[4,5,6,4][i%4]);
     if(!i)console.log(r);else console.log(r.seed,r.rows,r.maxObjects,r.hits,r.kinds.length)
  }
}
