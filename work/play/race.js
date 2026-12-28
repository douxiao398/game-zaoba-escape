import {clamp,smooth,lerp,mod,rand,dam,STEP,CHARGE,BURST,DANGER} from '../run.js';
export {clamp,smooth,lerp,mod,rand,dam,STEP,CHARGE,BURST,DANGER};
// World distances in metres. 60 seconds from 07:59 to 08:00 covers exactly one circuit.
export const LAP=288,LANE=2.041,PORT=23.5,FOOD=95.5,ENTER=97.16,REVEAL=98.22,EXIT=178.74;
// The bell is a checkpoint. The slope softens after it, so the course can
// keep accelerating without eventually outrunning human reaction times.
const start=4.32,vBell=5.28,extra=6.64,scale=320;
export const speedAt=t=>t<60?start+.016*Math.max(0,t):vBell+extra*(t-60)/(t-60+scale);
export function meters(t){
 if(t<=60)return start*t+.008*t*t;
 const u=t-60;return LAP+vBell*u+extra*(u-scale*Math.log1p(u/scale))
}
export function timeAt(s){
 if(s<=LAP)return 2*s/(start+Math.sqrt(start**2+.032*s));
 let t=60+(s-LAP)/(vBell+extra);
 for(let i=0;i<5;i++)t-=(meters(t)-s)/speedAt(t);
 return t
}
// Let the stride lengthen as well as quicken. The stance curve is
// re-timed in motion.js so a toe touching the road still travels at v.
export const strides=(s,t)=>s<=LAP?s/2.56:(LAP+(s-LAP)*.364+(t-60)*vBell*.636)/2.56;
export const stretchAt=v=>v<=vBell?1:v/(vBell+.364*(v-vBell));
export const events={slalom:'折返跑',hurdles:'跨栏抽测',lunch:'餐车出动',drift:'路牌搬家',treat:'珍珠加餐',patrol:'主任巡课'};
const names=['林荫校道','校运会','社团招新','校园灯会'];
export const campusName=i=>names[i]||names[0];
// Change scenery only beyond an opaque entrance. Crossing the 288 m mark
// in open space must never replace the street the player is looking at.
export function theme(seed,n){
 if(n<1)return 0;
 const round=Math.floor((n-1)/3),k=(n-1)%3;
 const random=rand(seed*109517+78193);
 const a=Math.floor(random()*3),dir=random()>.5?1:2;
 return 1+mod(a+dir*k+round*dir,3)
}
export function moving(o,at,v){
 if(o.startX==null)return o.x;
 const eta=(o.s-at)/v;
 const k=smooth((2.438-eta)/1.548);
 return lerp(o.startX,o.x,k)
}
export const inHall=s=>mod(s,LAP)>=ENTER&&mod(s,LAP)<EXIT;
export const distanceToGate=s=>Math.min(...[PORT,FOOD].map(p=>Math.abs(mod(s,LAP)-p)));
export function gates(s){
 const u=mod(s,LAP);
 const g=u<58?PORT:FOOD;
 const k=u-g;
 const neck=smooth((k+5)/4.7)*(1-smooth((k-6.57)/4.1));
 const inside=u>=ENTER&&u<EXIT;
 const exitNeck=smooth((u-172)/5)*(1-smooth((u-EXIT)/4.07));
 const lap=Math.floor(s/LAP);
 const rotate=!lap||lap%3===2;
 const orbitStart=!lap?102.64:100.68,orbitStop=!lap?109.704:113.143;
 return {u,g,k,inside,neck,exitNeck,orbitStop,rotate,face:inside&&rotate?1-smooth((u-orbitStart)/(orbitStop-orbitStart)):0};
}
// Three lanes, X means dodge, H duck, L jump. Crossing a portal never demands a blind input.
const learning=[
  [6.45,'L.L',0,''],[13.24,'.L.',0,'jump'],[19.56,'HHH',0,'duck'],
  [37.38,'.X.',-1,'lane'],[47.42,'X.L',0,'lane'],[57.25,'LLL',0,'jump'],
  [66.65,'.HX',0,'duck'],[76.32,'XX.',1,'lane'],[86.49,'.LX',0,'lane'],
  [116.48,'L.L',0,''],[126.54,'X.H',0,''],[136.13,'HHH',0,'duck'],
  [145.28,'.XL',-1,''],[154.76,'L.X',0,''],[165.02,'HLH',0,''],
  [186.89,'X.X',0,''],[196.23,'LHX',0,''],[205.52,'X.L',0,''],[214.11,'.XL',1,''],
  [222.63,'XHL',1,''],[231.58,'HHH',1,''],[240.57,'.XX',-1,''],[249.87,'LX.',-1,''],
  [258.36,'HXH',-1,''],[266.87,'X..',0,''],[275.32,'HLX',0,''],[282.39,'X.X',0,'']
];
// Authored waves share a guaranteed line, with no mandatory two-lane leap.
const waves=[
 ['L.X','X.H','L.X','X.L'],['XX.','L.X','.HH','X.L'],['HL.','XLH','L.X','..X'],
 ['H.X','.XL','HHL','X.H'],['.X.','LLL','X.X','X..'],['.HX','HLX','X.L','.XH'],
 ['H..','X.L','HHH','.LX'],['X.X','L.X','XX.','XXL'],['.LL','X.H','HLX','L.X'],
 ['.HX','X.X','LLH','LX.'],['XH.','X.L','L.X','HH.'],['.XH','X.H','HLX','X.L']
];
const lineCost=(p,from,i)=>p==='X'?100:(p==='.'?0:.774)+.472*Math.abs(i-from);
const turnTime=.286;
export class Race{
 constructor(emit=()=>{},seed=759){this.emit=emit;this.reset(seed)}
 reset(seed=this.seed){
  this.seed=seed;this.random=rand(seed);
  Object.assign(this,{finished:false,present:false,reason:'',time:0,s:0,speed:speedAt(0),lane:0,x:0,origin:0,turn:1,turnDuration:turnTime,dx:0,
    y:0,vy:0,slide:0,skate:0,crouch:0,pendingJump:0,land:0,cool:0,danger:0,hit:0,hits:0,jumpCount:0,dodges:0,
    pearls:0,combo:0,charge:0,burst:0,bursts:0,rows:[],objects:[],created:0,lastS:0,lastLane:0,seq:[],sequence:-1,shiftAt:-2,
    event:'',eventEnd:-1,eventKey:-1,eventMeter:0,eventCount:0,eventFault:false,eventsWon:0,
    jumpAt:-2,lead:1,duckAt:-2,turnSide:0,crush:0,lastAction:-9,allRows:[],variant:seed===759?0:seed%4});
  this.populate()
 }
 buildLap(lap){
   const r=this.random;
   const push=(pos,pattern,guide,hint='',extra={})=>this.allRows.push([pos+LAP*lap,pattern,guide,hint,extra]);
   if(!lap){
     for(let j=0;j<learning.length;j++){
       let [p,q,g,h]=learning[j];
       if(this.variant&&j>=4&&j!==8&&j!==15){
         const flip=!!(this.variant&(j<14?1:2));
         if(flip){q=[...q].reverse().join('');g=-g}
         if(j>9&&q.split('').filter(k=>k!=='X').length>1&&q[g+1]!=='.'&&!h&&r()<.46)q=q.replace(/[HL]/g,k=>k==='L'?'H':'L')
       }
       push(p,q,g,h)
     }
     return
   }
   const base=LAP*lap,t0=timeAt(base),level=clamp((t0-60)/320);
   const speed=speedAt(t0),buffer=Math.max(0,speed-5);
   const early=lap===1;
   const mid=lap===2;
   let prev=this.lastLane,eventN=lap*10;
   const meal=theme(this.seed,lap);
   const styles=early?['','slalom','hurdles',r()<.48?'treat':'patrol']:
     ['',mid?'drift':['drift','slalom','patrol'][Math.floor(r()*3)],
       (mid||meal===2||r()<.61)?'lunch':['patrol','hurdles','treat'][Math.floor(r()*3)],
       ['slalom','hurdles','patrol','treat','drift'][Math.floor(r()*5)]];
   const ranges=[[5.35,19.06],[37.59+buffer*.876,87.15],[116.351+buffer*1.082,167.118],[187.78+buffer*1.164,282.4]];
   for(let sector=0;sector<ranges.length;sector++){
     const [a,b]=ranges[sector],id=eventN++,kind=styles[sector];
     let p=a,j=0,sign=r()<.5?1:-1;
     const length=kind==='treat'?3:kind==='lunch'||kind==='drift'?3:3+Math.floor(r()*2+level);
     const offset=sector===3?1+Math.floor(r()*2):0;
     while(p<b+.003){
       const now=timeAt(base+p),v=speedAt(now),f=clamp((now-60)/290);
       let mode=kind&&j>=offset&&j<offset+length?kind:'';
       let guide=prev,pattern,move=null;
       let k=j-offset;
       const aim=i=>[-1,0,1].map(a=>a===i?'.':'X').join('');
       if(mode==='slalom'){
         if(Math.abs(prev)===1)sign=-prev;
         guide=prev+sign;pattern=aim(guide);
         if(guide!==0)sign=-guide
       }else if(mode==='hurdles'){
         const action=(k%2?'H':'L');
         pattern=action.repeat(3)
       }else if(mode==='lunch'||mode==='drift'){
         if(!prev)guide=sign;else guide=prev;
         if(k===1){
            guide=0;
            const dest=sign===prev?-sign:sign;
            pattern=dest===1?'L.X':'X.L';move={lane:dest,from:0};
            sign=-prev
         }else{
            pattern='.X.';move={lane:0,from:-guide}
         }
       }else if(mode==='treat'){
         pattern=k===1?'LLL':k===2?'HHH':'...';
       }else{
         if(!this.seq.length){
           let n=Math.floor(r()*waves.length);
           if(n===this.sequence)n=(n+1)%waves.length;
           this.sequence=n;const flip=r()<.5;
           this.seq.push(...waves[n].map(z=>flip?[...z].reverse().join(''):z))
         }
         pattern=this.seq.shift();
         const lanes=[-1,0,1].filter(i=>Math.abs(i-prev)<=1);
         const scores=lanes.map(i=>[i,lineCost(pattern[i+1],prev,i)+r()*.347]);
         guide=scores.sort((l,r)=>l[1]-r[1])[0][0];
         if(pattern[guide+1]==='X'){pattern=pattern[0]+'.'+pattern[2];guide=0}
         if(f>.26&&r()<f*.429&&pattern[guide+1]==='.'){
           const a=r()<.5?'L':'H';pattern=[...pattern].map((c,i)=>i===guide+1?a:c).join('')
         }
       }
       if((guide!==prev&&pattern[guide+1]!=='X')&&Math.abs(guide-prev)>1)throw Error('invalid lane transition');
       const task=pattern[guide+1];
       push(p,pattern,guide,'',{move,mode,id});
       prev=guide;
       let gap=1.568-.476*f+r()*.232;
       if(mode==='slalom')gap=1.226-.397*f+r()*.122;
       if(mode==='hurdles')gap=1.449-.339*f+r()*.078;
       if(mode==='lunch'||mode==='drift')gap=1.547-.316*f+r()*.146;
       if(mode==='treat')gap=1.431;
       if(mode==='patrol')gap*=.976;
       // Bound successive jump cadence by airtime, including a landing and a
       // short input buffer. Alternate dodges may use a faster lateral cadence.
       if(task==='L')gap=Math.max(1.202,gap);
       p+=Math.max(6.875,v*gap);j++
     }
   }
 }
 nextRow(){
   if(!this.allRows.length)this.buildLap(this.created?Math.floor(this.lastS/LAP)+1:0);
   const [s,pattern,guide,hint,{move=null,mode='',id=-1}={}]=this.allRows.shift(),n=this.created++;
   const row={n,s,pattern,guide,hint,mode,id,hit:false,evaded:false,shown:false};
   this.rows.push(row);
   const hall=inHall(s);
   for(let i=-1;i<=1;i++){
     const type=pattern[i+1];
     if(type==='.')continue;
     const kind=n===0?(i>0?1:0):n===1?0:(n+Math.abs(i)+Math.floor(n/3))%4;
     this.objects.push({type,lane:i,x:i*LANE,startX:move?.lane===i?move.from*LANE:null,s:n===0?(i>0?7.369:6.044):s,row,hall,used:false,kind})
   }
   const act=pattern[guide+1];
   const pearls=mode==='treat'?6:s>=LAP?(s>=LAP*4&&n%3===0?2:3):(n===0?0:n===1?5:n===2?3:4);
   const span=Math.min(1.54,(s-this.lastS-1.63)/(pearls-1||1));
   for(let k=0;k<pearls;k++){
     const v=speedAt(timeAt(s));
     const gap=act==='L'?Math.min(span,1.09*v/4.32):span;
     const ds=(k+1-pearls)*gap+(act==='L'?Math.min(1.64,1.12*v/4.32):0);
     const z=s+ds;
     const y=act==='L'?.799+1.266*Math.max(0,1-(ds/(v*.573))**2):act==='H'?.51:.758;
     const lines=mode==='treat'?[-1,0,1]:[guide];
     for(const i of lines)this.objects.push({type:'P',lane:i,x:i*LANE,s:z,y,row,hall,used:false,kind:k,gift:mode==='treat'})
   }
   if(n===0||n===2||n===8||n===14||n===26){
     const start=[0,0,21.44,0,0,0,0,0,88.22,0,0,0,0,0,167.13][n]??284.15;
     if(n!==0)for(let j=0;j<(n===26?3:5);j++)this.objects.push({type:'P',lane:0,x:0,s:start+1.51*j,y:.835,row,hall,used:false,kind:j})
   }
   this.lastS=s;this.lastLane=guide
 }
 populate(){
   while(this.lastS<this.s+64)this.nextRow();
   while(this.rows[0]?.s<this.s-13)this.rows.shift();
   if(this.objects[0]?.s<this.s-13)this.objects=this.objects.filter(o=>o.s>this.s-13)
 }
 action(key){
   if(this.finished)return false;
   this.lastAction=this.time;
   if(key==='left'||key==='right'){
      const l=clamp(this.lane+(key==='left'?-1:1),-1,1);
      if(l===this.lane)return false;
      this.origin=this.x;this.turnSide=Math.sign(l*LANE-this.x);this.lane=l;this.turn=0;
      this.shiftAt=this.time;this.turnDuration=turnTime*Math.max(.84,.96*Math.abs(l*LANE-this.origin)/LANE);
      for(const row of this.rows)if(row.hint&&row.s>this.s)row.shown=false;
      this.emit('turn',this.turnSide)
   }else if(key==='jump'){
      if(this.y<.001)this.jump();
      else if(this.vy<0&&this.y<.78)this.pendingJump=.147;
      else return false
   }else if(key==='duck'){
      this.pendingJump=0;
      if(this.y>0)this.vy=Math.min(-10.7,this.vy);
      if(this.slide<=.17)this.emit('slide');
      this.slide=.936;this.duckAt=this.time
   }else return false;
   return true
 }
 jump(){
    this.lead=Math.cos(2*Math.PI*((inHall(this.s)?.503+strides(this.s,this.time)-strides(Math.floor(this.s/LAP)*LAP+REVEAL,timeAt(Math.floor(this.s/LAP)*LAP+REVEAL)):.81+strides(this.s,this.time))))>0?1:-1;
    this.y=.002;this.vy=6.68;this.slide=0;this.pendingJump=0;this.jumpAt=this.time;
    this.jumpCount++;this.land=0;this.emit('jump')
 }
 catchPearl(o){
   o.used=true;o.at=this.time;this.pearls++;this.combo++;
   this.emit('pearl',o);this.energy(o.gift?2:1)
 }
 energy(points){
   if(!this.burst)this.charge+=points;
   if(this.charge>=CHARGE){
     this.charge=0;this.burst=BURST;this.bursts++;this.danger=0;this.cool=0;this.emit('burst');
   }
 }
 crash(o){
    o.used=o.row.hit=true;o.at=this.time;o.smashed=this.burst>0;
    if(this.burst>0){this.crush=.219;this.emit('crush',o);return}
    if(this.cool)return;
    this.hits++;this.hit=.51;this.combo=0;this.eventFault=true;
    if(this.danger>0){this.finished=true;this.reason=o.type;this.emit('fail',o)}
    else {this.danger=DANGER;this.cool=.86;this.emit('hurt',o)}
 }
 step(dt=STEP){
    if(this.finished)return;
    const prev=this.s;
    this.speed=speedAt(this.time+dt*.5);this.time+=dt;this.s+=this.speed*dt;
    if(!this.present&&this.time+1e-7>=60){this.present=true;this.emit('bell')}
    const wasDanger=this.danger;
    for(const prop of ['cool','hit','danger','burst','land','slide','crush'])this[prop]=Math.max(0,this[prop]-dt);
    if(wasDanger&&!this.danger)this.emit('escape');
    const x0=this.x;
    this.turn=clamp(this.turn+dt/this.turnDuration);this.x=lerp(this.origin,this.lane*LANE,smooth(this.turn));
    this.dx=dam(this.dx,(this.x-x0)/dt,27,dt);
    if(this.y>0||this.vy>0){
      this.y+=(this.vy-dt*7.16)*dt;this.vy-=dt*14.32;
      if(this.y<=0){
        this.y=0;this.vy=0;this.land=.192;this.emit('land');
        if(this.pendingJump>0)this.jump()
      }
    }
    this.pendingJump=Math.max(0,this.pendingJump-dt);
    const down=this.slide>.119&&this.y<.325;
    this.skate=clamp(this.skate+dt*(down?5.97:this.y>0?-5.68:-4.716));
    this.crouch=smooth(this.skate);
    this.populate();
    for(const row of this.rows){
      const dz=row.s-this.s;
      if(dz>22)break;
      if(row.mode&&this.eventKey!==row.id&&dz<this.speed*1.781&&dz>0){
        this.eventKey=row.id;this.event=row.mode;this.eventCount++;this.eventFault=false;
        this.eventEnd=this.rows.reduce((t,o)=>o.mode&&o.id===row.id?Math.max(t,o.s+.85):t,row.s+.85);
        this.eventMeter=this.s;this.emit('section',row)
      }
      if(row.hint&&!row.shown&&!this.burst&&this.time<60){
        const cue=row.pattern[this.lane+1],eta=dz/this.speed;
        const dodge=cue==='X',isJump=cue==='L';
        if(cue!=='.'&&eta<(dodge?1.37:isJump?.816:.833)&&eta>.095){
          row.shown=true;
          row.cue=dodge?(row.guide<this.lane?'left':'right'):isJump?'jump':'duck';
          if(!(isJump&&this.y>.23)&&!(cue==='H'&&this.slide>.219))this.emit('hint',row)
        }
      }
      if(!row.evaded&&!row.hit&&dz<-.72){
        row.evaded=true;this.dodges++;this.emit('pass',row)
      }
    }
    if(this.event&&this.s>this.eventEnd){
      const patrol=this.event==='patrol';this.event='';
      if(!this.eventFault){
        this.eventsWon++;
        if(patrol){this.pearls+=6;this.energy(6);this.emit('patrolBonus')}
      }
      this.emit('endSection')
    }
    for(const o of this.objects){
      const dz=o.s-this.s;if(dz>14)break;
      if(o.used||dz<-.77)continue;
      const dx=Math.abs(moving(o,this.s,this.speed)-this.x);
      if(o.type==='P'){
        const throat=distanceToGate(this.s)<4.4;
        if(this.burst?dz<1.78:(dx<.836||throat)&&dz<.488&&Math.abs((this.y+.894-.394*this.crouch)-o.y)<.993)this.catchPearl(o);
        continue
      }
      if(o.cleared||o.row.hit||prev>o.s+.17||dx>(o.type==='X'?.984:.953)||dz>.415)continue;
      const pass=o.type==='L'?(this.y>.528||this.vy>5.33):o.type==='H'?this.slide>.029&&this.y<.15:false;
      if(!pass||this.burst>0)this.crash(o);
      else if(dz<.107)o.cleared=true;
      if(this.finished)return
    }
 }
}
