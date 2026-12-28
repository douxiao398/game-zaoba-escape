import {T,PI,TAU,group,mesh,plane,box,rod,ball,ring,loft,cyl,curve,surface,drawTexture,picture,grain,v,bake,contact} from '../art.js';
import {rand,clamp,lerp,smooth} from '../run.js';
import {pbr,concrete,block,cover,cached} from './materials.js';
function branch(p,points,radii,m,rnd,loops=10,segments=12,start=.06){
 const path=new T.CatmullRomCurve3(points),frame=path.computeFrenetFrames(segments,false),offset=rnd()*10,dist=path.getLength(),base=radii[0],n=radii.length-1;
 const rings=surface(loops,segments,(u,t)=>{
  const j=Math.round(segments*t),i=Math.min(n-1,Math.floor(t*n));
  const rad=lerp(radii[i],radii[i+1],t*n-i),a=u*TAU;
  const d=rad*(1+.084*Math.cos(a*5+.8*t+offset)+.051*Math.sin(a*7+t*11));
  const q=path.getPointAt(t).addScaledVector(frame.normals[j],Math.cos(a)*d).addScaledVector(frame.binormals[j],Math.sin(a)*d);
  return [q.x,q.y,q.z,u*Math.max(.3,TAU*base/1.12),t*dist/1.62+start]
 });
 mesh(p,rings,m)
}
function leafBatch(rnd,broad=false,important=false){
 const lean=matchMedia('(pointer:coarse)').matches&&!important;
 const verts=[],ids=[],cols=[],tints=[0x61642e,0x696d2c,0x4d582b,0x859034,0x929036,0x495022,0x3e4f21,0x777d3e,0x545e2b].map(x=>new T.Color(x));
 const color=new T.Color();
 function leaf(origin,az,ay,length,mul){
  const drift=rnd()*.63-.175,dir=v(Math.cos(az)*Math.cos(ay),Math.sin(ay),Math.sin(az)*Math.cos(ay));
  const lateral=v(-Math.sin(az),drift,Math.cos(az)).normalize().multiplyScalar(length*(.161+.154*rnd()));
  const h=origin.clone().addScaledVector(dir,.51*length);
  const top=origin.clone().addScaledVector(dir,length);top.y-=.22*length;
  const n=verts.length/3;
  const L=h.clone().sub(lateral),R=h.clone().add(lateral);h.y+=length*.091;
  color.copy(tints[Math.floor(rnd()*tints.length)]).multiplyScalar(mul);
  if(lean){
    for(const [point,k] of [[origin,.692],[L,.919],[R,1.036],[top,1.188]]){
      verts.push(point.x,point.y,point.z);cols.push(color.r*k,color.g*k,color.b*k)
    }
    ids.push(n,n+1,n+2,n+1,n+3,n+2);return
  }
  if(broad){
    // Curved blade, tapered at the petiole and tip. A raised midrib breaks the flat windshield silhouette.
    const put=(q,k)=>{verts.push(q.x,q.y,q.z);cols.push(color.r*k,color.g*k,color.b*k)};
    put(origin,.651);
    const curl=(Math.sin(az*6.55+length*36)*.5+.5)*.125+.052;
    for(const [f,r] of [[.216,.71],[.502,1.01],[.754,.725]]){
      const axis=origin.clone().lerp(top,f);
      axis.y+=4*f*(1-f)*curl*length;
      const d=lateral.clone().multiplyScalar(r*(.927+.097*Math.cos(az)));
      const a=axis.clone().sub(d),b=axis.clone().add(d);
      a.y-=r*length*(.036+.066*f);b.y+=r*length*(.016-.049*f);
      put(a,.742+.36*f);put(axis,.891+.298*f);put(b,.863+.2*f)
    }
    put(top,1.146);
    ids.push(n,n+1,n+2,n,n+2,n+3);
    for(let k=0;k<2;k++)for(let j=0;j<2;j++){
      const i=n+k*3+j+1;ids.push(i,i+3,i+1,i+1,i+3,i+4)
    }
    ids.push(n+7,n+10,n+8,n+8,n+10,n+9);
    return
  }
  for(const [point,k] of [[origin,.752],[L,.865],[h,1.11],[R,1.023],[top,1.153]]){
   verts.push(point.x,point.y,point.z);cols.push(color.r*k,color.g*k,color.b*k)
  }
  ids.push(n,n+1,n+2,n+1,n+4,n+2,n+2,n+4,n+3,n,n+2,n+3)
 }
 function twig(a,b){
   const d=b.clone().sub(a),right=v(d.z+.02,.0194,-d.x).normalize().multiplyScalar(.0061);
   if(d.length()<.055)return;
   const n=verts.length/3;
   for(const q of [a.clone().add(right),a.clone().sub(right),b.clone().addScaledVector(right,.48),b.clone().addScaledVector(right,-.48)]){
    verts.push(q.x,q.y,q.z);cols.push(.055,.038,.013)
   }
   ids.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 function bunch(center,r,w,num,grade){
  for(let p=0;p<num;p++){
   const a=TAU*rnd(),h=rnd()*2-1,m=Math.sqrt(1-h*h)*r*Math.pow(rnd(),.35);
   const x=center.clone().add(v(m*Math.cos(a),h*r*.61,m*Math.sin(a)));
   const az0=TAU*rnd();
   const size=w*(rnd()*.44+.68);
   const q=grade*(.94+.385*h);
   twig(center,x);let from=x;
   for(let j=0;j<7;j++){
    const k=j/7;
    const o=x.clone().add(v(Math.cos(az0)*size*k*2.51,size*(.64*Math.sin(3.13*k)+k*.111),Math.sin(az0)*size*k*2.51));
    if(j===3||j===6){twig(from,o);from=o}
    leaf(o,az0+(j%2?-.89:.89)+(rnd()-.5),-.88+.64*k+.45*rnd(),size*(.68+rnd()*.611),q)
   }
  }
 }
 function finish(p){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
   geo.setIndex(ids);geo.computeVertexNormals();
   const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',[
      'vec3 n=inverseTransformDirection(normal,viewMatrix);',
      'float incidence=dot(n,normalize(vec3(.694,.737,.49)));',
      'float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),1.9);',
      'float green=smoothstep(.016,.077,diffuseColor.g);',
      'float trans=max(0.,-incidence);',
      'outgoingLight+=diffuseColor.rgb*vec3(.342,.308,.183)*(1.26-abs(incidence));',
      'outgoingLight+=green*diffuseColor.rgb*vec3(1.31,1.13,.47)*trans*trans;',
      'outgoingLight+=vec3(.342,.305,.153)*green*max(0.,incidence+.72)*rim;',
      'float sheen=pow(abs(dot(n,normalize(vec3(.478,.633,.591)))),21.);',
      'outgoingLight+=vec3(.928,.942,.736)*green*sheen*(.167+1.726*rim);',
      '#include <opaque_fragment>'
    ].join('\n'))
   };
   const tree=mesh(p,geo,mat);tree.material.shadowSide=T.DoubleSide;
   return tree
 }
 return {bunch,finish,leaf};
}
export function tree(parent,x,z,seed,sz=1,lean=1,lod=1){
 const a=group(parent,x,.129,z),trunk=group(a),r=rand(seed);a.scale.setScalar(sz);
 const rv=()=>2*r()-1;
 const bark=cached('whitewashed trunks',()=>{
   const m=cover('bark',1,0xd9cdb8,.921,1.46).clone();
   m.onBeforeCompile=s=>{
     s.vertexShader='varying float barkY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkY=position.y;');
     s.fragmentShader='varying float barkY;\n'+s.fragmentShader.replace('#include <map_fragment>',[
      '#include <map_fragment>',
      'float chalk=1.-smoothstep(.966,1.049,barkY-(diffuseColor.r-.126)*.754-.024*sin(vMapUv.x*32.));',
      'float chip=smoothstep(.018,.034,diffuseColor.r);',
      'vec3 lime=vec3(.571,.573,.526)+1.48*diffuseColor.rgb;',
      'diffuseColor.rgb*=.54+smoothstep(.036,.224,diffuseColor.r);',
      'diffuseColor.rgb=mix(diffuseColor.rgb,lime,chalk*(.321+.632*chip));'
     ].join('\n'))
   };return m
 });
 const middle=v(lean*(-.175+r()*.241),1.18,.19*rv()),fork=v(.19*lean,2.91+.691*r(),rv()*.343),top=v(.181*lean,4.95,.45*rv());
 branch(trunk,[v(0,-.142,0),v(middle.x*.34,.417,middle.z*.34),middle,fork,top],[.406,.309,.252,.224,.067],bark,r,24,33);
 r();
 const foliage=leafBatch(r,(seed===87||seed===481||seed===73)&&!matchMedia('(pointer:coarse)').matches,seed===87||seed===73);
 let bias=r()*TAU;
 for(let i=0;i<7;i++){
   const a=i*.897+bias,base=(i<3?fork:fork.clone().lerp(top,.181+r()*.662));
   const len=1.06+r()*1.19;
   const f=base.clone().add(v(len*Math.sin(a),.876+r()*.781,len*Math.cos(a)));
   const d=f.clone().add(v(.636*Math.sin(a+.42),.891+.887*r(),.722*Math.cos(a+.42)));
   branch(trunk,[base,base.clone().lerp(f,.41).add(v(rv()*.18,.137,rv()*.263)),f,d],[.135,.113,.079,.023],bark,r,8,12);
   for(let j=0;j<6;j++){
     const stem=f.clone().lerp(d,(j+.16)*.176),a2=a+j*2.392;
     const ext=stem.clone().add(v(Math.sin(a2)*(.481+r()),.429+1.011*r(),Math.cos(a2)*(.723+r())));
     branch(trunk,[stem,stem.clone().lerp(ext,.4).add(v(.2*rv(),.139*rv(),.195*rv())),ext],[.044,.027,.004],bark,r,5,5);
     foliage.bunch(ext,.815,.157,Math.round(lod*56),.913+.271*rv()+.08*(ext.y-5.64));
     for(let k=0;k<2;k++){
       const u=stem.clone().lerp(ext,.38+r()*.311);
       const end=u.clone().add(v(rv()*.693,.91*rv()+.268,rv()*.777));
       rod(trunk,0x493325,u.toArray(),end.toArray(),.017,.004,4);
       foliage.bunch(end,.573,.147,Math.round(lod*23),.76+.22*rv()+.086*(end.y-4.4))
     }
   }
 }
 // An older lateral limb reaches over the road. The last two tiers use
 // much smaller blades than the canopy directly over the camera.
 if(seed===87){
    const q=rand(1829),fan=leafBatch(q,!matchMedia('(pointer:coarse)').matches,true);
    const b=v(1.352,5.317,.083),c=v(2.816,5.789,-.463),d=v(4.286,6.054,-.446);
    branch(trunk,[top,b,c,d],[.086,.073,.039,.012],bark,q,11,23);
    for(let j=0;j<12;j++){
       const t=.076+.88*j/12,h=t<.5?b.clone().lerp(c,2*t):c.clone().lerp(d,2*t-1);
       const e=h.clone().add(v(.409+.36*q(),-.02+q()*.64,(j%2?-1:1)*(.37+.527*q())));
       branch(trunk,[h,h.clone().lerp(e,.47).add(v(.061,-.064,.084)),e],[.031,.017,.004],bark,q,5,5);
       for(let k=0;k<3;k++){
          const base=h.clone().lerp(e,.189+.33*k),twig=base.clone().add(v(.14+.538*q(),.116+.299*q(),q()*.678-.328));
          rod(trunk,0x51402d,base.toArray(),twig.toArray(),.012,.0028,5);
          fan.bunch(twig,.379+.173*q(),.106+q()*.034,16+Math.floor(q()*13),.933+.604*q())
       }
    }
    fan.finish(a)
 }
 foliage.finish(a);bake(trunk);
 contact(parent,x,z,1.63,1.55,.863,.163);
 return a
}
export function hedge(parent,x,z,length=3.7,seed=145){
 const boxGroup=group(parent,x,0,z),c=concrete();
 block(boxGroup,c,0,.345,0,1.023,.437,length,1.48);
 block(boxGroup,c,0,.595,0,1.112,.088,length+.094,1.24);
 box(boxGroup,0x3d3423,0,.644,0,1.02,.031,length);
 const r=rand(seed),leaves=leafBatch(r,seed===145&&!matchMedia('(pointer:coarse)').matches,true);
 for(let i=0;i<length*5;i++){
   const ofs=(r()-.5)*(length-.3);
   const u=v(r()*.54-.27,.738+r()*.092,ofs);
   leaves.bunch(u,.453,.111,28,1.12+.66*r());
 }
 leaves.finish(boxGroup);
 contact(parent,x,z,1.981,length+.935,.76,.164);
 return boxGroup
}
