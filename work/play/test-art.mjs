import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
const [tag,size,...shots]=process.argv.slice(2);
if(tag==='hands'){await testHands();process.exit()}
const [width,height,dpr=1]=size.split('x').map(Number);
const errors=[],browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']});
try{
 const page=await browser.newPage({viewport:{width,height},hasTouch:!!process.env.PHONE,isMobile:!!process.env.PHONE,offline:true});
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,400))});
 page.on('console',m=>{if((m.type()!=='log'&&!m.text().includes('warning X4122'))||process.env.VERBOSE)console.log(m.type(),m.text().slice(0,1500))});
 await page.goto(pathToFileURL((process.env.STUDY?'qa/wip.html':'qa/demo.html')).href+'?qa');
 await page.waitForFunction(()=>window.qa||document.body.dataset.error,undefined,{timeout:45000});
 if(!await page.evaluate(()=>!!window.qa))throw Error(await page.evaluate(()=>document.body.dataset.error));
 await page.evaluate(d=>qa.resize(d),dpr);
 let j=0;
 for(const shot of shots){
   const [id,tt='0',rr='0',aux='0']=shot.split(':');
   const info=await page.evaluate(({id,tt,rr,aux,adjust,init})=>{
    if(init)Function(init)();
    let t=performance.now();
    let stats=qa.draw(id,+tt,+rr,+aux);
    if(adjust){Function(adjust)();stats=qa.draw(id,+tt,+rr,+aux)}
    const ctx=qa.gl.getContext();if(ctx.isContextLost()||ctx.getError()!==0)throw Error('WebGL '+id+' at '+tt);
    const url=qa.gl.domElement.toDataURL('image/png');
    stats.push(ctx.drawingBufferWidth,ctx.drawingBufferHeight,qa.scene.userData.ao??[]);
    return {data:url.split(',')[1],ms:Math.round(performance.now()-t),stats}
   },{id,tt,rr,aux,adjust:process.env.ADJUST,init:process.env.INIT});
   console.log(tag,j,shot,info.stats,info.ms+'ms');
   const file='qa/'+tag+j+'.png',raw=Buffer.from(info.data,'base64');
   if(+dpr!==1)await sharp(raw).resize(width).png().toFile(file);
   else fs.writeFileSync(file,raw);
   j++;
 }
 if(errors.length)process.exitCode=1;
}finally{await browser.close()}

async function testHands(){
 const {Race,STEP,strides,stretchAt}=await import('./race.js');
 const {runner}=await import('./actor.js');
 const {cycle}=await import('./motion.js');
 globalThis.MEDIA={lead:'mesh,'+fs.readFileSync('../review/assets/lead.mesh','base64')};
 const a=runner(undefined,false,false);
 const g=a.body.geometry.attributes;
 const pts=g.position.array,rest=g.rest.array;
 const hands=[],soles=[];
 for(let i=0;i<rest.length;i+=3){if(Math.abs(rest[i])>.808)hands.push(i+1);if(rest[i+1]<.22)soles.push(i+1)}
 const min=ids=>{let z=3;for(const i of ids)z=Math.min(z,pts[i]);return z};
 for(const t of [3.996,11.643,31.14,472.226]){
    const {meters}=await import('./race.js');
    const r=new Race();r.s=meters(t);r.time=t;r.populate();
    const first=r.time;
    const out=[],dt=1/60;let prevW=null,prevA=null;
    for(let i=-5;i<76;i++){
      if(i===0)r.action('duck');
      const phi=strides(r.s,r.time)+cycle(.47);
      const s=r.time+.47;
      a.pose(s,{phase:phi-cycle(s),stretch:stretchAt(r.speed),slide:r.crouch,relax:.758,tuck:.424,sweep:.149});
      const w=a.trace.map(q=>q.wrist.clone()),ank=a.trace.map(q=>q.ankle.clone());
      const dist=(x,y)=>y?Math.max(...x.map((q,n)=>q.distanceTo(y[n]))):0;
      const hand=min(hands),shoe=min(soles);
      let top=0;for(let k=1;k<pts.length;k+=3)top=Math.max(top,pts[k]);
      out.push({i,crouch:r.crouch,hand,shoe,top,dw:dist(w,prevW),da:dist(ank,prevA)});
      prevW=w;prevA=ank;r.step(STEP);r.step(STEP)
    }
    const hold=out.filter(a=>a.crouch>.997),get=(k,f=Math.min,data=out)=>f(...data.map(a=>a[k])).toFixed(4);
    console.log(t,{minHand:get('hand'),duringSlide:[get('hand',Math.min,hold),get('hand',Math.max,hold)],floor:get('shoe'),top:get('top',Math.max,hold),wrist:get('dw',Math.max),ankle:get('da',Math.max)});
    fs.writeFileSync('qa/slide'+t+'.json',JSON.stringify(out))
 }
}
