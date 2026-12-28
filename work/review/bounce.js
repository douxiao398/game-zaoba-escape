import {T,picture} from '../art.js';

// Only fixed opaque objects participate in the diffuse occlusion bake.
// Moving bodies still use depth, contact pads and real-time shadow maps.
export function fixed(group,receives=true){group.userData.daylight=receives?2:1;return group}
function gather(sc,id,handle,collect=false){
 sc.updateMatrixWorld(true);
 const hall=id==='hall',tri=[],tmp=new T.Vector3();
 const pos=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]];
 function visit(obj,mode){
  if(!obj.visible)return;
  mode=obj.userData.daylight??mode;
  if(obj.isMesh&&mode&&!obj.material.transparent&&!obj.isInstancedMesh){
    const geom=obj.geometry,src=geom.attributes.position;
    const n=src.count,idx=geom.index?.array,end=idx?idx.length:n;
    const pt=new Float32Array(n*3);
    for(let j=0;j<n;j++)tmp.fromBufferAttribute(src,j).applyMatrix4(obj.matrixWorld).toArray(pt,j*3);
    if(collect){
      for(let j=0;j<end;j++){let i=3*(idx?idx[j]:j);tri.push(pt[i],pt[i+1],pt[i+2])}
    }
    if(mode===2&&idx&&(obj.material.isMeshLambertMaterial||obj.material.isMeshStandardMaterial)){
     let faces=[];
     for(let k=0;k<end-5;k+=6){
       if(idx[k+1]!==idx[k+3]||idx[k+2]!==idx[k+5])continue;
       const ids=[idx[k],idx[k+1],idx[k+2],idx[k+4]];
       const p=pos(pt,ids[0]),q=pos(pt,ids[1]),r=pos(pt,ids[2]),d=pos(pt,ids[3]);
       const du=q.map((v,i)=>v-p[i]),dv=r.map((v,i)=>v-p[i]);
       let a=-1,b=-1;
       for(let j=0;j<3;j++){if(Math.abs(du[j])>.001)a=a===-1?j:5;if(Math.abs(dv[j])>.001)b=b===-1?j:5}
       if(a<0||b<0||a>2||b>2||a===b||Math.abs(du[a]*dv[b])<.055)continue;
       const ax=3-a-b,sgn=Math.sign(du[a]*dv[b])*(a+1===b||a===2&&b===0?1:-1);
       const dc=hall?[0,p[1]>1.34?1.39:1.038,sgn>0?12.66:1.44]:[0,p[1]>3.05?3.08:2.986,sgn>0?9.21:-4.263];
       if((dc[ax]-p[ax])*sgn<-.087)continue;
       const key=[...p,...d,ax,sgn].map(x=>Math.round(x*1000)).join('_');
       faces.push({key,ids,p,d,a,b,ax,sgn})
     }
     if(faces.length)handle(obj,faces);
    }
  }
  for(const c of obj.children)visit(c,mode)
 }
 visit(sc,0);
 return new Float32Array(tri)
}
export function exportBake(sc,id){
 const quads={};
 const data=gather(sc,id,(obj,faces)=>{
   for(const {key,p,d,a,b,ax,sgn} of faces)quads[key]=[p,d,a,b,ax,sgn]
 },true);
 let str='';const bytes=new Uint8Array(data.buffer);
 for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return {quads,mesh:btoa(str)}
}
export function useBake(sc,id){
 if(!MEDIA[id+'AO'])return;
 const manifest=JSON.parse(atob(MEDIA[id+'Layout'].split(',')[1]));
 const map=picture(id+'AO');map.channel=1;map.colorSpace=T.NoColorSpace;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
 const mats=new Map();
 const W=map.image.width,H=map.image.height;
 let seen=0,total=0;
 gather(sc,id,(o,faces)=>{
    const f=o.geometry,uv=new Float32Array(2*f.attributes.position.count);
    for(let j=0;j<uv.length;j+=2){uv[j]=2.5/W;uv[j+1]=1.-2.5/H}
    let count=0;
    for(const {key,ids} of faces){
      total++;
      if(!manifest[key])continue;
      const [x,y,w,h]=manifest[key];
      for(let k=0;k<4;k++){
       const index=2*ids[k];
       uv[index]=(x+.5+(k%2)*(w-1))/W;uv[index+1]=1-(y+.5+(k>>1)*(h-1))/H;
      }
      count++;seen++;
    }
    if(!count)return;
    o.geometry=f.clone();o.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2));
    const old=o.material;
    if(!mats.has(old)){
     const m=old.clone(),oc=old.onBeforeCompile,code=old.customProgramCacheKey();
     m.aoMap=map;m.aoMapIntensity=1;
     m.onBeforeCompile=(s,g)=>{
       oc.call(m,s,g);
       s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',[
        '#include <aomap_fragment>',
        'vec3 daylight=texture2D(aoMap,vAoMapUv).rgb;',
        'reflectedLight.directDiffuse*=mix(.276,1.01,daylight.g);',
        'reflectedLight.indirectDiffuse*=.641+daylight.b*.56;',
        'reflectedLight.directSpecular*=.25+.76*daylight.g;'
       ].join('\n'))
     };
     m.customProgramCacheKey=()=>code+'-daylight';
     mats.set(old,m)
    }
    o.material=mats.get(old)
 });
 sc.userData.ao=[seen,total];
}
