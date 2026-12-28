import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Race,timeAt,STEP} from './race.js';
import {guide} from './test-race.mjs';
export async function openPage({width,height,mobile=false,dpr=1,channel='chrome',release=false,query='lab',take=false}){
 const errors=[],traffic=[],logs=[];
 const browser=await chromium.launch({channel,headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,offline:true});
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,650))});
 page.on('request',request=>{if(/^https?:/i.test(request.url()))traffic.push(request.url())});
 page.on('console',m=>{if(m.type()==='error'){console.log('console',m.text().slice(0,480));errors.push(m.text().slice(0,380))}else if(!m.text().includes('warning X4122'))logs.push(m.text().slice(0,420))});
 if(take)await page.addInitScript(()=>window.__take=[]);
 const file=release?'../../outputs/12-早八逃亡-完整版.html':'qa/demo.html';
 const probe=process.env.TIMING?await page.context().newCDPSession(page):null;
 if(probe){
   await probe.send('Profiler.enable');
   await probe.send('Profiler.setSamplingInterval',{interval:850});
   await probe.send('Profiler.start');
   await page.addInitScript(()=>{
     window.timings=[];
     const t0=performance.now(),listen=new MutationObserver(()=>{
       const e=document.getElementById('loadNum');if(e)timings.push([Math.round(performance.now()-t0),e.textContent])
     });
     document.addEventListener('DOMContentLoaded',()=>listen.observe(document.getElementById('loadNum'),{childList:true}));
   })
 }
 const start=performance.now();
 try{
   await page.goto(pathToFileURL(file).href+(query?'?'+query:''));
   await page.waitForFunction(()=>['menu','error'].includes(document.body.dataset.mode),undefined,{timeout:55000});
   const info=await page.evaluate(()=>({mode:document.body.dataset.mode,err:document.body.dataset.error,screen:[innerWidth,innerHeight,devicePixelRatio],draw:[stage.width,stage.height]}));
   if(info.err)throw Error(info.err);
   if(probe){
      const {profile}=await probe.send('Profiler.stop'),map=new Map(),total=profile.samples.length;
      for(const {callFrame,hitCount} of profile.nodes){
        const name=(callFrame.functionName||'@')+':'+callFrame.lineNumber;
        map.set(name,(map.get(name)||0)+hitCount)
      }
      const data={profile,timings:await page.evaluate(()=>timings)};
      fs.writeFileSync('qa/'+process.env.TIMING+'-start.json',JSON.stringify(data));
      console.log('timings',data.timings,'top',Array.from(map).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([key,f])=>key+' '+(100*f/total).toFixed(1)+'%').join(', '))
   }
   console.log(channel,info,'init',Math.round(performance.now()-start),logs.slice(0,1))
 }catch(e){console.log(logs.slice(-3));await browser.close();throw e}
 return {browser,page,errors,traffic,logs}
}
export function runLog(max=77,seed=759,ignores=[],margin=.016){
 const keys=[],events=[];
 const r=new Race((k,o)=>{events.push([r.time,r.s,k,o?.row?.n])},seed);
 for(let i=0;i<=max/STEP&&!r.finished;i++){
    if(i%3===0){
       const key=guide(r,margin);
       const reject=ignores.some(([from,to])=>r.s>=from&&r.s<to);
       if(key&&!reject){keys.push([i,key]);r.action(key)}
    }
    r.step(STEP)
 }
 return {keys,events,r}
}
export async function feed(page,keys){
 await page.evaluate(({list,dt})=>{
   window.moves=list;window.si=0;
   window.seek=(time,draw=true)=>{
      const target=Math.round(time/dt);
      while(moves.length&&moves[0][0]<=target&&qa.getMode()==='play'){
         const [at,key]=moves.shift();qa.advance((at-si)*dt);
         if(qa.getMode()==='play')qa.execute(key);si=at
      }
      if(target>=si)qa.advance((target-si)*dt);
      si=target;if(draw)qa.paint()
   }
 },{list:keys,dt:STEP})
}
async function screens(tag,size,states,options=[]){
 const [width,height,dpr=1]=size.split('x').map(Number),mobile=options.includes('phone')||width<620;
 const channel=process.env.BROWSER||'chrome';
 const {page,browser,traffic,errors}=await openPage({width,height,mobile,dpr,channel});
 const snap=async index=>page.screenshot({path:'qa/'+tag+index+'.png',scale:'css',animations:'disabled'});
 const lab=f=>page.evaluate(f);
 try{
   let idx=0;
   await feed(page,runLog(Math.max(130,...states.map(a=>a.startsWith('t')?+a.slice(1)||0:timeAt(+a)||0))+3).keys);
   for(const q of states){
      if(q==='menu')await lab(()=>{qa.button('menu');qa.paint()});
      else if(q==='help')await lab(()=>{qa.button('help');qa.paint()});
      else if(q==='close'){await lab(()=>{qa.button('close');qa.paint()});continue}
      else if(q==='start'||q==='idle'){
        await lab(()=>{qa.button('start');qa.paint()});if(q==='idle')await feed(page,[]);continue
      }else if(q==='pause'){await lab(()=>{qa.button('pause');qa.paint()})}
      else if(q==='resume'){await lab(()=>{qa.button('resume');qa.advance(1.499);qa.paint()});continue}
      else if(q==='end'){await lab(()=>{qa.button('pause');qa.button('restart');qa.paint()})}
      else if(q==='fail'){await lab(()=>{qa.advance(5.56);qa.advance(.502);qa.paint()})}
      else if(q==='quality'){await lab(()=>{qa.button('quality');qa.paint()});continue}
      else if(q.includes('x')){const [w,h]=q.split('x').map(Number);await page.setViewportSize({width:w,height:h});await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{qa.paint();done()})))}
      else await page.evaluate(v=>seek(v),q.startsWith('t')?Number(q.slice(1)):timeAt(+q));
      console.log(tag,idx,q,await lab(()=>[qa.getMode(),qa.race.s.toFixed(2),qa.race.hits,qa.race.pearls,qa.race.burst.toFixed(1)]));
      await snap(idx++)
   }
   assert.equal(errors.length+traffic.length,0)
 }finally{await browser.close()}
}
const [test,tag,size,...states]=process.argv.slice(2);
if(process.argv[1]?.endsWith('test-browser.mjs')&&test==='screens')await screens(tag,size,states,process.env.PHONE?['phone']:[]);

