import fs from 'node:fs';
import {openPage,runLog,feed} from './test-browser.mjs';
import {timeAt} from './race.js';
const [tag='perf',size='1366x768x1',profile='measure',steps='52']=process.argv.slice(2);
const [width,height,dpr=1]=size.split('x').map(Number),mobile=!!process.env.PHONE||width<620,channel=process.env.BROWSER||'chrome';
const {page,browser,errors,traffic}=await openPage({width,height,dpr,mobile,channel});
const log=(...v)=>console.log(...v);
try{
 const summary=await page.evaluate(()=>{
   const {gl,stages,cam,T}=qa,ctx=gl.getContext(),e=ctx.getExtension('WEBGL_debug_renderer_info');
   const total={geometry:0,indices:0,texture:0},geos=new Set(),tex=new Set(),materials=new Set();
   const buffers=new Set();
   for(const [name,st] of stages){
      st.sc.traverse(o=>{
        if(!o.isMesh)return;
        geos.add(o.geometry);materials.add(o.material);
        for(const val of Object.values(o.material)){
          if(!val?.isTexture||tex.has(val.source)||!val.image)continue;
          tex.add(val.source);
          total.texture+=val.image.width*val.image.height*(val.generateMipmaps?1.3333:1)*4
        }
      })
   }
   for(const g of geos){
     if(g.index)total.indices+=g.index.array.byteLength;
     for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()]){
       if(buffers.has(a.array))continue;
       buffers.add(a.array);total.geometry+=a.array?.byteLength||0
     }
   }
   for(let k in total)total[k]=Math.round(total[k]/1048576);
   window.drain=()=>ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,new Uint8Array(4));
   window.statusInfo=()=>({...gl.info.memory,programs:gl.info.programs.length,heap:(performance.memory?.usedJSHeapSize/1048576)|0});
   return {hardware:e&&ctx.getParameter(e.UNMASKED_RENDERER_WEBGL),...statusInfo(),materials:materials.size,uniqueGeos:geos.size,uniqueMaps:tex.size,MB:total,mobile:qa.small,buffer:[ctx.drawingBufferWidth,ctx.drawingBufferHeight]}
 });
 log('hardware',summary);
 if(profile==='light')await page.evaluate(()=>qa.button('quality'));
 if(profile==='cpu'){
   const summary=await page.evaluate(async()=>{
    const {gl,stages,cam,T}=qa;
    const slow=[],bench=(group,key)=>{
      const f=group?.[key];if(!f)return;
      const row=[key,0,0];slow.push(row);
      group[key]=function(...params){const t=performance.now();const v=f.apply(this,params);row[1]+=performance.now()-t;row[2]++;return v}
    };
    for(const [id,st] of stages){
      bench(st.avatar,'pose');bench(st.carp,'pose');bench(st,'updateSite');bench(st.field,'draw')
    }
    bench(qa.lens,'render');
    const stageLogs=[];
    for(let s of [0,29.43,53,98.22,123,206]){
      const draw=i=>qa.draw('game',s+i/38);
      for(let i=0;i<5;i++)draw(i);drain();
      for(const r of slow){r[1]=0;r[2]=0}
      const begin=performance.now(),n=59;
      for(let i=0;i<n;i++){draw(i);if(i%4===0)await new Promise(resolve=>setTimeout(resolve,0))}
      const end=performance.now();
      const t={};
      slow.forEach(([key,v,c])=>{if(c)t[key]=+(v/c).toFixed(2)});
      stageLogs.push([s,+((end-begin)/n).toFixed(2),t]);
      drain()
    }
    return stageLogs
   });
   console.log('cpu profile',summary)
 }else if(profile==='groups'){
  const out=await page.evaluate(()=>{
    const {gl,cam,T}=qa;
    const saved=gl.renderBufferDirect,records=new Map();let id;
    gl.renderBufferDirect=function(c,scene,geo,mat,obj,group){
      const pass=c===cam?'main':c.isOrthographicCamera?'shadow':'reflection';
      let chain=[],o=obj;
      for(;o&&o.parent&&!o.parent.isScene;o=o.parent)chain.unshift(o.parent.children.indexOf(o)+(o.name?'='+o.name:''));
      const parent=(o.parent?.children.indexOf(o)??-1)+(o.name?'='+o.name:'');
      const stage=qa.setup(id);
      const type=o===stage.avatar.g?'avatar':o===stage.carp.g?'fish':o===stage.field.holder?'field':o===stage.main?'main':o===stage.extension?'extension':parent;
      const count=(group?.count??geo.index?.count??geo.attributes.position?.count??0)*(obj.count??1)/3;
      const key=[pass,type,chain.slice(0,1).join('/'),obj.material.type,obj.material.uuid.slice(0,8),Object.keys(geo.morphAttributes).length>0?'morph':'',geo.attributes.uv1?'baked':''].join('|');
      const a=records.get(key)||{key,count:0,calls:0,geo:[]};a.count+=count;a.calls++;
      if(a.geo.length<4)a.geo.push([chain.join('/'),Math.round(count),o?.position?.toArray().map(z=>z.toFixed(1)).join(',')]);
      records.set(key,a);return saved.apply(this,arguments);
    };
    const output={};
    for(const s of [0,14,28,43,51,93,98.22,119,153,180,249]){
       id=s>=97.16&&s<178.74?'hall':'yard';records.clear();
       const stats=qa.draw('game',s);
       const list=[...records.values()].sort((a,b)=>b.count-a.count);
       const top={};for(const i of list){const a=i.key.split('|')[0];(top[a]??=[0,0]);top[a][0]+=i.calls;top[a][1]+=Math.round(i.count)}
       output[s]={stats,list,top}
    }
    gl.renderBufferDirect=saved;return output
  });
  fs.writeFileSync('qa/'+tag+'.json',JSON.stringify(out));
  for(const s of [0,43,98.22,119,249])log(s,out[s].top);
 }else{
   const target=profile==='loop'?[.12,31.2,62.36,89,97.47,98.36,107,116,152,175,182,213,277,299,436,583,710,949,1538,2741,4785,7308,9235,16943,21579,27056,37203,38222]:[.1,14,30,47,98.25,104.7,114.6,156,191.4,239.7,275.9];
   const input=runLog(timeAt(target.at(-1))+15);
   if(profile==='loop')await page.evaluate(()=>qa.button('mute'));
   await feed(page,input.keys);
   const result=await page.evaluate(async({shots,n})=>{
     const out=[],savedGet=performance.now.bind(performance);
     const start=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     const at=(f,p)=>Number(f[Math.round((f.length-1)*p)].toFixed(1));
     qa.button('start');
     for(const s of shots){
       let begin=savedGet();
       const origin=Math.max(si+1,Math.round(s.t*120));
       seek(origin/120);drain();
       const cold=Math.round(savedGet()-begin),js=[],ft=[];
       let prev=await start();
       for(let j=0;j<n;j++){
         const b=savedGet();
         const at=origin+j*2;
         seek(at/120);js.push(savedGet()-b);
         const now=await start();ft.push(now-prev);prev=now
       }
       drain();
       if(qa.race.hits||Math.abs(qa.race.time-(origin+2*(n-1))/120)>.003)throw Error('sample lost sync at '+s.s);
       const {calls,triangles}=qa.gl.info.render;
       ft.sort((a,b)=>a-b);js.sort((a,b)=>a-b);
       out.push({s:s.s,load:cold,calls,triK:Math.round(triangles/1000),min:at(ft,.01),p50:at(ft,.5),p95:at(ft,.95),max:at(ft,1),fps:Math.round(1000*n/ft.reduce((a,b)=>a+b,0)),cpu:at(js,.5),...statusInfo(),progress:Math.round(qa.race.s*10)/10,hits:qa.race.hits})
     }
     return out
   },{shots:target.map(s=>({s,t:timeAt(s)})),n:+steps});
   fs.writeFileSync('qa/'+tag+'.json',JSON.stringify({summary,result,errors,traffic}));console.table(result)
 }
 log('errors',errors,traffic);
}finally{await browser.close()}
