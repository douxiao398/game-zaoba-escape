import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rand,clamp,lerp } from './run.js';
export {T};
export const PI=Math.PI, TAU=2*PI;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const geos=new Map(),paints=new Map(),mats=new Map();
export const images={};
export async function loadImages(){
  await Promise.all(Object.keys(MEDIA).filter(k=>MEDIA[k].startsWith('data:image')).map(async k=>{
    const im=new Image();im.src=MEDIA[k];await im.decode();images[k]=im;
  }));
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g;
}
export function cached(map,k,init){if(!map.has(k))map.set(k,init());return map.get(k)}
export function material(col){
  if(col?.isMaterial)return col;
  return cached(mats,col,()=>new T.MeshLambertMaterial({color:col}));
}
export function shiny(col,s=32,p=0x282622){
  const k='p'+col+':'+s+':'+p;
  return cached(mats,k,()=>new T.MeshPhongMaterial({color:col,specular:p,shininess:s}));
}
export function unlit(col){
  return cached(mats,'u'+col,()=>new T.MeshBasicMaterial({color:col}));
}
export function drawTexture(name,w,h,paint,repeat=false,srgb=true){
  return cached(paints,name,()=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');paint(ctx,w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4;
    return tex;
  });
}
export function picture(name,repeat=false){
  return cached(paints,'file:'+name+repeat,()=>{
    const t=new T.Texture(images[name]);t.colorSpace=T.SRGBColorSpace;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=6;t.needsUpdate=true;
    return t;
  });
}
export function mapped(tex,params={},plain=false){
  const key=tex.uuid+plain+JSON.stringify(params);
  return cached(mats,key,()=>new (plain?T.MeshBasicMaterial:T.MeshLambertMaterial)({map:tex,...params}));
}
export function text(ctx,str,x,y,max,size,color='#fff',weight=900,align='center'){
  ctx.font=weight+' '+size+'px Campus,"Microsoft YaHei",sans-serif';
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,x,y,max)
}
export function label(str,bg='#aa2520',fg='#ffefd2',w=512,h=128,weight=900){
  return mapped(drawTexture('label'+str+bg+fg+w+h,w,h,(c)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    text(c,str,w/2,h*.46,w*.92,h*.72,fg,weight);
  }));
}
export function grain(c,w,h,scale,seed=73){
  const r=rand(seed);const im=c.getImageData(0,0,w,h);const p=im.data;
  for(let i=0;i<p.length;i+=4){const d=(r()+r()+r()-1.5)*scale;p[i]+=d;p[i+1]+=d;p[i+2]+=d}
  c.putImageData(im,0,0);
}
export function mesh(parent,geo,m,x=0,y=0,z=0){
  const a=new T.Mesh(geo,material(m));a.position.set(x,y,z);
  a.castShadow=!a.material.transparent&&!a.material.isMeshBasicMaterial;
  a.receiveShadow=!a.material.isMeshBasicMaterial;
  if(parent)parent.add(a);return a;
}
const unitBox=new T.BoxGeometry(),unitPlane=new T.PlaneGeometry();
export function box(p,m,x,y,z,w,h,d,r=0,s=1){
  if(r>0)return mesh(p,cached(geos,'r'+[w,h,d,r,s],()=>new RoundedBoxGeometry(w,h,d,s,r)),m,x,y,z);
  const a=mesh(p,unitBox,m,x,y,z);a.scale.set(w,h,d);return a
}
export function plane(p,m,x,y,z,w,h,ry=0,rx=0){
  const a=mesh(p,unitPlane,m,x,y,z);a.scale.set(w,h,1);a.rotation.order='YXZ';a.rotation.set(rx,ry,0);a.castShadow=false;return a
}
export function ball(p,m,x,y,z,w,h=w,d=w,n=16){
  const a=mesh(p,cached(geos,'b'+n,()=>new T.SphereGeometry(1,n,Math.max(6,n*2/3|0))),m,x,y,z);
  a.scale.set(w,h,d);return a
}
export function cyl(p,m,x,y,z,rt,rb,h,n=12){
  const a=mesh(p,cached(geos,'c'+[rt/rb,n],()=>new T.CylinderGeometry(rt/rb,1,1,n)),m,x,y,z);
  a.scale.set(rb,h,rb);return a
}
const Y=v(0,1,0),tmp=v();
export function rod(p,m,start,end,r,r2=r,n=8){
  const a=v(...start),b=v(...end);const mid=a.clone().lerp(b,.5);
  const o=cyl(p,m,mid.x,mid.y,mid.z,r2,r,a.distanceTo(b),n);
  o.quaternion.setFromUnitVectors(Y,tmp.copy(b).sub(a).normalize());return o
}
export function ring(p,m,x,y,z,r,thick,n=24,k=6){
  return mesh(p,cached(geos,'t'+[r,thick,n,k],()=>new T.TorusGeometry(r,thick,k,n)),m,x,y,z)
}
export function curve(p,m,pts,r,k=6,segs=12){
  const c=new T.CatmullRomCurve3(pts.map(x=>v(...x)));
  return mesh(p,new T.TubeGeometry(c,segs,r,k,false),m);
}
// Parametric surface, continuous at the back seam. u increases left-to-right on the front.
export function surface(nx,ny,fn,wrap=true){
  const positions=[],uvs=[],ind=[],cols=[];
  for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
    const q=fn(j/nx,i/ny);positions.push(q[0],q[1],q[2]);
    uvs.push(q[3]??j/nx,q[4]??i/ny);if(q[5])cols.push(...q[5]);
    if(i<ny&&j<nx){const n=i*(nx+1)+j;ind.push(n,n+1,n+nx+1,n+1,n+nx+2,n+nx+1)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  if(cols.length)g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  g.setIndex(ind);g.computeVertexNormals();
  if(wrap){
    const n=g.attributes.normal;
    for(let i=0;i<=ny;i++){
      const a=i*(nx+1),b=a+nx;
      const vec=v().fromBufferAttribute(n,a).add(tmp.fromBufferAttribute(n,b)).normalize();
      n.setXYZ(a,vec.x,vec.y,vec.z);n.setXYZ(b,vec.x,vec.y,vec.z);
    }
  }
  return g;
}
// [height, half width, half depth, depth offset, horizontal offset]
export function loft(p,m,rows,sides=24,detail=2,exponent=1){
  const sections=new T.CatmullRomCurve3(rows.map(([y,x,z])=>v(x,y,z)) ,false,'catmullrom',.42);
  const line=new T.CatmullRomCurve3(rows.map(([y,x,z,cz=0,cx=0])=>v(cx,y,cz)),false,'catmullrom',.44);
  const f=k=>Math.sign(k)*Math.pow(Math.abs(k),exponent);
  const g=surface(sides,(rows.length-1)*detail,(u,t)=>{
    const r=sections.getPoint(t),q=line.getPoint(t),a=(u-.5)*TAU;
    return [q.x+Math.max(.0002,r.x)*f(Math.sin(a)),r.y,q.z+Math.max(.0002,r.z)*f(Math.cos(a)),u,(r.y-rows[0][0])/(rows.at(-1)[0]-rows[0][0])];
  });
  return mesh(p,g,m);
}
const white=new T.MeshLambertMaterial({vertexColors:true});
const bright=new T.MeshBasicMaterial({vertexColors:true});
// Merge static details per compatible material. Leave transforms on the outer group intact.
export function bake(root,shadow=true){
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),batch=new Map();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    let target=m;
    if(!m.map&&!m.transparent&&!m.vertexColors&&m.side===T.FrontSide&&!m.alphaMap){
      if(m.isMeshLambertMaterial&&!m.emissive.getHex())target=white;
      if(m.isMeshBasicMaterial)target=bright;
    }
    const key=target.id;
    if(!batch.has(key))batch.set(key,{m:target,geos:[]});
    let g=o.geometry.index?o.geometry.clone():o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
    if(!g.index){
      const n=g.attributes.position.count;g.setIndex(Array.from({length:n},(_,i)=>i));
    }
    if(target!==m){
      const count=g.attributes.position.count,arr=new Float32Array(count*3);
      for(let i=0;i<count;i++)m.color.toArray(arr,i*3);
      g.setAttribute('color',new T.BufferAttribute(arr,3));
    }
    batch.get(key).geos.push(g)
  });
  root.clear();
  for(const {m,geos} of batch.values()){
    const g=geos.length===1?geos[0]:mergeGeometries(geos);
    const a=mesh(root,g,m);a.castShadow&&=shadow;
    if(geos.length>1)for(const part of geos)part.dispose();
  }
  return root;
}
export function contact(p,x,z,w,d,opacity=.45,y=.012){
  const tex=drawTexture('contact',128,128,c=>{
    const fill=c.createRadialGradient(64,64,0,64,64,64);
    fill.addColorStop(0,'rgba(22,13,11,.94)');fill.addColorStop(.35,'rgba(23,15,16,.66)');fill.addColorStop(.72,'rgba(22,14,12,.2)');fill.addColorStop(1,'rgba(17,8,4,0)');
    c.fillStyle=fill;c.fillRect(0,0,128,128)
  });
  const mat=mapped(tex,{transparent:true,opacity,depthWrite:false},true);
  const a=plane(p,mat,x,y,z,w,d,0,-Math.PI/2);a.renderOrder=1;return a
}
export function instance(p,src,count){
  return src.children.map(a=>{
    const m=new T.InstancedMesh(a.geometry,a.material,count);m.receiveShadow=a.receiveShadow;m.castShadow=a.castShadow;
    m.frustumCulled=false;m.count=0;p.add(m);return m
  })
}
export function pushInst(list,mat){for(const m of list)m.setMatrixAt(m.count++,mat)}
export function flush(list){for(const m of list)m.instanceMatrix.needsUpdate=true}
export function resetInst(list){for(const m of list)m.count=0}
export function noiseTexture(key,res=256){
  return drawTexture('n'+key,res,res,(c,w,h)=>{
    c.fillStyle='#888';c.fillRect(0,0,w,h);grain(c,w,h,116,46)
  },true,false);
}