async function acceptance(tag,size,channel='chrome',options=[]){
 const [width,height,dpr=1]=size.split('x').map(Number);
 const mobile=options.includes('phone')||width<620,release=!options.includes('debug');
 const {page,browser,errors,logs,traffic}=await openPage({width,height,dpr,mobile,channel,release,query:''});
 const {meters}=await import('./race.js');
 const session=mobile?await page.context().newCDPSession(page):null;
 const by=id=>page.locator(id);
 const mode=()=>page.evaluate(()=>document.body.dataset.mode);
 const current=()=>page.evaluate(()=>parseInt(document.querySelector('#metres').textContent.replace(/,/g,''),10));
 const get=id=>by(id).textContent();
 const snap=async name=>await page.screenshot({path:'qa/'+tag+'-'+name+'.png',scale:'css'});
 const wait=ms=>page.waitForTimeout(ms);
 const awaitMode=async(to,timeout=8000)=>page.waitForFunction(m=>document.body.dataset.mode===m,to,{timeout});
 const press=async selector=>{if(mobile)await by(selector).tap({timeout:3000});else await by(selector).click({timeout:3000})};
 const when=async s=>{
    await page.waitForFunction(x=>Number(document.getElementById('metres').textContent.replace(/,/g,''))>=x||document.body.dataset.mode!=='play',s,{timeout:18000});
    assert.equal(await mode(),'play','interrupted before '+s)
 };
 async function swipe(dir){
   const {width:w,height:h}=page.viewportSize();
   const [sx,sy]={jump:[0,-1],duck:[0,1],left:[-1,0],right:[1,0]}[dir],x=Math.floor(w*.5),y=Math.floor(h*.72);
   const send=(type,n)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:n<0?[]:[{x:x+sx*n,y:y+sy*n,radiusX:4,radiusY:4,id:1}]});
   await send('touchStart',0);await send('touchMove',36);await send('touchMove',74);await send('touchEnd',-1)
 }
 let input=0;
 async function action(dir){
   if(mobile)await swipe(dir);
   else await page.keyboard.press(({left:['ArrowLeft','a'],right:['d','ArrowRight'],duck:['ArrowDown','s'],jump:['Space','w','ArrowUp']})[dir][input%2]);
   input++
 }
 const testLabel=async id=>{const box=await by(id).boundingBox();assert(box&&box.x>=-.1&&box.y>=-.1&&box.x+box.width<=page.viewportSize().width+.4&&box.y+box.height<=page.viewportSize().height+.4,JSON.stringify([id,box]))};
 const brief=options.includes('brief');
 try{
   if(release)assert.equal(await page.evaluate(()=>typeof window.qa),'undefined');
   assert(!traffic.length);
   await testLabel('#title button.launch');
   await snap('home');
   await press('#title button.minor');assert.equal(await mode(),'help');
   await testLabel('#help .launch');await testLabel('#help .close');await snap('help');
   if(mobile)await press('#help button.launch');else await page.keyboard.press('Escape');
   await awaitMode('menu');
   const muted=()=>page.getAttribute('body','data-muted');
   assert.equal(await muted(),'no');await press('#sound');assert.equal(await muted(),'yes');
   if(mobile)await press('#sound');else await page.keyboard.press('m');
   assert.equal(await muted(),'no');
   await press('#quality');assert.equal(await get('#qualityText'),'流畅');
   if(!options.includes('eco')){await press('#quality');assert.match(await get('#qualityText'),/精细|兼容/)}
   if(mobile)await press('#title button.launch');else await page.keyboard.press('Enter');
   await awaitMode('play');
   const start=performance.now();
   await when(2);
   if(mobile)await press('#pauseBtn');else await page.keyboard.press('p');
   await awaitMode('pause');
   const was=await current();
   await press('#pause [data-do=help]');assert.equal(await mode(),'help');
   await press('#help button.close');await awaitMode('pause');
   if(mobile){
      await page.setViewportSize({width:height,height:width});await wait(289);await testLabel('#pause .launch');
      await snap('rotated');await page.setViewportSize({width,height});await wait(234)
   }
   assert.equal(await current(),was,'moved in pause');
   await press('#pause button.launch');await awaitMode('resume');await awaitMode('play');
   if(brief){
      await when(11);await action('jump');await when(17);await action('duck');await when(20);
      assert(!(await get('#noticeText')).includes('主任'));
      await snap('brief');assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
      console.log('brief',tag,'ok');return
   }
   const journey=options.includes('journey');
   const {keys}=runLog(journey?348.675:options.includes('long')?137:70.2);
   const targets=keys.map(([step,k])=>[Math.round(meters(step*STEP)),k]);
   const notes=[0,9,13,18,32,55,91,98,103,106,121,149,152,182,204,278,288,303,324,337,393,484,612,688].filter(s=>s<=targets.at(-1)[0]+2);
   const shots=notes.map(s=>[s,'screen']);
   if(journey){
     const check=[120,180,240,300,340].map(t=>[t,meters(t)]);
     for(const [t,s]of check){
       const p=Math.round(s);
       shots.push([p,'speed']);
     }
   }
   const timeline=[...targets,...shots].sort((a,b)=>a[0]-b[0]);
   for(const [s,key] of timeline){
     await when(s);
     if(key==='speed'){
       console.log('late check',s,await get('#time'),await get('#noticeText'),input);
       assert((await get('#time')).includes('km/h'));
       if(!targets.some(([d])=>d-s>0&&d-s<3))await snap('late'+s);
     }else if(key==='screen'){
       if(Math.abs(s-targets.find(([x])=>x>s)?.[0])>=1)await snap('m'+s);
       if(s===288)assert((await get('#time')).includes('km/h'),'bell not visible');
       if(s===98||s===288)console.log(tag,s,await get('#time'),await get('#noticeText'),await get('#count'));
     }else{
       await action(key);
       if(await mode()!=='play')throw Error('stopped at '+s)
     }
   }
   if(journey){
      const speed=Number.parseFloat(await get('#time'));
      assert((await current())>1900&&speed>30,'late pace');
      console.log('end of touch control',await current(),speed);
      await snap('fast')
   }
   await when(349);
   assert((await get('#time')).includes('km/h'));
   console.log('passed bell',await current(),input,Math.round(performance.now()-start));
   // Let two natural contacts happen, without fast-forwarding or forcing collisions.
   await awaitMode('record',76000);
   assert.equal(await page.getAttribute('body','data-win'),'yes');
   await snap('cleared');
   const mark=await get('#record');
   assert(Number(mark.replace(/\D/g,''))>(journey?1900:288));
   await press('#result button.launch');await awaitMode('play');
   await when(14);await snap('firsthit');assert((await get('#noticeText')).includes('主任'));
   await awaitMode('record',8000);assert.equal(await page.getAttribute('body','data-win'),'no');
   await snap('loss');assert.equal(await get('#record'),mark);
   await press('#result button.minor');await awaitMode('menu');assert.equal(await get('#personal'),mark);
   await press('#sound');assert.equal(await muted(),'yes');
   await page.reload({waitUntil:'load'});await awaitMode('menu',55000);
   assert.equal(await get('#personal'),mark);assert.equal(await muted(),'yes');
   if(!mobile)await page.keyboard.press('Space');else await press('#title button.launch');
   await awaitMode('play');await when(1);
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
   await awaitMode('pause');
   await press('#pause [data-do=restart]');await awaitMode('play');
   await when(11);
   if(mobile){await page.touchscreen.tap(width/2,height*.6)}else{
     await page.mouse.move(width*.47,height*.66);await page.mouse.down();await page.mouse.move(width*.47,height*.42,{steps:2});await page.mouse.up()
   }
   await when(14);
   assert(!(await page.locator('#notice').isVisible()&&(await get('#noticeText')).includes('主任')));
   console.log('verified',tag,{best:mark,inputs:input,traffic,errors,logs:logs.slice(0,4)});
   assert.equal(errors.length+traffic.length,0)
 }catch(err){
   console.error('FAIL',await page.evaluate(()=>[document.body.dataset.mode,document.getElementById('metres').textContent,document.getElementById('noticeText').textContent,document.body.dataset.error]));await snap('failure');throw err
 }finally{await browser.close()}
}
if(process.argv[1]?.endsWith('test-browser.mjs')&&test==='accept')await acceptance(tag,size,process.env.BROWSER||'chrome',states);
