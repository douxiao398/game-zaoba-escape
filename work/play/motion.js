import {T,PI,TAU,v} from '../art.js'
import {mod,smooth,clamp,lerp} from '../run.js'
const Q=(a,b,c)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c,'YXZ'));
const rot=(point,pivot,target,quaternion)=>point.clone().sub(pivot).applyQuaternion(quaternion).add(target);
const S=(x,a,b)=>smooth((x-a)/(b-a));
const freq=1.69, stride=2.56;
export const speed=freq*stride;
export const cycle=t=>freq*t+.019*Math.sin(3.34*t)+.009*Math.sin(t*6.781+.4)-.003505;
export const distance=t=>stride*cycle(t);
export function curve(keys,t){
  let i=0;
  for(;i<keys.length-2&&keys[i+1][0]<t;i++);
  const a=keys[i],b=keys[i+1],u=clamp((t-a[0])/(b[0]-a[0])),dt=b[0]-a[0];
  return (1-smooth(u))*a[1]+smooth(u)*b[1]+dt*((u-1)*(u-1)*u*a[2]+(u-1)*u*u*b[2])
}
// Sole contact and toe-off are parameterised by the distance travelled, not elapsed frames.
const Z=[[0,.302,-stride],[.212,.302-.212*stride,-stride],[.287,.302-.287*stride,-stride],[.418,-.657,-.06],[.537,-.513,2.32],[.748,.058,3.1],[.875,.365,1.45],[.938,.399,-.57],[1,.302,-stride]];
const H=[[0,0,0],[.257,0,0],[.284,.003,.33],[.371,.109,1.53],[.477,.147,0],[.586,.121,-.401],[.708,.082,0],[.823,.113,.009],[.893,.081,-.817],[1,0,0]];
const Angle=[[0,-.109,.41],[.097,.012,0],[.152,.018,.152],[.228,.175,4.37],[.298,.673,7.55],[.46,1.244,0],[.642,.893,-2.485],[.773,.493,-4.743],[.915,-.148,-.54],[1,-.109,.41]];
export function footpath(u,sharp=1){
  const angle=curve(Angle,u);
  return {z:curve(Z,u),lift:curve(H,u)*sharp,angle};
}
export function bend(a,b,one,two,direction){
  const axis=b.clone().sub(a),L=Math.max(.001,axis.length());axis.divideScalar(L);
  direction.addScaledVector(axis,-axis.dot(direction)).normalize();
  const along=(one*one+L*L-two*two)/(2*L),k=one*one-along**2,flex=Math.sqrt(.00056+.5*(k+Math.sqrt(k*k+.000126)));
  return a.clone().addScaledVector(axis,along).addScaledVector(direction,flex)
}
function transform(bone,from,to,q){
  bone.quaternion.copy(q);
  bone.position.copy(from).applyQuaternion(q).negate().add(to);
}
function align(b,base,end,pose,target,twist=0){
  const dest=target.clone().sub(pose).normalize();
  const rot=new T.Quaternion().setFromUnitVectors(end.clone().sub(base).normalize(),dest);
  if(twist)rot.premultiply(new T.Quaternion().setFromAxisAngle(dest,twist));
  transform(b,base,pose,rot);
}
const rockingCache=new WeakMap();
function footOrientation(u,angle,s){
 const free=S(u,.284,.48)*S(u,1,.813);
 return Q(angle,s*(.094+.073*free*Math.sin(u*TAU-.71)),s*.062*Math.sin(u*TAU-.44)*free)
}
// Integrate the no-slip condition over the sole's actual contact envelope.
// Support rolls heel → forefoot → toe. Continue the curve just past release
// so velocity stays continuous between toe-off and the backswing.
export function rollingSupport(data,s,u,orientation=null){
 let table=rockingCache.get(data);
 const N=192,stop=.325;
 if(!table){
   let before,x=0,z=0;
   table=[[],[]];
   for(let j=0;j<=N;j++){
     const a=j/N*stop;
     const q=orientation?orientation(a):footOrientation(a,curve(Angle,a),s);
     const m=new T.Matrix4().makeRotationFromQuaternion(q).elements;
     let d=3,index=0;
     for(let i=0;i<data.length;i+=3){
       const y=m[1]*data[i]+m[5]*data[i+1]+m[9]*data[i+2];
       if(y<d){d=y;index=i}
     }
     if(before){
       const t=v(data[index],data[index+1],data[index+2]);
       const step=t.clone().applyQuaternion(before).sub(t.applyQuaternion(q));x+=step.x;z+=step.z
     }
     table[0].push(x);table[1].push(z);before=q;
   }
   rockingCache.set(data,table)
 }
 const curveCorrection=u<stop?1:S(u,.55,stop);
 const get=arr=>{
    const v=clamp(u/stop)*N,j=Math.min(N-1,Math.floor(v));return lerp(arr[j],arr[j+1],v-j)*curveCorrection
 };
 return [get(table[0]),get(table[1])]
}
export function animate(parts,time,settings={}){
  const {bones,face,shadows,samples}=parts;
  const {still=false,laugh=false,seed=0,phase=0,loop=0}=settings;
  const wave=(freq,n)=>loop?time*TAU*n/loop:time*freq;
  const run=(!still&&!laugh)?1:0;
  const raw=(loop?4*time/loop+.014*Math.sin(wave(1,1))+.006*Math.sin(wave(1,2)):cycle(time))+phase,p=raw*TAU;
  const s1=Math.sin(p),c1=Math.cos(p),ease=.93+.07*Math.sin(wave(2.01,1));
  const hilarity=1+.064*Math.sin(time*5.27+seed);
  const laughBeat=settings.beat??(laugh?Math.sin(wave(16.74,16)+seed+Math.sin(wave(6.62,6)+seed))*.79+.21*Math.sin(wave(7,7)+seed):0);
  const breath=.0069*Math.sin(wave(3.53,still?3:1)+seed);
  const sink=-.045*Math.cos(2*p-1.467)-.009*Math.sin(4*p-.42);
  const wait=run?0:breath;
  const {slide:skid=0,air=0,lean=0,landing=0,shock:hit=0,dash=0,lead=1}=settings;
  const track=(1-skid)*(1-air*.78);
  const sway=run*(-.032*Math.cos(p-.762)+.005*Math.sin(3*p))*track+(laugh?.025*Math.sin(wave(4,4)+seed):0)+.059*lean+.058*hit;
  const dip=lerp(run*(-.093+(sink+.007*Math.sin(p-.38))*(1-air*.78)-.116*landing-.044*hit-.043*air),-.536,skid)+(laugh?-.095+.024*laughBeat:-.016*(1-run));
  const tilt=lerp(run*(.238+.046*Math.cos(2*p-.15)*track+.023*Math.sin(wave(2.1,1))+.075*air+.153*landing+.118*dash-.269*hit),-1.142,skid)+(laugh?.745+.094*laughBeat:.022*(1-run));
  const base=v(0,.812,0),pelvis=v(sway,.812+dip,run*.018*Math.cos(2*p-.116)*track+.043*skid);
  const pelvisQ=Q(tilt*.24,run*(.158*Math.cos(p+.559))*track+.072*skid,run*(-.079*Math.cos(p-.778))*track-.087*lean);
  transform(bones[0],base,pelvis,pelvisQ);
  const spineBase=v(0,1.005,.029);
  const spine=rot(spineBase,base,pelvis,Q(tilt*.46,.037*c1*run*track,.052*run*s1*track-.183*lean-.098*hit));
  spine.y+=.0026*run*Math.sin(2*p);
  const spineQ=Q(tilt*.62,run*.037*c1*track,run*.077*Math.sin(p+.05)*track-.248*lean-.22*hit);
  transform(bones[1],spineBase,spine,spineQ);
  const chestBase=v(0,1.363,.026),chest=rot(chestBase,spineBase,spine,Q(.84*tilt,.08*c1*run*track,.058*run*Math.cos(p-.201)*track-.311*lean-.198*hit));
  chest.y+=wait;
  const chestQ=Q(tilt,-.221*run*Math.cos(p+.017)*ease*track+laughBeat*.044-.187*air*lead-.14*skid,run*.112*Math.cos(p-.583)*track+.051*laughBeat-.346*lean-.26*hit);
  transform(bones[2],chestBase,chest,chestQ);
  const neckBase=v(0,1.52,.042),neck=rot(neckBase,chestBase,chest,chestQ);
  neck.y+=.008*run*Math.sin(2*p-2.82);
  const stillGaze=.016*Math.sin(wave(2.055,2))+.009*Math.sin(wave(4.173,4));
  const faceQ=Q(laugh?.451+.127*laughBeat:.036+run*(.026*Math.sin(2*p-1.43)+.02*Math.sin(wave(1.392,1)))*track-.114*air-.397*skid-.16*hit+(still?.012*Math.sin(wave(2.154,2)):0),
        run*(-.036*Math.cos(p+.17))*track+lean*.085+(laugh?.098*laughBeat:stillGaze),
        run*.048*Math.cos(p-1.1)*track+.037*laughBeat-.137*lean-.201*hit);
  transform(bones[3],neckBase,neck,faceQ);
  face.position.copy(bones[3].position);face.quaternion.copy(faceQ);
  const navel=v(0,.989,.399),jelly=rot(navel,spineBase,spine,spineQ);
  jelly.y+=run*(-.042*Math.cos(2*p-2.88)-.72*sink)*track-.041*landing-.007+breath*.78+.019*laughBeat;
  jelly.x+=run*(-.051*Math.cos(p-1.73)-sway*.62)*track-.094*lean;
  jelly.z+=run*(.021*Math.cos(p*2-1.68)+.003*Math.cos(p*4))*track+.009*laughBeat+breath;
  transform(bones[4],navel,jelly,Q(tilt*.36,run*-.051*Math.cos(p-.54),run*.053*Math.cos(p-.92)));
  for(let side=0;side<2;side++){
    const s=side?1:-1;
    const n=side?11:5;
    const gait=mod(raw+.5*side,1);
    const u=gait+((settings.stretch??1)-1)*(gait-smooth((gait-.202)/.681));
    const {z,lift,angle:angle0}=footpath(u,1-.036*s);
    const angle=angle0+(settings.tuck??0)*S(u,.574,.764)*S(u,.976,.824);
    const hipBase=v(.192*s,.813,0),kneeBase=v(.197*s,.457,.017),ankleBase=v(.19*s,.107,0);
    const hip=rot(hipBase,base,pelvis,pelvisQ);
    const footQ=run?footOrientation(u,angle,s):Q(0,s*.167,0);
    const leadFoot=lead===s;
    if(air)footQ.slerp(Q(leadFoot?-.326:1.151,s*.261,-.13*s),air);
    if(skid)footQ.slerp(Q(s>0?-1.17:-.667,s*.181,0),skid);
    const flatZ=run?z:(laugh?.106*s:.042*s);
    // The floor constraint is measured from the actual three-toed mesh, including the heel.
    const mat=new T.Matrix4().makeRotationFromQuaternion(footQ).elements;
    let clearance=0;
    const data=samples[side];
    for(let i=0;i<data.length;i+=3)clearance=Math.max(clearance,-mat[1]*data[i]-mat[5]*data[i+1]-mat[9]*data[i+2]);
    const [rollX,rollZ]=run?rollingSupport(data,s,u):[0,0];
    const freeLeg=S(u,.265,.487)*S(u,1,.663);
    const ankle=v(s*(run?.147+.052*freeLeg:(laugh?.243:.202))+rollX,clearance+run*lift-.00045,flatZ+rollZ);
    if(air)ankle.lerp(v(.245*s,clearance+(leadFoot?.238:.327),leadFoot?.521:-.579),air);
    if(skid)ankle.lerp(v(.24*s,clearance+.007,s>0?.715:.529),skid);
    if(lean)ankle.x+=.155*lean*(.19+freeLeg);
    const knee=bend(hip,ankle,.354,.35,v(s*(run?.214+.108*skid:.345),.367*air+.794*skid,1));
    if(run){
      // Let the thick thigh press into the pelvis during toe-off. Blending to the
      // weight-bearing axis avoids a sharp fold behind the knee in the rear view.
      const extent=.583*Math.exp(-((Math.sin(PI*(u-.288))/.337)**2));
      knee.lerp(hip.clone().lerp(ankle,.512).add(v(s*.026,0,0)),extent*track)
    }
    align(bones[n+3],hipBase,kneeBase,hip,knee);
    align(bones[n+4],kneeBase,ankleBase,knee,ankle);
    transform(bones[n+5],ankleBase,ankle,footQ);
    const armBase=v(.283*s,1.375,0),elbowBase=v(.589*s,1.337,0),wristBase=v(.871*s,1.311,0);
    const shoulder=rot(armBase,chestBase,chest,chestQ);
    shoulder.y-=run*.036;
    let elbow,wrist,wristQ;
    bones[n+2].userData.open=laugh?.895:.532;
    bones[n+2].userData.cradle=laugh;
    if(run){
      // Leading shoulder, following forearm and a last little flick at each wrist.
      const beat=u*TAU+.363+side*.079+.051*Math.sin(wave(3.63,1)+side);
      const pump=phi=>-.946*Math.cos(phi)-.055*Math.cos(3*phi+.55);
      const drive=pump(beat),back=.5*(Math.sqrt(drive*drive+.029)-drive),high=drive+back;
      const lift=pump(beat-.214),fore=.5*(Math.sqrt(lift*lift+.026)+lift),behind=fore-lift;
      const low=1.-fore-behind;
      const upper=v(s*(.205+.009*high-.026*back),-.251+(.231+(settings.sweep??.052))*back-.073*high,
          -.119+drive*.197+.015*high-.097*back).setLength(.314);
      elbow=shoulder.clone().add(upper);
      const lower=v(s*(.089*behind+.068*low-.297*fore),
         -.218+(.335+.035*Math.sin(beat))*fore+.036*behind+.018*Math.sin(beat-.6), .222+.051*fore-.156*behind).setLength(.285);
      wrist=elbow.clone().add(lower);
      // Carry the fist around the convex belly on its way down from the chest.
      const pass=fore*(.088+.113*smooth((1.135-wrist.y)/.381)+.0104*smooth((1.214-wrist.y)/.242));
      wrist.z+=pass;
      wrist.x+=s*(.027*fore+.052*low);
      const elbowPole=elbow.clone().sub(shoulder);
      elbowPole.y-=.059;
      elbow.lerp(bend(shoulder,wrist,.318,.294,elbowPole),.68*fore);
      const grip=pump(beat-.38),reach=.5*(Math.sqrt(grip*grip+.019)+grip),fall=reach-grip;
      const dir=lower.clone().normalize().lerp(v(-s*.759,.208+.125*Math.sin(beat),.427),.77*reach)
         .lerp(v(-s*.283,-.854,.163+.058*Math.sin(beat)),.78*fall).normalize();
      const stretch=smooth((.904*back+.521*(1-fore)-.204*fall)/1.148);
      bones[n+2].userData.open=.035+stretch*(settings.relax??.842);
      dir.lerp(v(s*.044,-.998,.078),stretch*(.112+.429*low)).normalize();
      const yaw=-s*Math.atan2(dir.z,dir.x*s);
      wristQ=new T.Quaternion().setFromEuler(new T.Euler(s*(.477-.283*reach),yaw,s*Math.asin(dir.y),'YZX'));
      // Roll the wrist with the forearm as the hand opens. Avoid twisting the skin through the joint.
      const alignHand=new T.Quaternion().setFromUnitVectors(v(s,0,0),dir);
      wristQ.slerp(alignHand,.64*fall).multiply(Q(.545*reach+.21*fall-.533*stretch-.517*fall*(1.-(settings.relax??.842)),0,0));
      if(air||hit||skid||lean){
        const open=clamp(.88*air+.95*hit+.67*skid+.47*Math.abs(lean));
        if(air){
          const dv=leadFoot?v(s*.323,-.229,-.454):v(s*.242,.229,.468);
          wrist.lerp(shoulder.clone().add(dv),air)
        }
        if(hit)wrist.lerp(shoulder.clone().add(v(s*.491,.259,.103)),hit);
        if(lean)wrist.x+=s*Math.abs(lean)*(.122+.082*s*Math.sign(lean));
        if(skid)wrist.lerp(v(s*.557,.141,-.442),skid);
        const pole=v(s*.535,-.815,-.393);
        elbow.lerp(bend(shoulder,wrist,.312,.291,pole),open);
        const aim=wrist.clone().sub(elbow).normalize();
        aim.lerp(v(.2*s,-.05,-1),skid*.82).normalize();
        wristQ.slerp(new T.Quaternion().setFromUnitVectors(v(s,0,0),aim),open);
        if(skid)wristQ.slerp(Q(-.071,s*1.303,-s*.072),skid);
        bones[n+2].userData.open=lerp(bones[n+2].userData.open,.938,Math.max(open,skid))
      }
    }else if(laugh){
      wrist=v(jelly.x+s*.235,jelly.y-.036+s*.023,jelly.z+.0685);
      elbow=bend(shoulder,wrist,.321,.292,v(.57*s,-.78,.106));
      wristQ=Q(-.084,s*3.507,-.132*s);
    }else{
      elbow=shoulder.clone().add(v(s*.189,-.244,-.031));
      wrist=elbow.clone().add(v(s*.047,-.239,.142));
      wristQ=new T.Quaternion().setFromUnitVectors(v(s,0,0),v(s*.047,-.915,.279).normalize()).multiply(Q(1.151,0,0));
    }
    align(bones[n],armBase,elbowBase,shoulder,elbow,s*.045);
    align(bones[n+1],elbowBase,wristBase,elbow,wrist);
    transform(bones[n+2],wristBase,wrist,wristQ);
    if(shadows){
      const pad=shadows[side],m=v(0,-.079,.084).applyQuaternion(footQ).add(ankle);
      pad.position.set(m.x,.009,m.z);pad.material.opacity=.813*Math.exp(-Math.max(0,ankle.y-.105)*11.8);
      pad.rotation.y=s*.068;
    }
    if(parts.trace)parts.trace[side]={ankle,knee,hip,elbow,wrist,shoulder,u,clearance,lift,angle};
  }
  if(parts.eyes){
    const blink=mod(time+.315,loop?(still?3:2.4):3.474);
    const blinkAmt=smooth((.073-Math.abs(blink-(loop?2.053:2.526)))/.059);
    for(const eye of parts.eyes){
      eye.scale.y=1-blinkAmt*.964;
    }
  }
  return {dip,sway,neck,jelly,pelvis}
}

