// Deterministic take of the running game. Only the clock is driven offline.
// All controls, hit tests, UI, audio cues, lighting and models come from game.js.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {spawn,spawnSync} from 'node:child_process';
import {openPage,runLog,feed} from './test-browser.mjs';
const [tag='preview',pass='work',start='0',secs='141.5']=process.argv.slice(2);
const mobile=!!process.env.PHONE,final=pass==='master',study=pass==='scan';
const [width,height]=process.env.SIZE?process.env.SIZE.split('x').map(Number):mobile?[396,856]:final?[1920,1080]:study?[576,324]:[960,540];
const fps=+(process.env.FPS||(final?60:study?20:30));
const dpr=+(process.env.DPR||1),opening=2.8,first=+start,frames=Math.round(+secs*fps),duration=frames/fps;
const path='qa/'+tag;
if(pass==='analyze'){await inspect(path);process.exit()}
const {page,browser,errors,logs,traffic}=await openPage({width,height,mobile,dpr,take:true});
const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec',final?'png':'mjpeg','-i','pipe:0','-an',
  '-vf','scale='+width+':'+height+':flags=lanczos+accurate_rnd+full_chroma_int:in_range=pc:out_range=tv:'+(final?'':'in_color_matrix=bt601:')+'out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
  '-c:v','libx264','-profile:v','high','-level:v','4.2','-refs','4','-threads','8','-preset',final?'slow':'veryfast',
  '-crf',final?'16.4':'16','-maxrate',final?'22M':'8M','-bufsize',final?'37M':'14M','-g',String(fps*2),'-movflags','+faststart',path+'-silent.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
const done=once(encoder,'close');
encoder.stdin.on('error',e=>errors.push(e.message));
let finished=false;
try{
  const cdp=await page.context().newCDPSession(page),from=Date.now();
  // Miss a single blue cart in the first straight to show the first strike.
  // Later, stop steering during lunch rush and let the rules decide the result.
  const take=runLog(171,759,[[31,39],[688,990]]);
  assert(take.r.finished&&take.r.present);
  console.log('last moment',take.r.time.toFixed(3),take.r.s.toFixed(2),'s / m');
  await feed(page,take.keys);
  await page.evaluate(({opening})=>{
    let t=0,started=false;
    window.toFrame=now=>{
       if(!started){
         qa.advance(Math.min(opening,now)-t);
         if(now>=opening-1e-7){qa.button('start');started=true}
       }
       if(started)seek(Math.max(0,now-opening),false);
       qa.paint();t=now;
       if(qa.gl.getContext().isContextLost())throw Error('context');
       const r=qa.race;
       return [qa.getMode(),+r.time.toFixed(4),+r.s.toFixed(3),+r.x.toFixed(3),+r.y.toFixed(3),+r.crouch.toFixed(3),r.hits,r.pearls,r.present,r.event]
    }
  },{opening});
  let state=[],info=[];
  const clock=()=>Math.round((Date.now()-from)*.001);
  // Advance the same game before recording a close study of a later section.
  for(let i=0;i<first*10-1;i++)await page.evaluate(t=>{
     if(t===0)toFrame(0);
     else if(t<=3)toFrame(t);
     else seek(t-2.8,false)
  },i/10);
  for(let i=0;i<frames;i++){
    state=await page.evaluate(t=>toFrame(t),first+i/fps);
    if(errors.length)throw Error(errors.join(' '));
    info.push(state);
    const {data}=await cdp.send('Page.captureScreenshot',final?{format:'png',fromSurface:true,optimizeForSpeed:true}:{format:'jpeg',quality:96,fromSurface:true});
    const bytes=Buffer.from(data,'base64');
    assert(bytes.length>1200);
    if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
    if(i%(fps*(final?2:4))===0||i===frames-1){
       const data={i,frames,fps,t:first+i/fps,state,elapsed:clock()};
       fs.writeFileSync(path+'-progress.json',JSON.stringify(data));
       if(i%(fps*20)===0||i===frames-1)console.log(i+'/'+frames,'t',data.t,'at',state[0],state[2],clock()+'s')
    }
  }
  encoder.stdin.end();const [code]=await done;finished=true;assert.equal(code,0);
  if(!first&&duration>137){
    assert.equal(state[0],'record');assert(state[8]&&state[2]>=700);
    assert.equal(state[6],take.r.hits)
  }
  const marks=await page.evaluate(()=>window.__take);
  fs.writeFileSync(path+'-take.json',JSON.stringify({width,height,fps,first,opening,info,marks,keys:take.keys}));
  console.log('cues',marks.filter(a=>['start','hurt','bell','fail','win'].includes(a[1])));
  const sound=await page.evaluate(async({first,duration})=>{
      const events=window.__take.filter(a=>a[0]>=first-.0001).map(a=>[Math.max(0,a[0]-first),a[1],a[2]]);
      if(first>2.8)events.unshift([0,events.find(e=>['yard','hall'].includes(e[1]))?.[1]==='yard'?'hall':'yard',0]);
      window.__take=null;return qa.offline(events,duration)
  },{first,duration});
  console.log('audio peak',sound.peak,'MB',fs.statSync(path+'-silent.mp4').size/1048576);
  fs.writeFileSync(path+'.pcm',Buffer.from(sound.pcm,'base64'));
  const mux=spawnSync('ffmpeg',['-loglevel','error','-y','-i',path+'-silent.mp4','-f','s16le','-ar','48000','-ac','1','-i',path+'.pcm','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',path+'.mp4'],{windowsHide:true,stdio:'inherit'});
  assert.equal(mux.status,0);assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
  console.log('done',tag,duration,clock()+'s',logs.slice(0,1))
}finally{
  if(!finished)encoder.kill();
  await browser.close()
}

