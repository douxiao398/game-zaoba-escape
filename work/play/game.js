import {cinema} from './render.js';
import {Race,gates,inHall,LAP,LANE,ENTER,REVEAL,EXIT,STEP,CHARGE,BURST,dam,mod,smooth,clamp,timeAt,events,strides,campusName,theme} from './race.js';
import {cycle} from './motion.js';
import {connect} from './input.js';
import * as audio from '../sound.js';

const $=id=>document.getElementById(id),body=document.body;
const canvas=$('stage');
const qa=__DEMO__&&location.search.includes('qa'),lab=__DEMO__&&location.search.includes('lab');
const lost=()=>body.dataset.mode==='error';
function error(e){
  if(lost())return;
  console.error(e.stack||String(e));
  body.dataset.mode='error';body.dataset.error=e.message;
  audio.stopClips();
  if(e.message==='context')$('why').textContent='浏览器暂时释放了显卡内存。请关掉不用的标签页后重新载入。'
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error(new Error('context'))});
function badge(id,value){
 const el=$(id);if(el.textContent!==value)el.textContent=value
}
function bar(id,f){$(id).style.transform='scaleX('+clamp(f)+')'}
function show(id,state){
 const el=$(id);if(el.hidden===state)el.hidden=!state
}
const nextPaint=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
const key='dawn.dash.3.';
function read(k,d){
 try{return localStorage.getItem(key+k)??d}catch{return d}
}
function save(k,x){try{localStorage.setItem(key+k,String(x))}catch{}}
const short=n=>Math.floor(n).toLocaleString('en-US');
const two=n=>String(n|0).padStart(2,'0');
async function boot(){
 async function progress(text,p){
   if(lost())throw Error('context');
   badge('progress',text);bar('loadDone',p/100);badge('loadNum',p+'%');
   if(!lab)await nextPaint()
 }
 if(!qa)await progress('正在赶去早八',4);
 const view=await cinema(canvas,qa||lab);
 if(__DEMO__)window.qa=view;
 if(qa){body.dataset.mode='study';return}
 const touch=view.small,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 body.dataset.touch=String(touch);
 let best=Math.max(0,+read('best','0')|0),fine=read('detail','1')!=='0',volume=read('sound','1')==='1';
 let mode='loading',previous='menu',lastFrame=0,lastShown=-3,world=0,span=0,owed=0;
 let attempt=0,follow=0,threat=0,side=1,region='',foot=0;
 let patrolBonus=0,rescue=0,surge=0,arrival=0,meter=-1,advice=null,ending='',oldBest=best;
 let changed=true,resetGesture=()=>{};
 const race=new Race(event);
 const setMode=m=>{
   mode=m;body.dataset.mode=m;span=0;changed=true;
   if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
   resetGesture()
 };
 function quality(){
   badge('qualityText',fine?(view.lens.can?'精细':'兼容'):'流畅');
   $('quality').setAttribute('aria-label','当前'+$('qualityText').textContent+'画质，点按切换');
   const area=innerWidth*innerHeight;
   const cap=fine?(touch?2.62:3.99):(touch?.799:1.31);
   const size=Math.min(Math.sqrt(cap*1000000/area),fine?Math.min(devicePixelRatio,touch?2.85:2.25):touch?1.53:1);
   view.resize(size);
   view.lens.setEconomy(!fine);
   changed=true
 }
 function sound(on,viaGesture=false){
   body.dataset.muted=on?'no':'yes';
   $('sound').setAttribute('aria-label',on?'静音':'打开声音');
   volume=on;
   if(viaGesture||!on)audio.toggle(on);
   if(viaGesture){
      save('sound',Number(on));
      if(on){
        audio.fx('button');if(mode==='play')audio.fx(region)
      }
   }
 }
 function fx(k,q){
    if(__DEMO__&&window.__take)view.time=world;
    if(volume)audio.fx(k,q)
 }
 function event(k,o){
   switch(k){
     case 'section':if(o.mode==='patrol')side=race.x>0?-1:1;fx('button');return;
     case 'patrolBonus':patrolBonus=1.227;fx('pearl',6);return;
     case 'endSection':return;
     case 'hint':advice=o;return;
     case 'pass':return;
     case 'pearl':fx('pearl',race.combo);return;
     case 'burst':surge=.811;advice=null;fx('burst');return;
     case 'escape':rescue=1.29;return;
     case 'bell':arrival=2.46;fx('bell');return;
     case 'hurt':
       advice=null;side=race.x>0?-1:1;
       fx('hurt');return;
     case 'fail':
        ending=race.present?'win':'fail';
        audio.stopClips();fx(ending,race.time);advice=null;setMode('fall');return;
     case 'slide':case 'jump':case 'turn':
       if(advice&&((k==='turn'&&['left','right'].includes(advice.cue))||(k==='jump'&&advice.cue==='jump')||(k==='slide'&&advice.cue==='duck')))advice=null;
   }
   fx(k)
 }
 function begin(){
   audio.stopClips();if(volume)audio.unlock();
   const introductory=attempt++===0&&read('visited','0')!=='1';
   race.reset(introductory?759:Math.floor(Math.random()*0x7fffffff)+1);
   save('visited',1);
   owed=follow=threat=patrolBonus=surge=rescue=arrival=0;ending='';side=1;region='yard';meter=-1;advice=null;oldBest=best;
   foot=footIndex();
   setMode('play');fx('start');fx('yard');
   lastFrame=performance.now()
 }
 function footIndex(){
    const u=mod(race.s,LAP),inside=inHall(u);
    const at=race.s-u+REVEAL;
    const d=strides(race.s,race.time)+(inside?cycle(.288)-strides(at,timeAt(at)):cycle(.47));
    return Math.floor((d-.019)*2)
 }
 function remember(){
    const distance=Math.floor(race.s+1e-6);
    if(distance>best){best=distance;save('best',best)}
    return distance
 }
 function result(){
    const distance=remember(),record=distance>oldBest;
    body.dataset.win=race.present?'yes':'no';
    badge('ran',short(distance)+' m');badge('lasted',race.time.toFixed(1)+' s');
    badge('caught',short(race.pearls));badge('record',short(best)+' m');
    badge('status',record?'新纪录':'最佳纪录');
    const reason=race.present?('主任追上了你。最高时速 '+(race.speed*3.6).toFixed(1)+' 公里'):race.reason==='H'?'红横杆下，记得滑过去。':race.reason==='X'?'蓝色路牌前，提早换道。':'矮障碍前，跳起来。';
    badge('reason',reason);setMode('record')
 }
 function menu(){
    remember();audio.stopClips();badge('personal',short(best)+' m');setMode('menu')
 }
 function pause(){
    if(!['play','resume'].includes(mode))return;
    audio.stopClips();remember();
    const location=inHall(race.s)?'第一食堂':gates(race.s).neck>.78?'教学楼':campusName(theme(race.seed,Math.floor((race.s+LAP-EXIT)/LAP)));
    badge('where',location+'　·　'+short(race.s)+' m');
    badge('pauseRestart','重新开始');
    setMode('pause')
 }
 function resume(){
    if(mode!=='pause')return;
    if(volume)audio.unlock();
    fx('button');setMode('resume');lastFrame=performance.now()
 }
 function help(){
   if(mode==='help'){setMode(previous);return}
   if(mode==='play')pause();
   if(!['pause','menu','record'].includes(mode))return;
   previous=mode;setMode('help')
 }
 function button(k){
   if(k==='mute'){sound(!volume,true);return}
   if(volume)audio.unlock();
   switch(k){
    case 'start':if(mode==='menu'||mode==='record')begin();return;
    case 'menu':if(mode==='pause'||mode==='record')menu();break;
    case 'quality':fine=!fine;save('detail',Number(fine));quality();break;
    case 'help':case 'close':help();break;
    case 'pause':pause();return;
    case 'resume':resume();return;
    case 'restart':
      begin();return;
    default:return
   }
   fx('button')
 }
 resetGesture=connect(canvas,{
   dispatch:k=>mode==='play'&&race.action(k),
   play:()=>mode==='play',
   escape:()=>{if(mode==='help')help();else if(mode==='record')menu();else if(mode==='pause')resume();else pause()},
   mute:()=>sound(!volume,true),
   help,toggle:()=>mode==='pause'?resume():pause(),
   primary:()=>{if(mode==='menu'||mode==='record')begin();else if(mode==='pause')resume();else if(mode==='help')help()},
   away:()=>{if(mode!=='loading')remember();pause();audio.suspend()},button
 });
 function announce(txt='',icon='clock',color=''){
   show('notice',!!txt);
   if(!txt||$('noticeText').textContent===txt)return;
   $('notice').classList.toggle('location',icon==='bank');
   badge('noticeText',txt);$('noteIcon').setAttribute('href','#i-'+icon);$('cueStatus').dataset.color=color
 }
 function hud(){
   const r=race,t=r.time,u=mod(r.s,LAP);
   if(meter!==Math.floor(r.s+1e-6)){meter=Math.floor(r.s+1e-6);badge('metres',short(meter))}
   badge('time',r.present?(r.speed*3.6).toFixed(1)+' km/h':'07:59:'+two(t));
   $('clockBox').classList.toggle('done',r.present);
   $('bellIcon').setAttribute('href',r.present?'#i-tick':'#i-clock');
   bar('elapsed',t/60);
   badge('gaugeName',r.burst?'爆笑':'珍珠');badge('count',r.burst?r.burst.toFixed(1):r.charge+'/'+CHARGE);
   bar('charge',r.burst?r.burst/BURST:r.charge/CHARGE);
   const hint=advice&&advice.s-r.s>-.06&&!r.burst&&!r.finished;
   show('cue',!!hint);
   show('guide',t<1.923&&!hint&&r.lastAction<0);
   if(hint){
      const k=advice.cue;
      $('direction').style.transform='rotate('+({left:-90,right:90,jump:0,duck:180})[k]+'deg)';
      badge('cueText',({jump:'跳过矮障碍',duck:'滑过横杆',left:'向左换道',right:'向右换道'})[k])
   }
   if(arrival>.005)announce('08:00  打卡成功！继续跑','tick','ok');
   else if(r.burst>0&&!r.event)announce('爆笑无敌　'+r.burst.toFixed(1)+' s','next','burst');
   else if(r.danger>0)announce('主任在追！　'+r.danger.toFixed(1)+' s','fish','danger');
   else if(patrolBonus>0)announce('躲过巡课　珍珠 +6','tick','ok');
   else if(r.event)announce(events[r.event]+(r.burst?'　无敌 '+r.burst.toFixed(1)+' s':r.event==='treat'?'　双倍能量':''),r.event==='patrol'?'fish':'next',r.burst?'burst':'');
   else if(rescue>0)announce('甩掉主任了','tick','ok');
   else if(u>ENTER+.89&&u<ENTER+6.71)announce('第一食堂','bank');
   else if(u>EXIT+.97&&u<EXIT+6.64)announce(campusName(theme(r.seed,1+Math.floor(r.s/LAP))),'bank');
   else announce();
   const hit=Math.sin(3.14159*r.hit/.51);
   $('flash').style.opacity=String(Math.min(.91,.43*hit+(r.danger?.171+.079*Math.sin(t*5.33):0)));
   $('glow').style.opacity=String(Math.min(.89,.51*surge+(r.burst?.233+.09*Math.sin(t*5.21):0)));
   const gate=Math.min(Math.abs(u-ENTER),Math.abs(u-EXIT));
   $('shutter').style.opacity=String(smooth(1-gate/1.167)*.993)
 }

 function step(){
   const r=race;
   race.step(STEP);
   follow=dam(follow,r.x,touch?16.69:9.49,STEP);
   threat=dam(threat,r.danger>0?1:r.event==='patrol'?.986:0,r.danger>0?4.9:4.2,STEP);
   if(r.finished)return;
   const site=inHall(r.s)?'hall':'yard';
   if(site!==region){
     region=site;fx(region);foot=footIndex();if(site==='hall')side=-1
   }
   const index=footIndex();
   if(index>foot&&r.y<.009&&!r.slide&&!r.land&&r.hit<.039)fx('shoes',index);
   foot=index;
   patrolBonus=Math.max(0,patrolBonus-STEP);rescue=Math.max(0,rescue-STEP);surge=Math.max(0,surge-STEP);arrival=Math.max(0,arrival-STEP);
 }
 function advance(dt){
   span+=dt;world+=dt;
   if(mode==='play'){
     owed+=dt;
     while(owed>=STEP-1e-8&&mode==='play'){owed-=STEP;step()}
   }else if(mode==='fall'&&span>=.485)result();
   else if(mode==='resume'&&span>=1.491){
     setMode('play');fx(region)
   }
 }
 function paint(){
   let info;
   const active=mode==='help'?previous:mode;
   if(active==='menu'||active==='record'){
      for(const a of ['glow','flash','shutter'])$(a).style.opacity=0;
      info=view.portrait(reduce?0:world,active==='menu'?'':ending)
   }else{
      hud();
      if(mode==='resume')badge('ready',String(Math.max(1,Math.ceil(3-span*2.014))));
      info=view.run(race,{follow,threat,side,fall:mode==='fall'?span:0});
      if(mode==='fall')$('shutter').style.opacity=String(.846*smooth((span-.213)/.296))
   }
   changed=false;lastShown=world;return info
 }
 function frame(now){
   if(lost())return;
   try{
     const dt=lastFrame?clamp((now-lastFrame)*.001,0,.099):0;
     lastFrame=now;
     if(!document.hidden)advance(dt);
     if(changed||['play','fall','resume'].includes(mode)||((mode==='menu'||mode==='record')&&!reduce&&world-lastShown>=.0395))paint();
     requestAnimationFrame(frame)
   }catch(e){error(e)}
 }
 async function setup(){
   sound(volume);
   view.resize(1,416,256);
   await progress('食堂正在开门',12);
   const hall=view.setup('hall');
   await progress('摆好食堂餐盘',26);
   const first=view.prepare(hall);
   await progress('正在布置校道',36);
   const yard=view.setup('yard');
   const second=view.prepare(yard);
   await progress('阳光穿过树梢',52);
   await first;
   view.portrait(0);view.draw('game',118);
   await progress('扶起倒下的车',68);
   await second;
   view.draw('game',0);view.draw('game',20.25);view.draw('game',53,0,-2);
   await progress('草鱼主任就位',81);
   view.draw('game',157,0,-3);view.draw('game',211,1,-3);
   view.draw('game',687,0);view.draw('game',1476);
   view.portrait(.713,'win');
   quality();
   await progress('马上响铃',98);
   menu();paint();
   if(lost())return;
   if(__DEMO__)Object.assign(view,{race,paint,advance,step,execute:k=>race.action(k),button,getMode:()=>mode,getStats:()=>({best,world,span,region,quality:fine,volume,foot,mode,threat,follow,side}),offline:audio.offline});
   addEventListener('resize',()=>{
      if(lost())return;quality();if(lab)paint()
   });
   if(!lab)requestAnimationFrame(frame);
   if(__DEMO__)view.ready=true;
 }
 await setup()
}
boot().catch(error);
