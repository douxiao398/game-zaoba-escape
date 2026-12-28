import {Race,rand,STEP,meters,timeAt} from '../race.js';
import assert from 'node:assert/strict';
const n=+process.argv[2]||51,end=+process.argv[3]||605,range=+process.argv[4]||.132;
let total=0,speed0=Infinity,turnMin=3,holdMin=2,chain=2,elapsed={};
function test(k){
 const rng=rand(37518+591*k),r=new Race(()=>{},4712+k*21671);
 let limit=meters(end+2);
 const queue=[];
 let lastLane=0,prior=0,prevJump=-9;
 while(r.lastS<limit){r.nextRow();r.objects.length=0}
 for(let q of r.rows){
   const t=timeAt(q.s),act=q.pattern[q.guide+1];
   const turns=Math.abs(q.guide-lastLane);
   assert(act!=='X'&&(turns<=1||(q.n===21&&t-prior>1.65)));
   const jitter=()=>range*(rng()*2-1);
   const add=(t,cmd)=>queue.push({n:q.n,s:q.s,t:Math.round(t*60)/60,cmd});
   if(q.guide!==lastLane){
      const turn=Math.max(prior+.116,t-.72+jitter());
      if(turns===2)add(turn-.36,q.guide>lastLane?'right':'left');
      add(turn,q.guide>lastLane?'right':'left');
      turnMin=Math.min(turnMin,t-turn)
   }
   if(act==='L'||act==='H'){
      if(act==='L'){holdMin=Math.min(holdMin,t-prevJump);prevJump=t}
      add(t-.472+jitter(),act==='L'?'jump':'duck')
   }
   if(q.s>288){chain=Math.min(chain,t-prior)}
   prior=t;lastLane=q.guide;
 }
 r.reset(4712+k*21671);r.energy=()=>{};
 queue.sort((a,b)=>a.t-b.t);
 let next=0,bells=0;r.emit=(name)=>{if(name==='bell')bells++};
 while(r.time<end){
   while(next<queue.length&&r.time+1e-6>=queue[next].t){r.action(queue[next++].cmd);total++}
   r.step(STEP);
   if(r.hits)throw Error(JSON.stringify({k,sp:r.speed,s:r.s,time:r.time,at:r.rows.find(a=>a.hit),queue:queue.slice(Math.max(0,next-2),next+2)}));
 }
 assert(bells===1&&r.present&&!r.finished);speed0=Math.min(speed0,r.speed)
}
for(let t=0;t<n;t++)test(t);
console.log({n,end,range,total,turnMin,holdMin,shortestGap:chain,speed0})
