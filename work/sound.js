let ctx,master,enabled=true,noiseBuffer,epoch=0,stamp=0;
const clips={},loading={},playing=new Set();let ambience=null;
function attach(context){
  ctx=context;
  master=ctx.createGain();master.gain.value=.68;master.connect(ctx.destination);
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const a=noiseBuffer.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  for(const key of ['bell','laugh','yard','hall','shoe','heel']){
    const data=atob(MEDIA[key].split(',')[1]);
    const bytes=Uint8Array.from(data,c=>c.charCodeAt(0));
    loading[key]=new Promise(resolve=>{
      ctx.decodeAudioData(bytes.buffer,b=>{clips[key]=b;resolve()},()=>resolve())
    })
  }
}
export function unlock(){
  if(!enabled)return;
  if(__PREVIEW__&&window.__take)return;
  try{
    if(!ctx)attach(new (window.AudioContext||window.webkitAudioContext)());
    ctx.resume().catch(()=>{});
  }catch{}
}
export function toggle(on){
  enabled=on;
  if(on)unlock();
  if(master)master.gain.setTargetAtTime(on?.68:0,ctx.currentTime,.025);
  if(!on)stopClips();
}
export function stopClips(){
  epoch++;ambience=null;
  for(const el of playing){try{el.stop()}catch{}}
  playing.clear();
}
export function suspend(){if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})}
export function fx(name,arg=0){
  if(__PREVIEW__&&window.__take){window.__take.push([window.qa.time,name,arg]);return}
  if(!ctx||!enabled)return;
  const t=ctx.currentTime+stamp;
  function sample(key,amp,delay=0,rate=1){
    if(!clips[key]){
      // If the first gesture happened before decoding finished, still play
      // the first bell at its intended time. Discard it if the run was reset.
      const active=epoch;
      loading[key]?.then(()=>{if(clips[key]&&active===epoch&&enabled)sample(key,amp,delay,rate)});
      return;
    }
    const node=ctx.createBufferSource();node.buffer=clips[key];node.playbackRate.value=rate;
    const g=ctx.createGain();g.gain.value=amp;node.connect(g);g.connect(master);
    playing.add(node);node.onended=()=>playing.delete(node);
    node.start(Math.max(ctx.currentTime,t+delay))
  }
  function room(key,amp){
    if(ambience){
      const {gain,node}=ambience;
      gain.gain.setTargetAtTime(0,t,.131);node.stop(t+.691);
      ambience=null;
    }
    if(!key)return;
    if(!clips[key]){
      const id=epoch;
      loading[key]?.then(()=>{if(clips[key]&&enabled&&id===epoch)room(key,amp)});
      return;
    }
    const when=Math.max(ctx.currentTime,t);
    const node=ctx.createBufferSource(),gain=ctx.createGain();node.buffer=clips[key];
    node.loop=true;node.connect(gain);gain.connect(master);
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(amp,when+.34);
    node.start(when);playing.add(node);node.onended=()=>playing.delete(node);
    ambience={gain,node};
  }
  function env(node,amp,dur,wait,attack=.006){
    const g=ctx.createGain(),time=t+wait;node.connect(g);g.connect(master);
    g.gain.setValueAtTime(.00001,time);g.gain.exponentialRampToValueAtTime(amp,time+attack);
    g.gain.exponentialRampToValueAtTime(.00001,time+dur);
  }
  function beep(a,b,dur,amp,w=0,wave='sine'){
    const osc=ctx.createOscillator();osc.type=wave;
    osc.frequency.setValueAtTime(a,t+w);osc.frequency.exponentialRampToValueAtTime(b,t+w+dur*.7);
    env(osc,amp,dur,w);osc.start(t+w);osc.stop(t+w+dur+.01)
  }
  function noise(freq,dur,amp,delay=0,end=freq*.46,attack=.007){
    const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=noiseBuffer;f.type='bandpass';f.Q.value=.81;
    n.connect(f);f.frequency.setValueAtTime(freq,t+delay);f.frequency.exponentialRampToValueAtTime(end,t+delay+dur*.86);
    env(f,amp,dur,delay,attack);n.start(t+delay,Math.random()*.3);n.stop(t+delay+dur+.02)
  }
  switch(name){
    case 'yard':room('yard',.58);break;
    case 'hall':room('hall',.41);break;
    case 'shoes':sample(arg%2?'heel':'shoe',arg%2?.269:.322,0,.984+Math.random()*.136);break;
    case 'start':beep(345,1090,.31,.18);noise(1850,.316,.116,.01,482,.075);sample('bell',.22,.14,1.14);break;
    case 'jump':beep(132,610,.33,.19);noise(280,.37,.144,0,1850,.063);break;
    case 'turn':noise(1360,.265,.195,0,290,.043);break;
    case 'slide':noise(3500,.48,.165,0,620,.053);beep(115,53,.263,.104);break;
    case 'pearl':{const tone=780+45*(arg%7);beep(tone*.79,tone*1.34,.122,.15);beep(tone*2,tone*1.96,.194,.052,.017);break}
    case 'land':case 'foot':{const f=name==='land'?2.35:1;beep(106+Math.random()*38,52,.081,.064*f);noise(916+Math.random()*322,.137,.146*f,.005,315);break}
    case 'crush':noise(2470,.4,.32);beep(273,50,.27,.289);break;
    case 'hurt':noise(1590,.42,.341);beep(146,42,.52,.247,0,'triangle');beep(412,218,.387,.124,.104);break;
    case 'win':room(null);noise(1400,.47,.215,0,4000,.059);if(arg>1.67)sample('bell',.237,.073,1.26);sample('laugh',.34,.646,1.12);break;
    case 'fail':room(null);beep(223,70,.794,.295,0,'triangle');noise(721,.437,.197);sample('laugh',.573,.379,.92);break;
    case 'burst':noise(340,.57,.38,0,1908,.124);sample('laugh',.53,.033,1.076);break;
    case 'bell':sample('bell',.32);break;
    case 'button':beep(342,554,.087,.13);break;
  }
}
export function capture(){
  if(!ctx)return;
  const dest=ctx.createMediaStreamDestination();master.connect(dest);return dest.stream;
}

export async function offline(take,seconds){
  if(!__PREVIEW__)return;
  enabled=true;stamp=0;
  attach(new OfflineAudioContext(1,Math.ceil(seconds*48000),48000));
  await Promise.all(Object.values(loading));
  for(const [t,name,arg] of take){
    stamp=t;fx(name,arg)
  }
  stamp=0;
  const b=await ctx.startRendering(),s=b.getChannelData(0);
  let peak=0;
  for(let i=0;i<s.length;i++)peak=Math.max(peak,Math.abs(s[i]));
  const arr=new Int16Array(s.length);
  const gain=Math.min(1.85,.903/Math.max(peak,.01))*32767;
  for(let i=0;i<s.length;i++)arr[i]=s[i]*gain;
  let out='';
  const bytes=new Uint8Array(arr.buffer);
  for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return {pcm:btoa(out),peak}
}
