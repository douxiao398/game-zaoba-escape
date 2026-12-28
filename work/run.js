// Metres along the centre path are authoritative. The renderer keeps its origin at the runner.
export const LANE=2.44, STEP=1/120, CHARGE=24, BURST=5.6, DANGER=6.5;
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const dam=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const mod=(x,y)=>((x%y)+y)%y;
export function rand(seed) {
  let t=seed|0;
  return ()=>{t+=0x6D2B79F5;let n=t;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296};
}
export const inHall=s=>mod(s,600)>=180&&mod(s,600)<360;
export const hallMix=s=>smooth((90-Math.abs(mod(s,600)-270)+2)/6);
export const gameSpeed=t=>Math.min(15.2,8.1+t*(3.8/60));
const moveT=.212;
const TUTOR=[
  [27,'.L.',0,'jump'],[50,'.H.',0,'duck'],[74,'.X.',-1,'left'],
  [94,'X.L',0,'right'],[115,'LL.',1,''],[134,'X.H',0,''],[152,'LH.',1,''],
  [174,'X.X',0,''],[194,'.LX',0,''],[212,'L.X',0,'']
];
// Each symbol is one lane. L low, H overhead, X solid, dot open. Prefer a side path
// when it doesn't force crossing the entire road; later patterns add mandatory gestures.
const waves=[
  ['L.X','X.H','L.X','X.L'],['XX.','L.X','.HH','X.L'],['HL.','XLH','L.X','..X'],
  ['H.X','.XL','HHL','X.H'],['.X.','LLL','X.X','X..'],['.HX','HLX','X.L','.XH'],
  ['H..','X.L','HHH','.LX'],['X.X','L.X','XX.','XXL'],['.LL','X.H','HLX','L.X'],
  ['.HX','X.X','LLH','LX.'],['XH.','X.L','L.X','LXL'],['.X.','H.X','XH.','HH.']
];
function cost(symbol,from,i){
  return (symbol==='X'?999:symbol==='.'?0:.92)+Math.abs(from-i)*.55;
}
export class Race {
  constructor(fire=()=>{},seed=2026) {
    this.emit=fire;this.seed=seed;this.reset();
  }
  reset(seed=this.seed){
    this.random=rand(seed);this.finished=false;this.present=false;this.time=0;this.s=0;this.speed=gameSpeed(0);
    this.lane=0;this.x=0;this.origin=0;this.dir=1;this.turn=1;this.turnDuration=moveT;this.dx=0;
    this.y=0;this.vy=0;this.slide=0;this.crouch=0;this.pendingJump=0;this.land=0;
    this.cool=0;this.danger=0;this.hit=0;this.hits=0;this.jumpCount=0;this.dodges=0;
    this.pearls=0;this.combo=0;this.charge=0;this.burst=0;this.bursts=0;
    this.rows=[];this.objects=[];this.created=0;this.lastS=0;this.lastLane=0;this.seq=[];this.sequence=-1;
    this.intro=true;this.populate();
  }
  nextRow(){
    const n=this.created++;let dist,pattern,guide,hint='';
    if(n<TUTOR.length) [dist,pattern,guide,hint]=TUTOR[n];
    else {
      const r=this.random;
      if(!this.seq.length){
        let k=Math.floor(r()*waves.length);
        if(k===this.sequence)k=(k+1)%waves.length;
        this.sequence=k;
        const flip=r()>.5;
        this.seq=waves[k].map(p=>flip?[...p].reverse().join(''):p);
      }
      pattern=this.seq.shift();
      const prev=this.lastLane;
      const best=[-1,0,1].map(i=>[i,cost(pattern[i+1],prev,i)+r()*.19]).sort((a,b)=>a[1]-b[1])[0];
      guide=best[0];
      if(Math.abs(guide-prev)>1 && pattern[1]==='X'){
        // suppress a two-lane reversal straight into a closed centre
        pattern=pattern[0]+'.'+pattern[2];guide=0;
      }
      const gap=17.7-3.05*clamp((this.lastS-270)/1000)+r()*3.8;
      dist=this.lastS+gap;
      // Keep the doorways and the bell stripe readable during environment changes.
      const pos=mod(dist,600);
      for(const gate of [180,360,600])if(pos>gate-9&&pos<gate+8)dist+=gate-pos+8;
      if(pos<7)dist+=7-pos;
    }
    const row={n,s:dist,pattern,guide,hint,hit:false,evaded:false,shown:false};
    this.rows.push(row);
    for(let i=-1;i<=1;i++){
      const type=pattern[i+1];
      if(type!=='.')this.objects.push({type,lane:i,x:i*LANE,s:dist,row,hall:inHall(dist),used:false,kind: n%4});
    }
    const act=pattern[guide+1];
    const pearls=n<3?5:4+((n%4)===0?1:0);
    // A visible trail hints at a route. Other valid routes are equally safe.
    for(let k=0;k<pearls;k++){
      const gap=act==='L'?1.65:1.95;
      const ds=(k-(pearls-1))*gap+(act==='L'?2.4:0);
      const coinS=dist+ds;
      const y=act==='L'?.84+1.49*Math.max(0,1-(ds/4.92)**2):act==='H'?.58:.86;
      this.objects.push({type:'P',lane:guide,x:guide*LANE,s:coinS,y,row,used:false,kind:k});
    }
    this.lastLane=guide;this.lastS=dist;
  }
  populate(){
    while(this.lastS<this.s+110)this.nextRow();
    while(this.rows.length&&this.rows[0].s<this.s-14)this.rows.shift();
    if(this.objects.length&&this.objects[0].s<this.s-14)this.objects=this.objects.filter(o=>o.s>this.s-14);
  }
  action(key){
    if(this.finished)return;
    if(key==='left'||key==='right'){
      const l=clamp(this.lane+(key==='left'?-1:1),-1,1);
      if(l!==this.lane){
        this.origin=this.x;this.dir=Math.sign(l*LANE-this.x);this.lane=l;this.turn=0;
        this.turnDuration=moveT*Math.max(1,.85*Math.abs(l*LANE-this.origin)/LANE);
        // Reassess a still-active tutorial row on the destination lane, so
        // both escape routes count and a second quick swipe gets a fresh cue.
        for(const row of this.rows)if(row.hint&&row.s>this.s)row.shown=false;
        this.emit('turn',this.dir)
      }
    }else if(key==='jump'){
      if(this.y<.001)this.jump();
      else if(this.vy<0&&this.y<.78)this.pendingJump=.14;
    }else if(key==='duck'){
      this.pendingJump=0;
      if(this.y>0)this.vy=Math.min(-14,this.vy);
      if(this.slide<=.18)this.emit('slide');
      this.slide=.85;
    }
  }
  jump(){
    this.y=.002;this.vy=9.4;this.slide=0;this.crouch=0;this.pendingJump=0;this.jumpCount++;this.land=0;
    this.emit('jump');
  }
  catchPearl(o){
    o.used=true;this.pearls++;this.combo++;
    if(!this.burst)this.charge++;
    this.emit('pearl',o);
    if(this.charge>=CHARGE){
      this.charge=0;this.burst=BURST;this.bursts++;this.danger=0;this.cool=0;this.emit('burst');
    }
  }
  crash(o){
    o.used=o.row.hit=true;
    if(this.burst>0){this.emit('crush',o);return}
    if(this.cool)return;
    this.hits++;this.hit=.52;this.combo=0;
    if(this.danger>0){this.finished=true;this.reason=o.type;this.emit('fail',o)}
    else {this.danger=DANGER;this.cool=.84;this.emit('hurt',o)}
  }
  step(dt){
    if(this.finished)return;
    const prev=this.s;
    this.speed=gameSpeed(this.time+dt*.5);this.time+=dt;this.s+=this.speed*dt;
    if(!this.present&&this.time+1e-7>=60){this.present=true;this.emit('bell')}
    const wasDanger=this.danger;
    this.cool=Math.max(0,this.cool-dt);this.hit=Math.max(0,this.hit-dt);this.danger=Math.max(0,this.danger-dt);
    if(wasDanger&&!this.danger)this.emit('escape');
    this.burst=Math.max(0,this.burst-dt);
    this.land=Math.max(0,this.land-dt);
    this.slide=Math.max(0,this.slide-dt);this.crouch=dam(this.crouch,this.slide>.075?1:0,29,dt);
    const x0=this.x;
    this.turn=clamp(this.turn+dt/this.turnDuration);
    this.x=lerp(this.origin,this.lane*LANE,smooth(this.turn));
    this.dx=dam(this.dx,(this.x-x0)/dt,18,dt);
    if(this.y>0||this.vy>0){
      this.y+=(this.vy-dt*11.35)*dt;this.vy-=dt*22.7;
      if(this.y<=0){
        this.y=0;this.vy=0;this.land=.18;this.emit('land');
        if(this.pendingJump>0)this.jump();
      }
    }
    this.pendingJump=Math.max(0,this.pendingJump-dt);
    this.populate();
    for(const row of this.rows){
      const dz=row.s-this.s;
      if(dz>22)break;
      if(row.hint&&!row.shown){
        const cue=row.pattern[this.lane+1];
        const eta=dz/this.speed;
        if(cue!=='.' && eta<(cue==='X'?1.165:cue==='L'?.697:.766) && eta>.219){
          row.shown=true;
          row.hint=cue==='X'?(row.guide<this.lane?'left':'right'):cue==='L'?'jump':'duck';
          this.emit('hint',row);
        }
      }
      if(!row.evaded&&!row.hit&&dz<-.66){
        row.evaded=true;this.dodges++;this.emit('pass',row)
      }
    }
    // Use a forgiving front edge and a narrower player hull than the costume.
    for(const o of this.objects){
      const dz=o.s-this.s;
      if(dz>13)break;
      if(o.used||dz<-.91)continue;
      const dx=Math.abs(o.x-this.x);
      if(o.type==='P'){
        if(this.burst?dz<1.6:dx<.93&&dz<.68&&Math.abs((this.y+.92-.45*this.crouch)-o.y)<1.09)this.catchPearl(o);
        continue;
      }
      if(o.row.hit||prev>o.s+.365||dx>(o.type==='X'?1.025:1.0))continue;
      if(dz>.494)continue;
      const pass=o.type==='L'?(this.y>.618||this.vy>7.8):o.type==='H'?this.slide>.024&&this.y<.19:false;
      if(!pass||this.burst>0)this.crash(o);
    }
  }
}