// The six smoothing passes below are the original neighbour averages. This
// optional 323-byte SIMD loop sums X/Y together in double precision and Z in
// scalar double precision, with an identical float32 store per pass.
// The original JS remains in use on devices without SIMD or WebAssembly.
let kernel;
export function surfaceKernel(n,links){
 try{
   if(kernel===undefined)kernel=new WebAssembly.Module(Uint8Array.from(atob('AGFzbQEAAAABCgFgBn9/f398fwACDwEDZW52Bm1lbW9yeQIAAQMCAQAHCQEFYmxlbmQAAAqMAgGJAgUEfwJ8AXsBfAJ/IAMgBUECdGohDiACKAIAIQYDQCACKAIEIQcgBCADKgIAu6IhCiAKIAcgBmtBAna4oyELRAAAAAAAAPA/IAqhIQr9DAAAAAAAAAAAAAAAAAAAAAAhDEQAAAAAAAAAACENA0AgACAGKAIAaiEJIAwgCf1dAgD9X/3wASEMIA0gCSoCCLugIQ0gBkEEaiEGIAYgB0kNAAsgACAPaiEIIAj9XQIA/V8gCv0U/fIBIAwgC/0U/fIB/fABIQwgASAM/V79WwIAACABIAgqAgi7IAqiIA0gC6KgtjgCCCAPQQxqIQ8gAUEMaiEBIANBBGohAyACQQRqIQIgAyAOSQ0ACws='),c=>c.charCodeAt(0)));
   if(kernel===null)return;
   const bytes=(12*n+links+1)*4;
   const memory=new WebAssembly.Memory({initial:Math.ceil(bytes/65536)});
   const {blend}=new WebAssembly.Instance(kernel,{env:{memory}}).exports;
   const pool=memory.buffer;
   const positions=new Float32Array(pool,0,3*n),normals=new Float32Array(pool,12*n,3*n),temp=new Float32Array(pool,24*n,3*n);
   const shape=new Float32Array(pool,36*n,n),light=new Float32Array(pool,40*n,n);
   const rows=new Uint32Array(pool,44*n,n+1),entries=new Uint32Array(pool,48*n+4,links);
   return {positions,normals,temp,bind(edges,term,skin,surface,js){
     // Disconnected vertices or different topology use the general solver.
     if(term[n]!==links)return js;
     for(let i=0;i<n;i++)if(term[i+1]<=term[i])return js;
     for(let k=0;k<=n;k++)rows[k]=term[k]*4+entries.byteOffset;
     for(let k=0;k<links;k++)entries[k]=edges[k]*4;
     shape.set(skin);light.set(surface);
     return (a,b,t,gain=skin)=>{
       if(a.buffer!==pool||b.buffer!==pool)return js(a,b,t,gain);
       blend(a.byteOffset,b.byteOffset,rows.byteOffset,gain===skin?shape.byteOffset:light.byteOffset,t,n)
     }
   }}
 }catch{kernel=null}
}
