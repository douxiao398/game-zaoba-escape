import {T,group,mesh,box,ball,plane,rod,ring,cyl,curve,PI,TAU,v,bake,contact,drawTexture,grain} from '../art.js';
import {pbr,chrome,blackSteel,cached} from '../review/materials.js';
import {stool,thrownBike} from '../review/details.js';
import {rand,smooth,clamp,lerp,mod,LANE,BURST,gates,moving} from './race.js';

const ivory=pbr(0xe1dcca,.395,.255),pole=pbr(0xb3b3af,.272,.623),red=pbr(0xb12115,.388,.353),rubber=pbr(0x35312a,.587,.178);
const paint={navy:'#14538a',cream:'#fff6d7',orange:'#ffd144',red:'#c32317',smoke:'#241f15'};
function marking(mode){
 return cached('traffic'+mode,()=>{
  const high=mode==='duck',cart=mode==='cart',low=mode==='jump';
  const w=768,h=high?216:cart?548:low?196:877;
  const map=drawTexture('markings'+mode,w,h,(c,w,h)=>{
    const rect=(col,x,y,a,b)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
    const copy=(txt,col,x,y,f,m=w)=>{c.fillStyle=col;c.font='900 '+f+'px Field';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,y,m)};
    function rim(col,g,t){c.lineWidth=t;c.strokeStyle=col;c.strokeRect(g,g,w-2*g,h-2*g)}
    function chevron(x,y,size,up){
     c.lineWidth=size*.24;c.strokeStyle=paint.cream;
     c.beginPath();c.moveTo(x-size*.5,y-size*.18*up);c.lineTo(x,y+size*.21*up);c.lineTo(x+size*.5,y-size*.18*up);c.stroke()
    }
    function tape(y,height,slant=1){
      rect(paint.orange,0,y,w,height);
      c.save();c.beginPath();c.rect(0,y,w,height);c.clip();c.fillStyle=paint.smoke;
      for(let i=-1;i<13;i++){
       const x=i*w/10;c.beginPath();c.moveTo(x,y);c.lineTo(x+40,y);c.lineTo(x+40+height*slant,y+height);c.lineTo(x+height*slant,y+height);c.fill()
      }c.restore()
    }
    rect(high||low?paint.red:paint.navy,0,0,w,h);
    if(high||low){
      rim(paint.cream,11,6);
      for(const x of [128,640])for(const dy of [-38,36])chevron(x,h*.5+dy,125,low?-1:1);
      copy(high?'低 头':'跳 过',paint.cream,w*.5,h*.5-8,139,342)
    }else{
      rim(paint.cream,15,7);
      const cy=cart?169:315,d=cart?153:292;
      c.lineCap='butt';c.strokeStyle=paint.orange;c.lineWidth=cart?56:95;
      for(const i of [-1,1]){
        c.beginPath();c.moveTo(w/2-i*d*.71,cy-d*.71);c.lineTo(w/2+i*d*.71,cy+d*.71);c.stroke()
      }
      copy('请 绕 行',paint.cream,w*.5,cart?365:643,cart?110:152,665);
      tape(h-93,93)
    }
    grain(c,w,h,13,52)
  });
  map.anisotropy=8;
  // Keep painted lettering in front of its backing even at 40 m.
  return pbr(0xffffff,.462,.119,{map,polygonOffset:true,polygonOffsetFactor:-.163,polygonOffsetUnits:-3,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.075})
 })
}
// Painted steel gates have open centres, independent of the lane being tested.
function clearance(p){
 const g=group(p),y=1.568;
 for(const s of [-1,1]){
   const x=s*.924;
   box(g,rubber,x,.045,0,.225,.09,.56,.02);
   cyl(g,red,x,.848,0,.045,.047,1.68,10);
   for(let j=0;j<3;j++)cyl(g,ivory,x,.277+.375*j,0,.0478,.0478,.159,10);
   cyl(g,pole,x,.155,0,.071,.068,.143,10);
   contact(p,x,0,.43,.74,.86,.006)
 }
 box(g,red,0,y,0,1.91,.505,.114,.031);
 plane(g,marking('duck'),0,y,.0592,1.855,.487);
 for(const s of [-1,1])for(const a of [-1,1])ball(g,pole,.867*s,y+.176*a,.062,.019,.019,.009,8);
 bake(g);contact(p,0,0,2.2,.83,.21,.004)
}
function trolleyBase(g,p,feet){
 for(const s of [-1,1]){
  for(const side of [-1,1]){
   const x=s*feet,z=side*.31;
   cyl(g,rubber,x,.108,z,.105,.105,.078,14).rotation.z=PI/2;
   cyl(g,pole,x,.108,z,.047,.047,.089,10).rotation.z=PI/2;
   box(g,pole,x,.178,z,.101,.176,.066,.008);
   contact(p,x,z,.308,.345,.78,.006)
  }
  box(g,pole,s*feet,.261,0,.089,.071,.79,.014);
 }
 contact(p,0,0,feet*3.5,1.33,.65,.008)
}
function detour(p){
 const g=group(p);
 trolleyBase(g,p,.641);
 for(const s of [-1,1]){
   cyl(g,pole,s*.702,1.089,0,.031,.031,1.702,12);
   box(g,pole,0,s*.801+1.169,0,1.456,.052,.071,.012);
   rod(g,pole,[s*.639,.254,-.311],[s*.702,.863,0],.021)
 }
 box(g,pbr(0x344457,.473,.388),0,1.161,0,1.393,1.571,.051,.012);
 plane(g,marking('detour'),0,1.161,.027,1.393,1.571);
 for(const a of [-1,1])for(const s of [-1,1])ball(g,pole,.633*s,1.164+a*.713,.029,.018,.018,.009,9);
 bake(g)
}
const metal=pbr(0xbbb9af,.327,.807,{envMapIntensity:1.068});
function service(p){
 const g=group(p);trolleyBase(g,p,.639);
 box(g,metal,0,.792,0,1.524,1.024,.808,.029,2);
 box(g,pole,0,1.314,0,1.564,.055,.856,.018);
 box(g,pole,0,.316,0,1.54,.046,.851,.016);
 for(const s of [-1,1]){
   cyl(g,pole,s*.704,1.136,.37,.029,.029,1.691,10);
   for(let i=0;i<6;i++)box(g,metal,.376*s,1.373+.038*i,0,.604,.036,.652,.013);
   box(g,metal,s*.748,.807,0,.071,.724,.725,.012);
 }
 box(g,pole,0,1.971,.37,1.458,.061,.061,.014);
 plane(g,marking('cart'),0,.829,.407,1.298,.926);bake(g)
}
function pot(p){
 const g=group(p),rim=pbr(0xddddce,.197,.884);
 cyl(g,metal,0,.31,0,.532,.469,.596,36);
 for(const [y,rad] of [[.04,.463],[.535,.526],[.605,.534]])ring(g,rim,0,y,0,rad,.02,36,6).rotation.x=PI/2;
 for(const s of [-1,1]){
   curve(g,rim,[[.481*s,.474,.135],[.671*s,.454,.129],[.671*s,.454,-.128],[.481*s,.477,-.137]],.023,7,16);
   rod(g,rubber,[.675*s,.454,.113],[.675*s,.454,-.109],.032)
 }
 const soup=pbr(0x9e4315,.169,.23);
 cyl(g,soup,0,.551,0,.514,.514,.019,36);
 const R=rand(112);
 for(let i=0;i<31;i++){
    const a=R()*TAU,r=Math.sqrt(R())*.454;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    const b=box(g,i%3?pbr(0x65883c,.295):pbr(0xffdda1,.35),x,.561,z,.041+R()*.04,.017+R()*.048,.121,.006);
    b.rotation.y=R()*6;b.rotation.z=R()-.5
 }
 box(g,red,0,.309,.54,.83,.227,.058,.018);
 plane(g,marking('jump'),0,.309,.571,.801,.211);
 bake(g);contact(p,0,0,1.63,1.464,.796,.004)
}
function prop(kind){
 const p=group();
 if(kind==='stoolStart')stool(p,0,0,0,-.337,1.904);
 if(kind==='bikeStart')thrownBike(p,0,0);
 if(kind==='bicycle'){
   const g=group(p,0,0,.29);g.scale.setScalar(.653);thrownBike(g,0,0)
 }
 if(kind==='seat'||kind==='dining'){
   const s=stool(p,0,0,0,kind==='seat'?-.197:.343,1.754);
   if(kind==='dining')s.rotation.y=-.558
 }
 if(kind==='pot')pot(p);
 if(kind==='cart')service(p);
 if(kind==='detour')detour(p);
 if(kind==='gate')clearance(p);
 if(kind==='movingCart'||kind==='movingSign'){
   if(kind==='movingCart')service(p);else detour(p);
   const light=group(p,0,2.102,kind==='movingCart'?.37:.018);
   cyl(light,rubber,0,-.082,0,.113,.118,.041,18);
   cyl(light,pbr(0xff9b0d,.226,.393,{emissive:0xff9000,emissiveIntensity:.833}),0,.012,0,.078,.097,.156,18);
   cyl(light,pole,0,.099,0,.071,.081,.022,16);
   bake(light);
 }
 if(kind==='target'){
   const art=drawTexture('inMotion',256,221,(c,w,h)=>{
      c.strokeStyle='#ffcc38';c.lineWidth=16;c.strokeRect(10,10,w-20,h-20);
      for(let i of [-1,1]){
        c.beginPath();c.moveTo(128+i*74,51);c.lineTo(128-i*74,170);c.stroke()
      }
   });
   art.anisotropy=8;
   const sign=new T.MeshBasicMaterial({map:art,transparent:true,depthWrite:false});
   plane(p,sign,0,.012,0,1.782,1.626,0,-PI/2)
 }
 if(kind==='pearl'){
   const pearl=pbr(0x342018,.152,.289,{envMapIntensity:1.27});
   ball(p,pearl,0,0,0,.168,.169,.168,30);
   const halo=ring(p,pbr(0xf2b13b,.199,.638,{emissive:0xe58308,emissiveIntensity:.561}),0,0,0,.208,.014,36,6);
   halo.castShadow=false;
   const dot=ball(p,new T.MeshBasicMaterial({color:0xfff1d4}),-.062,.108,.115,.031,.022,.017,9);
   dot.castShadow=false;dot.rotation.z=.42;
   contact(p,0,0,.437,.448,.636,.004)
 }
 return p
}
const cache=new Map();
function template(kind){
 if(!cache.has(kind))cache.set(kind,prop(kind));
 return cache.get(kind)
}
function variant(o){
 if(o.type==='P')return 'pearl';
 if(o.startX!=null)return o.hall?'movingCart':'movingSign';
 if(o.type==='X')return o.hall&&o.kind!==3?'cart':'detour';
 if(o.type==='H')return 'gate';
 if(o.row.n===0)return o.lane===1?'bikeStart':'stoolStart';
 if(o.hall)return o.kind%2?'dining':'pot';
 return o.kind===1?'bicycle':'seat'
}

