const KEYS={ArrowUp:'jump',Space:'jump',KeyW:'jump',ArrowDown:'duck',KeyS:'duck',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
export function connect(stage,actions){
 const {dispatch,play,escape,mute,toggle,primary,help}=actions;
 let finger=null;
 const end=()=>{finger=null};
 addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
   const k=e.code,action=KEYS[k];
   if(k==='Tab')return;
   if((k==='Enter'||k==='Space')&&e.target.closest?.('button:focus-visible'))return;
   if(!action&&!['Escape','KeyP','KeyM','Enter','KeyH'].includes(k))return;
   e.preventDefault();
   if(e.repeat)return;
   if(k==='Escape')escape();
   else if(k==='KeyM')mute();
   else if(k==='KeyH')help();
   else if(k==='KeyP')toggle();
   else if(k==='Enter'||(k==='Space'&&!play()))primary();
   else if(play())dispatch(action)
 });
 function attempt(x,y){
   if(!finger||finger.done)return;
   const dx=x-finger.x,dy=y-finger.y;
   const click=finger.type==='mouse';
   const limit=Math.max(click?12:16,Math.min(31,Math.min(innerWidth,innerHeight)*.052));
   if(Math.max(Math.abs(dx),Math.abs(dy))<limit)return;
   finger.done=true;
   dispatch(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'jump':'duck'))
 }
 stage.addEventListener('pointerdown',e=>{
   if(!play()||finger||!e.isPrimary||e.button!==0)return;
   e.preventDefault();
   finger={id:e.pointerId,x:e.clientX,y:e.clientY,type:e.pointerType,start:performance.now(),done:false};
   try{stage.setPointerCapture(e.pointerId)}catch{}
 });
 stage.addEventListener('pointermove',e=>{
   if(e.pointerId===finger?.id&&play())attempt(e.clientX,e.clientY)
 });
 stage.addEventListener('pointerup',e=>{
   if(e.pointerId!==finger?.id)return;
   if(play()){
    attempt(e.clientX,e.clientY);
    if(!finger.done&&performance.now()-finger.start<407)dispatch('jump')
   }
   end()
 });
 for(const event of ['lostpointercapture','pointercancel'])stage.addEventListener(event,e=>{if(finger?.id===e.pointerId)end()});
 addEventListener('contextmenu',e=>e.preventDefault());
 const sleep=()=>{end();actions.away()};
 addEventListener('blur',sleep);addEventListener('pagehide',sleep);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep()});
 document.addEventListener('click',e=>{
   const b=e.target.closest('button[data-do]');
   if(!b||b.disabled)return;
   if(e.detail!==0)b.blur();
   actions.button(b.dataset.do)
 });
 return end
}