// Inspect every decoded frame, instead of relying on a few chosen stills.
async function inspect(path){
 const {fps,info,width,height,first}=JSON.parse(fs.readFileSync(path+'-take.json'));
 const w=width>height?288:144,h=Math.round(height/width*w),size=w*h*3;
 const proc=spawn('ffmpeg',['-loglevel','error','-threads','6','-i',path+'.mp4','-vf','scale='+w+':'+h+':flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit'],windowsHide:true});
 let left=Buffer.alloc(0),n=0,prev=null,older=null;
 const data=[];
 function assess(buf){
   const [mode,t,s,x,y,slide,hits,beads,bell,evt]=info[n];
   let md=0,l=0,flash=0,black=0,orange=0,c=0;
   for(let row=Math.floor(h*.135);row<h*.967;row++)for(let col=Math.floor(w*.075);col<w*.925;col++){
      let i=(row*w+col)*3;
      const r=buf[i],g=buf[i+1],b=buf[i+2],z=(r+2*g+b)>>2;
      if(prev){
        const p=(prev[i]+2*prev[i+1]+prev[i+2])>>2;
        md+=Math.abs(z-p);
        if(older&&Math.abs(z-p)>46){
          const a=(older[i]+2*older[i+1]+older[i+2])>>2;
          if(Math.abs(z-a)<12)flash++
        }
      }
      if(z<24)black++;
      if(r>77&&g>.53*r&&g<.889*r&&b<.759*g&&r-b>41&&row>h*.255&&row<h*.901&&col>w*.234&&col<w*.766)orange++;
      l+=z;c++
   }
   const pct=q=>Math.round(q/c*1e4)/100;
   data.push({n,mode,time:+(first+n/fps).toFixed(3),s,x,y,slide,hits,evt,diff:+(md/c).toFixed(2),lum:+(l/c).toFixed(2),flash:pct(flash),black:pct(black),amber:pct(orange)});
   older=prev;prev=buf;n++
 }
 for await(const chunk of proc.stdout){
   left=Buffer.concat([left,chunk]);
   while(left.length>=size){assess(left.subarray(0,size));left=left.subarray(size)}
 }
 assert.equal(n,info.length);
 const base=data.filter(o=>o.mode==='play'&&Math.min(Math.abs(o.s%288-97.16),Math.abs(o.s%288-178.74))>1.32&&o.s>.35);
 function peaks(key,up=true){
    const p=[...base].sort((a,b)=>(up?-1:1)*(a[key]-b[key]));
    const out=[];
    for(const a of p){
      if(out.every(x=>Math.abs(x.time-a.time)>.42))out.push(a);
      if(out.length>=9)break
    }
    console.log(key,'median',p[p.length>>1][key],'top',out.map(x=>x.n+'@'+x.s.toFixed(1)+'m='+x[key]).join('  '))
 }
 console.log('whole take',n,base.length,'live, same adjacent',base.filter(d=>!d.diff).length,'dark unplanned',base.filter(d=>d.black>96).length);
 peaks('diff');peaks('flash');peaks('black');peaks('amber',false);
 fs.writeFileSync(path+'-inspection.json',JSON.stringify(data))
}