// A passed barrier lies between the lens and the runner. Keep its physical
// dimensions and fade just that item out; shadows never ride a thrown prop.
function fadeItem(root,visibility,launched){
 if(!root.faders){
   if(visibility>.999&&!launched)return;
   root.faders=[];
   root.traverse(o=>{
     if(!o.isMesh)return;
     const mat=o.material,ghost=mat.clone();ghost.transparent=true;
     ghost.onBeforeCompile=mat.onBeforeCompile;ghost.customProgramCacheKey=()=>mat.customProgramCacheKey();
     root.faders.push({o,mat,ghost,cast:o.castShadow,ground:mat.transparent})
   })
 }
 const opaque=visibility>.999;
 for(const d of root.faders){
   d.o.visible=!(launched&&d.ground);
   d.o.castShadow=d.cast&&visibility>.36;
   d.o.material=opaque?d.mat:d.ghost;
   if(!opaque)d.ghost.opacity=d.mat.opacity*visibility
 }
}
const sparkle=(color=0xffdb74)=>{
 const map=drawTexture('fleck',80,80,(c,w,h)=>{
   const color=c.createRadialGradient(40,40,0,40,40,40);
   color.addColorStop(0,'rgba(255,254,240,1)');color.addColorStop(.32,'rgba(255,248,200,.57)');color.addColorStop(1,'rgba(255,204,100,0)');
   c.fillStyle=color;c.fillRect(0,0,w,h);
   c.fillStyle='#fff6d7';c.beginPath();
   for(let j=0;j<8;j++){
     const a=j*PI/4,f=j%2?.209:.948;
     c.lineTo(40+38*f*Math.cos(a),40+38*f*Math.sin(a))
   }c.closePath();c.fill()
 });
 return new T.Sprite(new T.SpriteMaterial({map,color,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
};
export function field(stage){
 const holder=group(stage.sc),objects=new Map();
 // One transform buffer per part. The shared prototype is never added to
 // the scene. A thrown or fading object still uses its own material and pose.
 const packs=new Map();
 function poolFor(kind){
   if(packs.has(kind))return packs.get(kind);
   const src=template(kind).clone(),entries=[],max=kind==='pearl'?78:26;
   src.traverse(o=>{
     if(!o.isMesh)return;
     const m=new T.InstancedMesh(o.geometry,o.material,max);
     m.instanceMatrix.setUsage(T.DynamicDrawUsage);
     m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;
     holder.add(m);m.count=0;entries.push({o,m})
   });
   const batch={src,count:0,max,entries,
     push(){
       src.updateMatrixWorld(true);
       for(const {o,m} of entries)if(o.visible)m.setMatrixAt(m.count++,o.matrixWorld);
       this.count++
     }
   };
   packs.set(kind,batch);return batch
 }
 const take=(kind)=>{
   if(!objects.has(kind))objects.set(kind,{list:[],index:0});
   const pool=objects.get(kind),k=pool.index++;
   if(!pool.list[k]){
     const g=kind==='star'?sparkle():kind==='ouch'?sparkle(0xff4c21):template(kind).clone();holder.add(g);
     pool.list[k]=g;
   }
   const g=pool.list[k];g.visible=true;
   return g
 };
 function draw(r,state,preview=false){
  const {z,x,dir,inside,face,high,t,ax}=state;
  for(const pool of objects.values())pool.index=0;
  for(const batch of packs.values()){
     batch.count=0;for(const {m} of batch.entries)m.count=0
  }
  const shaderTime=t;
  const spin=r.burst?smooth(r.burst/.312)*smooth((BURST-r.burst)/.289):0;
  const flash=(x,y,z,d,bad=false)=>{
    const f=take(bad?'ouch':'star');f.position.set(x,y,z);f.scale.set(d,d,1)
  };
  const ay=high+r.y+1.067-r.crouch*.44;
  let count=0;
  for(const o of r.objects){
    const ds=o.s-r.s;
    if(o.hall!==inside||ds>41.91||ds< -4.88)continue;
    const p=o.type==='P';
    const age=t-(o.at??-3);
    if(o.used&&age>(p?.254:.843))continue;
    if(!o.used&&ds<(p?-.259:o.type==='H'?-1.773:-3.592))continue;
    // The camera frustum naturally reveals the next obstacle during the turn.
    const {k,neck,exitNeck}=gates(o.s),gap=p?(1-.944*Math.max(neck,exitNeck)):1;
    const base=inside?0:.143*smooth((k+2.26)/1.52)*(1-smooth((k-5.92)/.93));
    let px=o.row.n===0?(o.lane<0?-2.472:2.554):-dir*moving(o,r.s,r.speed)*gap,py=base;
    let pz=z+dir*ds;
    let opacity=smooth((41.907-ds)/7.219);
    let size=p?opacity:1;
    if(p){
      if(o.gift)size*=1.17;
      py+=o.y+Math.sin(t*4.22+o.s*.73)*.046;
      if(o.used){
        const f=clamp(age/.25);
        px=lerp(px,x,smooth(f));pz=lerp(pz,z,smooth(f));py=lerp(py,ay+.69,smooth(f))+.24*Math.sin(f*PI);
        for(let j=0;j<5;j++){
          const a=(j+.21)*TAU/5+.524*o.s;
          flash(px+Math.cos(a)*(.165+.515*f),py+(.167+.393*f)*Math.sin(a),pz-dir*.32,(.12+.16*mod(o.s,1))*Math.sin(f*PI))
        }
        size*=1-smooth(f*1.256)
      }
    }else if(o.used){
       const side=(o.lane||((o.row.n%2)?1:-1));
       const f=clamp(age/.827);
       py+=4*f*(1-f)*(o.smashed?2.369:1.136);
       px-=dir*side*f*(o.smashed?5.28:3.36);
       pz+=dir*(f*4.029-f*f*.786);
       opacity*=1-smooth((f-.654)/.324);
       for(let j=0;j<9;j++){
        const a=TAU*j/9,reach=Math.min(1,f*2.08);
        flash(x+Math.cos(a)*(.302+reach*.953),ay+Math.sin(a)*(.212+reach*.998)+f*.35,z-dir*.381,.43*Math.sin(PI*reach),!o.smashed)
       }
    }else{
      opacity*=o.type==='H'?smooth((ds+1.69)/1.638):o.type==='X'?smooth((ds+2.72)/2.151):smooth((ds+3.452)/2.052)
    }
    if(size<.003||opacity<.007)continue;
    const kind=variant(o);
    const batch=(p||(!o.used&&opacity>.999&&o.row.n!==0))?poolFor(kind):null;
    const g=batch&&batch.count<batch.max?batch.src:take(kind);
    if(!p)fadeItem(g,opacity,o.used);
    g.position.set(px,py,pz);
    const ry=inside?PI:0;
    if(p){
      g.rotation.set(0,ry,0);
      const h=g.children[1];h.rotation.x=-.145+.155*Math.cos(t*3.55+o.s);
      h.rotation.y=.285*Math.sin(t*2.316+o.s);
      g.children[3].position.y=(.005+base-py)/size;
      g.children[3].visible=!o.used&&size>.35;
      const shine=Math.sin(o.s*1.31+shaderTime*3.617);
      if(shine>.5&&ds<16)flash(px+.176,py+.106,pz-.117*dir,.186*smooth((shine-.51)/.49));
    }else if(o.used)g.rotation.set(-age*5.737,ry+age*4.823,age*6.82);
    else if(o.startX!=null){
      const amount=clamp((2.438-ds/r.speed)/1.548);
      const rise=Math.sin(amount*PI);
      const d=Math.sign(o.startX-o.x);
      g.rotation.set(0,ry-.19*d*rise,d*.025*rise*Math.cos(9*amount));
      flash(px,py+2.097,pz-dir*(inside?.475:.116),(.426+.262*Math.sin(t*12.91))*opacity);
      const target=take('target');
      target.position.set(-dir*o.x,.009+base,pz);
      target.scale.setScalar(size*opacity);
      target.visible=ds>0
    }
    else g.rotation.set(0,ry,0);
    g.scale.setScalar(size);if(g===batch?.src)batch.push();count++
  }
  for(const batch of packs.values())for(const {m} of batch.entries){
    m.visible=m.count>0;
    if(m.count){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere()}
  }
  if(spin){
    for(let j=0;j<20;j++){
      const f=mod(t*1.636+.271*j,1),a=2.39996*j+t*2.651;
      const d=.62+.371*f;
      flash(x+Math.cos(a)*d,ay-.733+f*1.685,z+Math.sin(a)*d-dir*.829*f,spin*.192*Math.sin(f*PI))
    }
  }
  for(const pool of objects.values())for(let j=pool.index;j<pool.list.length;j++)pool.list[j].visible=false;
  return count
 }
 return {draw,holder,objects}
}
