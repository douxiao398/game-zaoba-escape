import {T,group,ball,box,mesh,curve,ring,v,PI,TAU,surface,bake,contact} from '../art.js';
import {smooth,clamp,lerp,rand} from '../run.js';
import {deform} from '../review/deform.js';
import {animate} from './motion.js';
const std=(color,roughness=.57,more={})=>new T.MeshStandardMaterial({color,roughness,...more});
const fade=(x,a,b)=>smooth((x-a)/(b-a));
const bodyCache={};
export function binary(key){
  const text=atob(MEDIA[key].split(',')[1]),bytes=new Uint8Array(text.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i);
  return bytes.buffer;
}
function geometry(name){
  if(bodyCache[name])return bodyCache[name];
  const src=binary(name),[n,idx]=new Uint32Array(src,0,2);
  const pos=Float32Array.from(new Int16Array(src,8,3*n),x=>x/16500);
  const ids=new Uint8Array(src,8+6*n,4*n);
  const weights=new Uint8Array(src,8+10*n,4*n);
  const geometry=new T.BufferGeometry(),attr=(key,data,s,normal=false)=>geometry.setAttribute(key,new T.BufferAttribute(data,s,normal));
  attr('position',pos,3);attr('skinIndex',ids,4);attr('skinWeight',weights,4,true);
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(src,8+14*n,idx),1));
  const samples=[[],[]],colors=[];
  const tan=new T.Color(0xffba3d),gold=new T.Color(0xffc548),cream=new T.Color(0xffd89b),heel=new T.Color(0x634d2e);
  const p=new T.Color(),br=new T.Color(0x936a32);
  for(let i=0;i<pos.length;i+=3){
    const a=pos[i],x=Math.abs(a),y=pos[i+1],z=pos[i+2];
    if(y<.211)samples[a>0?1:0].push(a-(a<0?-1:1)*.19,y-.107,z);
    p.copy(tan).lerp(gold,fade(y,.46,1.742));
    const b=Math.sqrt((x/.306)**2+((y-.989)/.318)**2)+.034*Math.sin(8*x+2*y);
    // The patch is shaded in bind coordinates, including for low-detail onlookers.
    const end=Math.max(fade(y,.173,.005)*.91,fade(z,.03,.163)*fade(y,.19,.101),fade(x,.841,1.045));
    p.lerp(br,fade(end,0,.67)).lerp(heel,fade(end,.26,1));
    p.multiplyScalar(1-.2*fade(z,-.14,.15)*fade(y,.82,.559)*fade(y,.488,.633)*fade(x,.19,.046));
    colors.push(p.r,p.g,p.b)
  }
  attr('color',new Float32Array(colors),3);geometry.computeVertexNormals();
  bodyCache[name]={geometry,samples:samples.map(a=>new Float32Array(a))};return bodyCache[name];
}
function mouth(face){
  const outline=std(0x391c12,.66),upper=std(0x8d4b1d,.67);
  const points=[];
  for(let i=-8;i<=8;i++){
    const x=i/8*.093;
    points.push([x,1.593-.0016*(i/8)**2,.2472-.0219*(i/8)**2]);
  }
  const g=surface(36,7,(u,t)=>{
    const x=u*2-1,dy=t*2-1;
    return [.096*x,1.592+.00431*dy*(1-x*x)**.52,.2474-.0217*x*x-.0001*dy];
  },false);
  const l=mesh(face,g,outline);l.material.side=T.DoubleSide;
  curve(face,upper,points.map(([x,y,z])=>[x,y+.00345,z-.00075]),.0016,6,20);
  const freckles=std(0xb77e2c);
  for(const s of [-1,1])for(const [x,y,z,r] of [[.149,1.607,.186,.0043],[.165,1.615,.166,.0033],[.16,1.592,.177,.0034]]){
    ball(face,freckles,s*x,y,z,r,r*.76,r*.83,10)
  }
}
function pupils(face){
  const rim=std(0x925925),iris=std(0xc5db9d,.464,{emissive:0x3d4426,envMapIntensity:.807}),band=std(0x4d522c,.482),pupil=std(0x080a06,.384,{envMapIntensity:.391});
  const objects=[];
  for(const s of [-1,1]){
    const base=group(face,s*.124,1.691,.195);
    base.rotation.set(-.084,s*.403,0);
    ball(base,rim,.0003*s,-.001,-.012,.054,.055,.034,28);
    ball(base,iris,0,0,.001,.052,.053,.039,41);
    const gaze=group(base,0,0,.001);
    gaze.rotation.y=s*-.256;
    ball(gaze,band,-.0003*s,0,.0305,.0306,.0319,.0151,32);
    ball(gaze,pupil,0,.0006,.033,.0273,.0289,.0161,42);
    const glint=ball(gaze,new T.MeshBasicMaterial({color:0xfff9d9}),-.0103,.012,.0462,.0016,.0016,.0011,9);glint.castShadow=false;
    objects.push(base);
  }
  return objects
}
import {recessed,smile} from '../review/smile.js';
const grinCache={};
const lightSide={value:new T.Vector4()},space={value:0};
export function skinLight(id){
 space.value=id==='hall'?1:id==='yard'?2:0;
 if(id==='hall')lightSide.value.set(-.954,.544,-.349,.93);
 else if(id==='yard')lightSide.value.set(.939,.491,-.146,.518);
 else lightSide.value.set(.797,.6,-.532,.54)
}
function skin(pouch={value:new T.Vector4()},mitts={value:[new T.Vector4(),new T.Vector4()]}){
  const m=std(0xffffff,.64,{vertexColors:true});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 rest;varying vec3 clayPoint;varying vec3 attitude;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclayPoint=rest;attitude=position;');
    shader.fragmentShader='varying vec3 clayPoint;varying vec3 attitude;uniform vec4 pouch;uniform vec4 mitts[2];\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat patchDist=length((clayPoint.xy-vec2(.002,1.005))/vec2(.337,.276))+.022*sin(13.*clayPoint.x+2.*clayPoint.y);float softness=.017+.828*fwidth(patchDist);float patchWeight=(1.-smoothstep(1.-softness,1.+softness,patchDist))*smoothstep(.175,.29,clayPoint.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.947,.597,.316),patchWeight); float grain=fract(52.982*fract(dot(floor(clayPoint*2160.),vec3(.06711056,.00583715,.29671))));diffuseColor.rgb*=1.+.041*(grain-.5);');
    shader.uniforms.pouch=pouch;shader.uniforms.mitts=mitts;shader.uniforms.lightSide=lightSide;shader.uniforms.space=space;
    shader.fragmentShader='uniform float space;uniform vec4 lightSide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
     'vec3 nWorld=inverseTransformDirection(normal,viewMatrix);',
     'float nDot=max(0.,dot(normal,normalize(vViewPosition)));',
     'float k=pow(max(0.,dot(nWorld,normalize(lightSide.xyz))),2.57);',
     'float rim=smoothstep(.33,.98,diffuseColor.r)*k*pow(1.-min(1.,nDot),.87);',
     'outgoingLight*=mix(.769,1.026,smoothstep(-.559,.212,nWorld.y));',
     'outgoingLight+=diffuseColor.rgb*vec3(.183,.119,.089)*pow(1.-min(1.,nDot),3.);',
     'outgoingLight+=vec3(1.,.917,.712)*rim*lightSide.w;',
     'float central=1.-smoothstep(3.22,6.175,length(vViewPosition));',
     'if(space==1.){',
     ' float card=max(dot(nWorld,normalize(vec3(.26,.132,.925))),0.);',
     ' float top=clamp(.5+.84*nWorld.y,0.,1.);',
     ' float fill=(.133+.282*top)*(.321+.694*card)+.119*max(0.,-nWorld.x);',
     ' outgoingLight=outgoingLight*mix(.656,.984,central)+diffuseColor.rgb*central*fill*vec3(1.021,1.034,1.106);',
     ' outgoingLight+=vec3(.99,.875,.757)*central*pow(max(0.,dot(nWorld,normalize(vec3(-.65,.745,.126)))),5.)*.149;',
     ' outgoingLight+=vec3(.009,.006,.004)*central*card;',
     ' vec2 underChin=(clayPoint.xy-vec2(.023,1.499))/vec2(.157,.119);',
     ' float softShade=exp(-dot(underChin,underChin))*smoothstep(.138,.217,clayPoint.z)*central;',
     ' outgoingLight*=vec3(1.)-vec3(.245,.282,.278)*softShade;',
     ' outgoingLight+=rim*central*vec3(.241,.218,.181);',
     '}else if(space==2.){',
     ' outgoingLight*=.83+.109*smoothstep(-.657,.643,nWorld.y);',
     ' outgoingLight+=vec3(.054,.044,.037)*smoothstep(.7,1.,diffuseColor.r)*max(0.,nWorld.y+.44);',
     ' outgoingLight*=.777+.223*smoothstep(-.711,-.103,nWorld.y);',
     ' outgoingLight*=1.-.104*smoothstep(7.,11.,length(vViewPosition));',
     '}',
     'float upperLeg=(1.-smoothstep(.61,.856,clayPoint.y))*smoothstep(.212,.487,clayPoint.y);',
     'float b=length((attitude-pouch.xyz)*vec3(1.,.964,.978));',
     'float cover=upperLeg*pouch.w*(1.-smoothstep(.315,.452,b));',
     'outgoingLight*=1.-.608*cover;',
     'float core=(1.-smoothstep(.324,.447,abs(clayPoint.x)))*smoothstep(.101,.236,clayPoint.z);',
     'float glove=(1.-smoothstep(.928,1.037,abs(clayPoint.x)));',
     'if(core>.004){',
     ' for(int k=0;k<2;k++){',
     '  vec3 offset=attitude-mitts[k].xyz;',
     '  vec3 cone=offset-vec3(.028,-.032,-.068);',
     '  float layer=.351*(1.-smoothstep(.057,.268,length(cone*vec3(.993,.848,1.))));',
     '  outgoingLight*=1.-layer*core*mitts[k].w;',
     ' }',
     '}',
     'if(space==1.)outgoingLight*=.784+.216*max(glove,smoothstep(-.08,.651,nWorld.y));',
     'if(clayPoint.z>.171&&clayPoint.y>1.524){',
     ' float d=length(vec2(max(0.,abs(clayPoint.x)-.081)*1.3,clayPoint.y-1.593));',
     ' outgoingLight*=1.-.318*exp(-d*d*5136.);',
     '}',
     '#include <opaque_fragment>'
    ].join('\n'))
  };return m
}
let skinMat;
export function runner(parent,small=false,shad=true,laugh=small){
  const g=group(parent),{geometry:src,samples}=geometry(small?'extra':'lead');
  const geom=laugh?(grinCache[small]??=recessed(src,small)):src;
  skinMat??=skin();
  const pouch={value:new T.Vector4()},mitts={value:[new T.Vector4(),new T.Vector4()]};
  const body=new T.Mesh(geom,small?skinMat:skin(pouch,mitts));
  const bones=Array.from({length:17},()=>new T.Bone());
  const solver=deform(geom,bones,small);body.geometry=solver.g;
  body.castShadow=body.receiveShadow=true;
  g.add(body);
  const face=group(g);
  let eyes;
  if(!laugh){mouth(face);eyes=pupils(face)}
  else smile(face,small);
  let shadows,broad;
  if(shad){
    shadows=[-1,1].map(()=>{
      const pad=contact(g,0,0,.421,.555,.88,.006);
      pad.material=pad.material.clone();return pad;
    });
    broad=contact(g,0,0,1.58,1.09,.46,.0031);broad.material=broad.material.clone()
  }
  const rig={bones,face,eyes,samples,body,g,shadows,broad,trace:[]};
  rig.pose=(time,opt={})=>{const r=animate(rig,time,opt);pouch.value.set(r.jelly.x,r.jelly.y+.022,r.jelly.z-.329,opt.still||opt.laugh?0:1);solver.update(opt.still?null:rig.trace);
    for(let k=0;k<2&&!small;k++){
      const m=v((k*2-1)*.978,1.306,0).applyQuaternion(bones[7+6*k].quaternion).add(bones[7+6*k].position);
      mitts.value[k].set(m.x,m.y,m.z,opt.still?0:1)
    }
    return r};
  rig.pose(0,{still:true});
  return rig
}
const people=new Map();
function spectator(id){
  if(people.has(id))return people.get(id);
  const a=runner(null,true,false);
  // Sample the same articulated rig as the close-up. Three key poses share topology.
  // Blending the posed meshes on the GPU keeps both soles on the bench or pavement.
  a.face.traverse(o=>{
    if(!o.isMesh||o.material.vertexColors||o.material.emissive?.getHex())return;
    o.material=new T.MeshLambertMaterial({color:o.material.color});
  });
  function capture(beat){
    a.pose(.145*id,{laugh:true,seed:id*1.31,beat});
    const s=group();
    mesh(s,a.body.geometry,skinMat);s.add(a.face);bake(s,true);return s
  }
  const out=capture(0),down=capture(-.892),up=capture(.951);
  out.children.forEach((part,j)=>{
    const geo=part.geometry;
    for(const k of ['position','normal']){
      geo.morphAttributes[k]=[down.children[j].geometry.attributes[k],up.children[j].geometry.attributes[k]]
    }
    part.updateMorphTargets();geo.computeBoundingSphere();part.userData.spectator=true
  });
  people.set(id,out);return out;
}
export function gallery(parent){
  const objects=[];
  const add=(x,y,z,yaw,size,id=0)=>{
    const root=spectator(id%4).clone();root.position.set(x,y,z);root.rotation.y=yaw;root.scale.setScalar(size);
    parent.add(root);objects.push({root,x,y,z,yaw,size,phase:id*1.076+z*.58+x*.32});
    return root
  };
  function update(t){
    for(const b of objects){
      const a=(14.52+.956*Math.cos(.785*b.phase))*t+b.phase+.634*Math.sin(5.27*t+b.phase);
      const beat=.672*Math.sin(a)+.235*Math.sin(8.2*t+b.phase)+.09*Math.sin(2.679*t+b.phase);
      const q=.5*(1+beat),r=1.-q;
      for(const part of b.root.children){
        const weights=part.morphTargetInfluences;
        weights[0]=r*r;weights[1]=q*q
      }
    }
  }
  return {add,update,objects}
}
