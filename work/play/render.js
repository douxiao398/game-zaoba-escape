import {T,PI,TAU,loadImages,group,v} from '../art.js';
import {clamp,lerp,smooth,mod} from '../run.js';
import {skinLight,runner} from './actor.js';
import {env} from '../review/light.js';
import {createLens} from '../review/camera.js';
import {field} from './props.js';
import {extend} from './track.js';
import {Race,gates,LANE,LAP,ENTER,REVEAL,EXIT,timeAt,speedAt,strides,stretchAt,theme} from './race.js';
import {cycle} from './motion.js';
import {campus,walkway} from './campus.js';
import {hall,aisle} from './hall.js';
import {useBake,exportBake} from '../review/bounce.js';

export async function cinema(canvas,manual=false){
 await Promise.all([loadImages(),document.fonts.load('800 44px Field','禁止奔跑文明就餐')]);
 const small=matchMedia('(pointer:coarse)').matches;
 const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:manual,powerPreference:'high-performance'});
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
 gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1;
 const cam=new T.PerspectiveCamera(24,1,.045,175);
 gl.info.autoReset=false;
 const environment=gl.extensions.has('EXT_color_buffer_float')?env(gl):null;
 const stages=new Map();
 gl.setSize(innerWidth,innerHeight,false);
 const lens=createLens(gl,cam,small);
 let scene=null;
 function setCam(eye,target,fov){
   cam.fov=fov;cam.position.set(...eye);cam.lookAt(...target);cam.updateProjectionMatrix();
 }
 function resize(f=1,w=innerWidth,h=innerHeight){
   gl.setPixelRatio(f);gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();lens.resize()
 }
 function setup(id){
   if(stages.has(id))return stages.get(id);
   const sc=new T.Scene();sc.environment=environment;
   if(!environment)sc.add(new T.HemisphereLight(0xe2efff,0xffd7b4,.79));
   const stage=(id==='hall'?hall:campus)(sc,small,setCam);
   useBake(sc,id);
   if(!(__DEMO__&&location.search.includes('bake')))extend(stage,id);
   if(!environment&&stage.mirror)stage.mirror.visible=false;
   sc.traverse(o=>{
     if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;
     const m=o.material;
     if(m.metalness>.25||m.envMapIntensity!==1){
       if(m.envMap===null){m.envMap=environment;m.envMapIntensity*=m.metalness>.47?1.251:.86;m.needsUpdate=true}
     }
   });
   stage.field=field(stage);stages.set(id,stage);return stage
 }
 // Kick off shader links in the same linear colour space as the game
 // framebuffer so the GPU can compile the hall while the street is assembled.
 const probe=new T.WebGLRenderTarget(4,4,{depthBuffer:false});
 function prepare(stage){
   if(!gl.extensions.has('KHR_parallel_shader_compile'))return Promise.resolve();
   const dest=gl.getRenderTarget();
   try{
     if(lens.active)gl.setRenderTarget(probe);
     return gl.compileAsync(stage.sc,cam)
   }finally{gl.setRenderTarget(dest)}
 }
 function renderStage(stage,id){
   if(stage.mirror)stage.mirror.visible=!!environment&&!lens.economy;
   scene=stage.sc;stage.audience?.(cam);skinLight(id);lens.render(scene,id);
   return [gl.info.render.calls,gl.info.render.triangles]
 }
 function run(r,params={}){
   const {u,k,neck,exitNeck,face,inside,rotate,orbitStop}=gates(r.s);
   const id=inside?'hall':'yard',st=setup(id);
   const {avatar,carp}=st,dir=inside?1:-1;
   if(st.joy)st.joy.g.visible=false;
   avatar.g.visible=true;
   const path=u>=EXIT?u-LAP:u;
   const z=inside?u-REVEAL:-path;
   const fall=params.fall||0,slam=smooth(fall/.421);
   const t=r.time+fall,phase=(u-REVEAL)/4.44,t0=inside?phase+.288:t+.47;
   const revealS=r.s-u+REVEAL;
   const cadence=strides(r.s,r.time);
   const stride=(inside?cycle(.288)+cadence-strides(revealS,timeAt(revealS)):cycle(.47)+cadence)+.061*slam;
   const opts=inside?{relax:.316}:{relax:.758,tuck:.424,sweep:.149};
   opts.phase=stride-cycle(t0);opts.stretch=stretchAt(r.speed);
   const outDoor=smooth((k+5)/4.7)*(1-smooth((k-8.15)/4.17));
   const narrow=inside?exitNeck:Math.max(outDoor,exitNeck);
   const restore=inside?(rotate?smooth((u-orbitStop+2.586)/3.877):smooth((u-ENTER)/3.162)):1;
   const ax=r.x*(1-.944*narrow)*restore;
   const aspect=cam.aspect,tall=clamp((1.05-aspect)*2.54);
   const normal=inside?-ax:ax;
   const x=lerp(normal,-.703+.394*tall,face);
   const high=inside?0:.143*smooth((k+2.26)/1.52)*(1-smooth((k-5.92)/.93));
   const effort=1-narrow*.895;
   const turn=Math.sin(PI*r.turn)*r.turnSide*effort;
   const air=smooth(r.y/.648)*(1-slam),skid=r.crouch*(1-slam);
   const hop=Math.abs(turn)*.115*(1-skid)*(1-air);
   const y=(hop+r.y*(1-.641*narrow))*(1-slam)+Math.sin(PI*slam)*.24;
   avatar.g.position.set(x,high+y,z);avatar.g.rotation.y=(inside?0:PI)-.214*turn*(1-2*face);
   const wind=fall?Math.sin(PI*clamp(fall/.665)):Math.sin(PI*r.hit/.51);
   Object.assign(opts,{slide:skid,air,lean:-turn*(1-.716*skid)*(1-2*face),landing:Math.sin(PI*r.land/.192),shock:wind,dash:smooth(r.burst/.36),lead:r.lead??1});
   avatar.pose(t0,opts);
   for(const pad of avatar.shadows){
     pad.position.y=.009-y;
     pad.material.opacity*=Math.exp(-y*12)
   }
   avatar.broad.position.y=.0031-y;
   avatar.broad.material.opacity=.46/(1+2.13*y);
   avatar.broad.scale.set(1.58+y*.16,1.09+skid*.493+y*.16,1);
   st.updateSite(z,t,inside?phase:r.s,face);
   st.dress(theme(r.seed,Math.floor((r.s+LAP-EXIT)/LAP)),z);
   if(!inside){
     st.kick(stride,z+stride*2.56);
     const baseStep=Math.floor((stride-.136)*2);
     for(let j=0;j<3;j++){
       const step=baseStep-j,dust=st.dustLayer.children[mod(step,3)];
       if(dust.userData.step!==step||params.preview){
          dust.userData={step,x,live:y<.059&&!r.slide&&narrow<.063}
       }
       dust.visible=dust.visible&&dust.userData.live;dust.position.x+=dust.userData.x;
     }
   }
   const threat=clamp((params.threat||0)+.469*slam);
   carp.g.visible=!!(face>0||threat>.001);
   if(carp.g.visible){
     const toward=face>0?-1:(params.side??(ax>0?-1:1));
     const sideX=-dir*clamp(lerp(params.follow??ax,ax,.47)*.72+toward*(lerp(2.573,2.22,tall)-.22*slam),-3.58,3.58);
     const cx=lerp(sideX,1.421+.076*tall,face>0?lerp(1,face,threat):0);
     const chase=lerp(10.461,lerp(1.857,1.614,tall),threat);
     const release=Math.max(0,u-(r.s<LAP?102.172:101.171));
     const lag=.926*(release-.54+.54*Math.exp(-release/.54));
     const home=face>0?lerp(1.918+lag,1.918,threat):chase;
     carp.g.position.set(cx,high,z-dir*(home-.264*slam));
     carp.g.rotation.y=inside?0:PI;
     carp.pose(phase,inside?z+1.918-home:r.s-home);
     carp.body.rotation.y+=lerp(1.116+toward*(.714+.166*tall),0,smooth(face/.911));
   }
   const follow=lerp(params.follow??r.x,r.x,.16+.437*tall)*(1-.944*narrow)*restore,dx=-dir*follow;
   const under=inside?exitNeck:Math.max(smooth((k+4.55)/4.58)*(1-smooth((k-10.956)/4.62)),exitNeck);
   const intro=inside?0:(1-smooth(t*.97));
   const cy=lerp(inside?2.798:lerp(3.667,3.291,intro),inside?1.916:1.916+.441*smooth((k-5.83)/3.134),under)+y*(inside?.139:.295);
   const dist=lerp(lerp(5.452,6.261,intro),4.619,under)-.627*slam;
   const safe=inside?0:under*(1-smooth((k-10.639)/1.195));
   const xa=dx*(.49+.354*tall)*(1-.75*safe)+.036*wind*Math.sin(t*47.57);
   const targetX=dx*(.33+.349*tall+safe*.768)-.179*intro;
   const aim=lerp(lerp(.473,2.278,intro),.835,under)+y*(inside?.459:.316);
   const look=lerp(6.667,14,intro);
   const field=lerp(lerp(52.671+7.62*tall,59.56,intro),57+6.3*tall,under)+smooth((r.speed-5.28)/5.94)*4.58;
   if(face<=0)setCam([xa-.038*intro,cy,z-dir*dist],[targetX,aim,z+dir*look],field);
   else{
     const orbit=(1-face)*PI;
     const rot=Math.sin(orbit),around=Math.cos(orbit);
     const w=clamp((1.54-aspect)/.964);
     const radius=lerp(dist,3.431+.959*w,face)+.162*y*face;
     const bx=lerp(xa,.05*w,face),cz=z+around*radius;
     // Orbit inside the line of diners. Interpolate the aim on the plane of the
     // runner, keeping perspective continuous at both ends and feet in frame.
     const eyeY=lerp(cy,1.085+.285*w+.811*y,face)+.212*rot;
     const frontY=.999+.22*w+.804*y-.157*skid;
     const backY=lerp(cy,aim,dist/(dist+look));
     const tarX=lerp(lerp(xa,targetX,dist/(dist+look)),-.076+.116*w,face);
     const tarY=lerp(lerp(backY,frontY,face),1.107+y*.799-.16*skid,rot**1.4);
     setCam([bx-rot*(3.051+.122*w),eyeY,cz],[tarX,tarY,z],lerp(field,41.91+18.577*w,face)+rot*10.785);
   }
   st.field.holder.visible=true;
   if(fall)cam.rotateZ(-.061*wind+.015*Math.sin(45*fall)*wind);
   st.pos={z,x,dir,face,high,narrow,under,stride,inside,t,phase,ax};
   st.field.draw(r,st.pos,params.preview);
   return renderStage(st,id)
 }
 // Keep the title and result in the actual dining hall. The clock freezes
 // at the instant the tray slips, but light, steam and laughter keep moving.
 function portrait(t,ending='',push=0){
   const st=setup('hall'),{avatar,carp,sc}=st;
   const big=cam.aspect>1.045;
   const w=clamp((1.62-cam.aspect)/.644);
   const small=clamp((.753-cam.aspect)/.331);
   const win=ending==='win',end=!!ending;
   const drift=.084*Math.sin(t*.417);
   if(win&&!st.joy)st.joy=runner(sc,false,true,true);
   if(st.joy)st.joy.g.visible=win;
   avatar.g.visible=!win;
   st.field.holder.visible=false;
   const role=win?st.joy:avatar;
   const tx=big?-.568:-.393-.014*w;
   role.g.position.set(tx,0,0);
   role.g.rotation.y=end?-.163:-.068;
   for(const pad of role.shadows)pad.position.y=.009;
   role.broad.position.y=.0031;role.broad.material.opacity=.46;role.broad.scale.set(1.58,1.09,1);
   if(end)role.pose(t,win?{laugh:true}:{still:true});
   else role.pose(.288+t,{phase:cycle(.288)+.015*Math.sin(t*1.63)-cycle(.288+t),relax:.316});
   carp.g.visible=true;
   carp.g.rotation.y=end?-.132:big?.098:-.015;
   carp.g.position.set(big?1.557-.247*w:1.397+.21*small,0,end?-1.775:big?-1.964:-2.18);
   carp.pose(t,end?.213+.036*Math.sin(t):.031*Math.sin(t*1.79));
   st.updateSite(0,t,end?.813:.019*Math.sin(t*1.26),1);st.dress(0,0);
   const distance=big?3.638+.31*w:4.11+.325*small;
   const fov=big?42.881+7.13*w:53.23+9.01*small;
   const y=big?(win?.896:1.082):1.324;
   const ox=big?(tx-.207):.043;
   setCam([ox+drift,y+.016*Math.sin(t*.676),distance-push*.228],[tx-.026-.195*drift,big?.917:.987,-5.49],fov);
   const shift=big?.105+.068*w:-.047;
   cam.projectionMatrix.elements[8]=-2*shift;
   cam.projectionMatrix.elements[9]=big?0:(end?-.042:-.074);
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   return renderStage(st,'hall')
 }
 function draw(id='yard',t=0,r=0,aux=0){
   if(['menu','fail','win'].includes(id))return portrait(t,id==='menu'?'':id);
   if(id==='game'){
     const mock=new Race();Object.assign(mock,{s:t,time:timeAt(t),speed:speedAt(timeAt(t)),x:r*LANE,lane:r,y:Math.max(0,aux),slide:aux===-1?1:0,crouch:aux===-1?1:0,burst:aux===-3?2:0,turn:aux===-4?.5:1,turnSide:aux===-4?1:0});
     mock.lead=1;mock.jumpAt=mock.time-.46;mock.populate();
     return run(mock,{threat:aux===-2?1:0,preview:true})
   }
   const stage=setup(id);
   stage.field.holder.visible=false;
   stage.draw(t,r);return renderStage(stage,id)
 }
 const api={T,gl,cam,small,lens,resize,prepare,portrait,run,setup,stages,draw,renderStage,setCam,get scene(){return scene}};
 if(__DEMO__)Object.assign(api,{exportBake,setupBake:id=>id==='walkway'?walkway(setup('yard').palette):id==='aisle'?aisle(setup('hall')).sc:setup(id).sc});
 return api
}
