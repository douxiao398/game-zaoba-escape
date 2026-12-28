import {T,box,plane,group,ball,surface,curve,rod,cyl,ring,v,PI,TAU,mesh,drawTexture,grain,contact,bake} from '../art.js';
import {theme,LAP,PORT,FOOD,EXIT,REVEAL,clamp,lerp,smooth,rand,mod,gates} from './race.js';
import {useBake} from '../review/bounce.js';
import {pbr,cloth,clock,chrome,cover,iron,block,concrete} from '../review/materials.js';
import {tree,hedge} from '../review/grove.js';
import {cycleModel,steam} from '../review/details.js';
import {walkway} from './campus.js';
import {aisle,exitHall,vestibule,CENTER,SPAN} from './hall.js';
import {gallery} from './actor.js';
import {prefect} from '../review/carp.js';

// Keep the light on the runner without sliding the shadow texture across walls and paving.
function stableSun(key){
 const src=key.position.clone(),tar=key.target.position.clone(),cam=key.shadow.camera;
 const dir=src.clone().sub(tar).normalize(),x=v().crossVectors(v(0,1,0),dir).normalize(),y=v().crossVectors(dir,x);
 const step=(cam.right-cam.left)/key.shadow.mapSize.x,move=v();
 return z=>{
   move.set(0,0,z);
   for(const axis of [x,y]){
     const d=axis.dot(move);
     move.addScaledVector(axis,step*Math.round(d/step)-d)
   }
   key.position.copy(src).add(move);key.target.position.copy(tar).add(move)
 }
}
function cloneSkin(a){
 const b=a.clone(),parts=[];
 a.traverse(o=>{if(o.morphTargetInfluences)parts.push(o.morphTargetInfluences)});
 let k=0;b.traverse(o=>{if(o.morphTargetInfluences)o.morphTargetInfluences=parts[k++]});
 return b
}
function sign(g,text,x,y,z,width,h,fill='#194f4e',clr='#fff9e2'){
 const map=drawTexture('plate'+text,1024,212,(c,w,h)=>{
    c.fillStyle=fill;c.fillRect(0,0,w,h);c.fillStyle=c.strokeStyle=clr;c.lineWidth=6;c.strokeRect(12,12,w-24,h-24);
    c.textAlign='center';c.font='820 128px Field';c.fillText(text,512,151,950);grain(c,w,h,26,878)
 });
 box(g,0x273b39,x,y,z,width+.018,h+.032,.102,.019,1);
 plane(g,pbr(0xfff8fe,.496,.08,{map,emissive:0x4f4c46,emissiveMap:map}),x,y,z+.054,width,h)
}
function stop(g,side,z,idx){
 const h=group(g,side*5.8,.162,z);h.rotation.y=-side*1.474;
 const steel=chrome(),trim=pbr(0x29534a,.447,.214);
 for(let k of [-1,1]){
   box(h,trim,k*2.78,1.41,0,.104,2.842,.132);
   box(h,steel,k*2.78,.08,0,.235,.164,.362);
   rod(h,trim,[k*2.78,2.074,0],[k*2.78,2.743,1.207],.036,.036)
 }
 box(h,trim,0,2.847,.53,6.29,.119,1.911,.04);
 box(h,0xf0ebdb,0,2.887,.527,6.38,.065,1.999);
 box(h,0x464e46,0,1.418,0,5.48,1.447,.093);
 for(let j=0;j<6;j++){
   const paper=drawTexture('notice'+j,304,510,(c,w,h)=>{
     const r=rand(j*772+47);
     const col=['#346354','#c24c30','#2e5062'][j%3];
     c.fillStyle='#f4ead7';c.fillRect(0,0,w,h);c.fillStyle=col;c.fillRect(0,0,w,29);c.textAlign='center';c.font='900 44px Field';
     c.fillText(['校园快报','社团招新','食堂公告','早操通知','失物招领','运动会'][j],152,105);
     for(let t=0;t<19;t++)for(let i=0;i<16;i++)c.fillRect(27+16*i,139+17*t,8+6*r(),3+4*r());
     c.fillStyle='#a3543a';c.lineWidth=4;c.strokeStyle='#ac4936';c.beginPath();c.arc(219,426,41,0,TAU);c.stroke();grain(c,w,h,22,j+8)
   });
   plane(h,pbr(0xffffff,.58,.01,{map:paper}),-2.274+j*.916,1.429,.056,.797,1.28)
 }
 sign(h,['校 园 公 告 栏','运 动 场','学 生 服 务 中 心'][idx%3],0,2.528,.231,3.318,.488);
 bake(h);contact(g,side*5.744,z,2.011,6.407,.751,.165)
}
function extraYard(stage){
 const {sc,main,palette}=stage;
 const through=[];
 quadBuildings(sc,false);
 const lamp=stableSun(stage.lighting),far=cloneSkin(main);far.position.z=PORT-FOOD;sc.add(far);
 const classB=far.getObjectByName('classrooms');classB.getObjectByName('motto').visible=false;
 cloth(classB,'第一食堂',0,5.056,1.244,10.57,2.039,.212);
 const view=group(classB,0,0,-13.8);
 box(view,0xc6c7bd,0,2.262,0,16.09,4.7,.419);
 for(let j=-3;j<=3;j++)box(view,0x365c5b,2*j,1.782,.263,1.848,2.865,.111);
 sign(view,'早 餐 供 应',0,3.79,.296,4.616,.614,'#962d20');
 plane(view,cover('terrazzo',[3,7]),0,.013,2,16,15,0,-PI/2);
 const road=walkway(palette);useBake(road,'walkway');
 stage.extension=road;
 const trees=group(),groves=[];
 for(const [j,seed,ratio,lod]of [[0,612,1.226,.609],[1,468,1.073,.53],[2,374,1.086,.649],[3,951,.815,.537],[4,546,1.384,.498],[5,663,.971,.493]]){
    const q=group(trees);tree(q,0,0,seed,ratio,j%2?1:-1,lod);groves.push(q)
 }
 const audience=gallery(sc),pieces=[],leaves=[];
 // Each row of trees makes three bays. Keep stalls, spectators, noticeboards
 // and bicycle racks out of the trunks and out of each other's footprint.
 stage.fairBays=[];
 const laneCentres=[-46.602,25.396,61.396,97.396];
 let count=0;
 for(const [i,z] of laneCentres.entries()){
   const stretch=group(sc,0,0,z);
   const section=i?road.clone():road;
   stretch.add(section);
   if(i===2||i===3)section.rotation.y=PI;
   const side=(i===2||i===3)?1:-1;
   pieces.push({g:stretch,z});
   const r=rand(711+i*184);
   for(let s of [-1,1]){
     const trunks=[];
     for(let j=0;j<4;j++){
       const key=(j+i*3+(s>0?1:3))%6;
       const t=groves[key].clone();
       const delta=-14.63+j*8.494+.594*s+1.298*r();
       trunks.push(delta);
       t.position.set(s*(s===side?4.018+1.45*r():5.451+.281*r()),0,delta);
       t.rotation.y=TAU*r();t.scale.x=1.09+.315*r();
       stretch.add(t);leaves.push({g:t,z:z+delta});
       if(s!==side){
         const dep=groves[(key+2)%6].clone();
         dep.position.set(s*(22+j%2*4.127),0,delta);dep.rotation.y=-r()*PI;dep.scale.setScalar(1.6);
         stretch.add(dep);leaves.push({g:dep,z:z+delta,deep:true})
       }
     }
     const bay=trunks.slice(1).map((d,j)=>(d+trunks[j])/2);
     const [spectators,rack,board]=[[1,2,0],[2,0,1],[0,1,2],[1,0,2]][i];
     const court=s!==side,crowdBay=court?(i===0?0:2):spectators;
     if(!court)stop(stretch,s,bay[board],i);
     else{
       stage.fairBays.push({z:z+bay[i===0?2:0],side:s});
       if(i!==1)stage.fairBays.push({z:z+bay[1],side:s});
     }
     for(let j=0;j<3;j++){
       const x=s*(4.16+.209*r()),k=z+bay[crowdBay]+1.599*(j-1);
       audience.add(x,.161,k,-s*(1.053+r()*.337),.921+.375*r(),count++);
       contact(stretch,x,k-z,1.38,1.03,.759,.163)
     }
     if(court)hedge(stretch,s*4.122,15.363,3.902,193+i*27);
     if(s===side)for(let j=0;j<6;j++){
       const a=cycleModel(false,j+i);stretch.add(a);
       a.position.set(s*(4.562+.41*r()),.16,bay[rack]+.798*(j-2.5));
       a.rotation.y=(j%2?0:PI)-s*(.56+r()*.124);a.rotation.z=-.074;
       contact(stretch,a.position.x,a.position.z,2.122,1.310,.51,.167)
     }
   }
 }
 const mist=new T.Fog(0xd2d9dd,28,85);sc.fog=mist;
 const dome=sc.getObjectByName('sky');
 // Geometry behind the solid wings of both buildings cannot contribute
 // to the tunnel view. Let the far street enter through the small aperture.
 const gateGroves=[];
 for(const wrap of [main,far]){
    for(const root of wrap.children){
      if(!root.isGroup)continue;
      if(root.children.some(m=>m.geometry?.attributes?.color?.count>16384)){
         gateGroves.push({g:root,z:wrap.position.z+root.position.z,upstream:wrap===far})
      }
      if(wrap===far&&root.children.some(o=>o.morphTargetInfluences))through.push(root)
    }
 }
 const timeClocks=[main.getObjectByName('clock'),far.getObjectByName('clock')];
 let clockState=0;
 const startTexture=timeClocks[0].children.at(-1).material.map;
 const eight=drawTexture('later',1024,256,(c,w,h)=>{
   c.fillStyle='#211e20';c.fillRect(0,0,w,h);c.drawImage(startTexture.image,0,0,319,h,0,0,319,h);
   c.drawImage(startTexture.image,477,0,66,h,477,0,66,h);
   const drawZero=x=>c.drawImage(startTexture.image,117,0,170,256,x,0,170,256);
   drawZero(297);drawZero(531);drawZero(711);
   c.shadowColor='#ff1d00';c.shadowBlur=10;c.fillStyle='#ff4327';c.fillRect(341,119,90,14)
 });
 return (z,t,s)=>{
   const state=s>=LAP-.015?1:0;
   if(state!==clockState){for(const a of timeClocks)a.children.at(-1).material.map=state?eight:startTexture;clockState=state}
   for(const {g,z:d}of pieces)g.visible=d-z<30&&d-z>-83;
   for(const {g,z:d,deep}of leaves)g.visible=d-z<14&&d-z>-(deep?40:57)&&(d>-25||z<-13.3);
   for(const {g,z:d,upstream} of gateGroves)g.visible=d-z<21&&d-z>-76&&(!upstream||z< -17.632);
   for(const root of through)root.visible=z< -17.78;
   for(const a of audience.objects)a.root.visible=a.z-z<9&&a.z-z>-46&&(a.z>-25||z<-18.4);
   audience.update(t);stage.crowd.update(t);lamp(z);dome.position.z=z;
   main.visible=z>-39&&z<87;far.visible=z<-10.89&&z>-118;
 }
}
function extraHall(stage){
 const {sc}=stage;
 quadBuildings(sc,true);
 const lamp=stableSun(stage.key);
 const ais=aisle(stage);useBake(ais.sc,'aisle');
 const rows=ais.sc.getObjectByName('seats');bake(rows);
 for(const m of rows.children)if(m.material.transparent)m.renderOrder=1;
 stage.extension=ais.sc;
 const entry=group(sc);vestibule(entry);
 const exit=group(sc);exitHall(exit);
 const seats=gallery(sc),pieces=[],blades=[],foliage=[];
 const r=rand(4052);
 for(let k=0;k<4;k++){
   const p=k?ais.sc.clone():ais.sc;
   sc.add(p);p.position.z=CENTER+SPAN*k;
   pieces.push(p);
   p.children.forEach(o=>{if(o.isGroup&&o.position.y>3.9&&o.position.y<4&&o.children.length===1)blades.push(o)});
   if(k===3)p.getObjectByName('seats').visible=false;
 }
 const tiny=group();
 for(let j=0;j<3;j++){
    const a=tree(tiny,0,0,457+j*17,.814+r()*.412,1,.273);
    a.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;if(o.material.vertexColors){o.material=o.material.clone();o.material.emissive.set(0x91a186)}}});
    foliage.push(a)
 }
 let index=0;
 const windows=[];
 for(let s of [-1,1]){
    for(let j=0;j<17;j++){
      const a=foliage[(j+1+s)%3].clone();a.rotation.y=r()*TAU;
      a.position.set(s*(8.544+1.67*r()),-2.341+1.384*r(),4.381+j*4.753);
      sc.add(a);windows.push(a)
    }
    for(let j=0;j<11;j++){
       const x=s*(4.781+.08*r()),z=6.875+j*6.528+r()*.854;
       const steel=chrome();
       const seat=group(sc,x,0,z);
       box(seat,0x294590,0,.751,0,.731,.046,1.021,.018);
       for(let y of [-1,1])cyl(seat,steel,0,.363,y*.346,.031,.031,.721,11);
       bake(seat,false);contact(sc,x,z,.908,1.147,.727,.011);
       seats.add(x,.77,z,-s*(1.759+.29*r()),1.036+r()*.109,index++)
    }
 }
 for(let j=0;j<2;j++){
  const a=cloth(sc,j?'光盘行动':'文明就餐',0,4.001,30.914+j*26.37,7.28,.923,.104);a.rotation.y=PI
 }
 sc.fog=new T.Fog(0xceccc1,23,66);
 return (z,t,phase,face)=>{
   lamp(z+Math.min(1,Math.max(0,z*.1))*6.17);
   entry.visible=z<25;exit.visible=z>12;
   for(const m of pieces)m.visible=m.position.z-z>-23&&m.position.z-z<68;
   for(const q of windows)q.visible=q.position.z-z<35&&q.position.z-z>-15;
   for(const a of seats.objects)a.root.visible=a.z-z>-10&&a.z-z<36;
   stage.crowd.update(t);seats.update(t);stage.fan(t);stage.steam(t);
   stage.action(phase);
   for(let i=0;i<blades.length;i++)blades[i].rotation.y=t*(1.651+.0971*(i%11))+1.277*i;
 }
}
// Keep per-leaf positions and every triangle. Static normals and pigment
// are normalized fixed-point attributes, leaving the articulated meshes alone.
function packLeaves(root){
 root.traverse(o=>{
   const a=o.geometry?.attributes;
   if(!a?.color||!a.normal||a.position.count<5800||a.rest||o.morphTargetInfluences||a.uv||a.color.normalized)return;
   let max=0,lo=1;
   for(const c of a.color.array){max=Math.max(max,c);lo=Math.min(lo,c)}
   if(lo>=0&&max<=1){
    const f=a.color.array,p=new Uint16Array(f.length);for(let k=0;k<p.length;k++)p[k]=Math.round(f[k]*65535);
    o.geometry.setAttribute('color',new T.BufferAttribute(p,3,true))
   }
   if(!a.normal.normalized){
    const f=a.normal.array,p=new Int16Array(f.length);for(let k=0;k<p.length;k++)p[k]=Math.round(f[k]*32767);
    o.geometry.setAttribute('normal',new T.BufferAttribute(p,3,true))
   }
 });
}
export function extend(stage,id){
 if(id==='yard')stage.carp=prefect(stage.sc);
 stage.updateSite=id==='yard'?extraYard(stage):extraHall(stage);
 packLeaves(stage.sc);
 stage.dress=activities(stage,id==='hall');
 stage.audience=packAudience(stage);
 return stage
}

// Painted window reveals on distant buildings sit behind real balconies, rails and trees.
function quadBuildings(sc,indoors){
 const far=group(sc);
 const tex=drawTexture('quadrangle',1836,1056,(c,w,h)=>{
   const R=rand(641);c.fillStyle='#c0b8a3';c.fillRect(0,0,w,h);
   for(let j=0;j<6;j++){
     const y=j*176;
     const strip=c.createLinearGradient(0,y,0,y+180);strip.addColorStop(0,'#6c675d');strip.addColorStop(.18,'#b2aa99');strip.addColorStop(.4,'#dcd3be');strip.addColorStop(.89,'#c7bfaa');strip.addColorStop(1,'#aaa390');
     c.fillStyle=strip;c.fillRect(0,y,w,176);
     for(let k=0;k<12;k++){
       const x=153*k+22;
       c.fillStyle='#373b3a';c.fillRect(x,y+35,109,106);
       for(let a=0;a<3;a++){
         const px=x+3+35*a;
         c.fillStyle=['#829494','#7d8d8c','#616e70','#a5b2b1','#485658'][Math.floor(R()*5)];
         c.fillRect(px,y+39,32,99);
         if(R()<.25){c.fillStyle='#e5ddd0aa';c.fillRect(px,y+61,32,77)}
         c.fillStyle='#404c4e';c.fillRect(px,y+57,32,4)
       }
       c.fillStyle='#36333164';c.beginPath();c.moveTo(x+107,y+35);c.lineTo(x,y+35);c.lineTo(x,y+122);c.closePath();c.fill();
       if(R()>.7){c.fillStyle='#d8d6ce';c.fillRect(x-2,y+127,55,27);c.fillStyle='#494d4e';c.beginPath();c.arc(x+16,y+141,11,0,TAU);c.fill()}
       c.fillStyle='#6d6459';c.fillRect(x-9,y+140,130,9);
       c.fillStyle='#d5cdc2';c.fillRect(x-8,y+139,127,5)
     }
   }
   grain(c,w,h,49,29)
 });
 const m=new T.MeshBasicMaterial({map:tex,color:indoors?0xffffff:0xc7cdd0});
 if(indoors)m.color.multiplyScalar(1.628);
 const cream=indoors?0xdedaca:0xafa896;
 for(const s of [-1,1]){
   for(let k=0;k<(indoors?4:7);k++){
      const z=indoors?-6+k*37:104-37*k,x=indoors?17.528:25.792;
      const b=group(far,s*x,indoors?-3.6:-1.8,z);b.rotation.y=-s*PI/2;
      plane(b,m,0,10.08,0,37.02,20.16);
      for(let i=0;i<7;i++)box(b,cream,0,3.36*i,.147,37.07,.184,.378);
      for(let p=-1;p<=1;p++)box(b,cream,12.32*p,10.089,.096,.493,20.256,.319)
   }
   const lawn=cover('asphalt',[5,26],0x799349,.988,.458);
   plane(far,lawn,s*(indoors?12.35:15.97),indoors?-1.972:-.207,3,indoors?14:22.1,252,0,-PI/2);
   for(let i=0;i<2;i++)box(far,i?0x4f6142:0x848e54,s*(indoors?14.46:21.725),indoors?-.692:.456,12,3.1,i?2.508:2.104,261)
 }
 if(!indoors){
    for(const s of [-1,1]){
      const a=group(far,s*18,0,-23.778);
      plane(a,m,0,6.6,0,20,14);
      for(let j=0;j<6;j++)box(a,cream,0,2.83*j,.099,20.05,.152,.344);
    }
 }else{
   const back=group(far,0,-2.79,100.76);back.rotation.y=PI;
   plane(back,m,0,8,0,43,18);
 }
 bake(far,false);far.traverse(o=>{o.receiveShadow=false});
 return far
}

// Each new visit dresses the same sunlit routes as a different campus event.
// All changes are made while the matching scene is off camera.
const canvasTints=[0xc63d26,0x15736b,0xe6af39,0xf9e8ca,0x376894];
const brass=pbr(0xdba256,.364,.464),cord=pbr(0x573f31,.682,.128);
const awnings=canvasTints.map(x=>pbr(x,.776,.051,{side:T.DoubleSide}));
function bunting(g,z,alt,seed,width=11.48,count=21){
 const r=rand(seed);
 const at=u=>[(u-.5)*width,alt+1.015*(u*2-1)**2,z+.138*Math.sin(2.985*u)];
 curve(g,cord,Array.from({length:8},(_,i)=>at(i/7)),.011,4,18);
 for(let j=0;j<count;j++){
   const a=(j+.5)/count,pos=at(a),tilt=r()*.9-.3,size=width/count*.863;
   const m=surface(3,4,(u,v)=>[
    pos[0]+size*(u-.5)*(1-v)+.124*v*v,pos[1]-.724*v+.132*(a-.5)*(u-.5),
    pos[2]+v*tilt*.343+.052*Math.sin(u*4.36+v*4+j)
   ],false);
   mesh(g,m,awnings[(j+seed)%5])
 }
}
function lucky(p,x,y,z,s){
 const g=group(p,x,y,z);g.scale.setScalar(s);
 const red=pbr(0xc52410,.764,.087),gold=pbr(0xe4a629,.589,.137);
 const body=surface(48,12,(u,t)=>{
    const a=TAU*u,phi=(t-.5)*2.46;
    const d=(.382+.017*Math.cos(12*a))*Math.pow(Math.cos(phi),.737);
    return [Math.sin(a)*d,.36*Math.sin(phi),Math.cos(a)*d]
 });
 mesh(g,body,red);
 for(const i of [-1,1]){
    cyl(g,gold,0,.35*i,0,.162,.162,.054,18);
    cyl(g,brass,0,.312*i,0,.213,.213,.019,18)
 }
 cyl(g,cord,0,.506,0,.012,.012,.266,5);
 cyl(g,gold,0,-.443,0,.029,.029,.143,8);
 cyl(g,red,.012,-.639,0,.063,.104,.324,11).rotation.z=.077;
 cyl(g,brass,0,-.534,0,.072,.074,.053,9);
}
// Four student-club screen prints share one sheet of paper and one material.
let printMaterial;
function leaflet(parent,x,y,z,w,h,id,tilt=0){
 if(!printMaterial){
   const map=drawTexture('studentPrints',1024,384,(c,w,h)=>{
     const colours=['#16637e','#1e6557','#af4332','#c05a26'];
     const slogans=['游泳社','摸鱼社','合唱团','干饭社'];
     const notes=['只会蛙泳','早八潜水','笑出声来','准时开饭'];
     for(let k=0;k<4;k++){
       c.save();c.translate(k*256,0);
       const ink=colours[k],paper='#fff2d0',gold='#efb344';
       const rect=(a,b,w,h,f)=>{c.fillStyle=f;c.fillRect(a,b,w,h)};
       const oval=(x,y,a,b,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fill()};
       const text=(t,f,s,x,y)=>{c.fillStyle=f;c.font='900 '+s+'px Field';c.textAlign='center';c.fillText(t,x,y,215)};
       rect(0,0,256,384,paper);rect(12,12,232,286,ink);
       text(slogans[k],paper,58,128,81);
       rect(33,98,190,3,paper); text(notes[k],ink,41,128,350);
       if(k===0){
          oval(124,178,62,62,gold);oval(124,178,33,33,ink);
          for(let j=0;j<3;j++)for(let i=0;i<3;i++){
            c.beginPath();c.arc(62+65*i,206+25*j,31,.14,PI-.14);c.lineWidth=9;c.strokeStyle=paper;c.stroke()
          }
       }else if(k===1){
         c.beginPath();c.moveTo(130,202);c.lineTo(224,146);c.lineTo(224,258);c.fillStyle=gold;c.fill();
         oval(108,202,76,48,paper);oval(77,194,14,14,ink);oval(72,189,4,4,paper);
         oval(57,146,12,12,paper);oval(78,124,7,7,paper);
         for(let j=0;j<3;j++)rect(125+12*j,185,6,35,ink)
       }else if(k===2){
         c.save();c.translate(109,188);c.rotate(.51);rect(-17,6,34,91,paper);oval(0,-23,38,54,gold);
         for(let j=0;j<3;j++)rect(-32,-44+17*j,64,7,ink);
         c.restore();
         for(let j=0;j<3;j++)rect(173,j*29+156,33-8*(j%2),11,paper)
       }else{
         oval(128,209,93,56,gold);rect(32,142,192,66,ink);rect(27,203,202,14,paper);rect(85,258,87,12,paper);
         for(let i=0;i<3;i++){
           c.beginPath();c.moveTo(78+50*i,189);c.bezierCurveTo(103+50*i,166,49+50*i,157,84+50*i,121);c.lineWidth=11;c.strokeStyle=paper;c.stroke()
         }
       }
       c.restore()
     }
     grain(c,w,h,32,952)
   });map.anisotropy=4;
   printMaterial=pbr(0xfff1d6,.791,0,{map,emissiveMap:map,emissive:0x625b52})
 }
 const f=plane(parent,printMaterial,x,y,z,w,h);
 f.geometry=f.geometry.clone();
 const uv=f.geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,((id%4)+.005+uv.getX(i)*.99)*.25);
 f.rotation.z=tilt;
 return f
}
function tent(parent,x,z,side,id){
 const p=group(parent,x,.157,z);p.rotation.y=-side*PI/2;
 const steel=chrome(),cloth=awnings[id%3],tea=pbr(0x617573,.62,.25);
 for(const l of [-1,1]){
   for(const d of [-1,1]){
     cyl(p,steel,l*1.778,1.161,d, .027,.031,2.32,7);
     box(p,tea,l*1.778,.026,d,.195,.063,.192,.011);
     rod(p,steel,[l*1.778,2.259,d],[l*1.29,2.259,-d*.009],.019);
     rod(p,steel,[l*1.778,1.633,d],[l*1.773,2.266,d*.304],.02)
   }
   box(p,cloth,0,2.166,l*1.135,3.789,.285,.014);
   box(p,cloth,l*1.894,2.166,0,.026,.285,2.272)
 }
 for(let j=0;j<8;j++){
   const g=surface(4,6,(u,v)=>{
     const x=(j+u)*.474-1.896,w=2*v-1;
     return [x,2.304+.74*(1-Math.abs(w))+.037*Math.sin(6.281*u+.4),1.138*w]
   },false);mesh(p,g,j%2===1?awnings[3]:cloth)
 }
 const title=['游 泳 社','摸 鱼 社','合 唱 团','干 饭 社'][id%4];
 sign(p,title,0,2.131,1.139,2.814,.45,['#a32c1d','#105b58','#9e491f'][id%3]);
 box(p,tea,0,.842,.306,3.182,.106,.908,.027);
 box(p,cloth,0,.468,.772,3.152,.752,.016);
 box(p,cloth,0,1.262,-.989,3.57,1.85,.032);
 const paper=pbr(0xf8f1dc,.747),shade=pbr(0xccc0a2,.79);
 for(let j=-1;j<=1;j++){
   const a=(j*.062+.022)*((id%2)?-1:1),d=j*1.044;
   leaflet(p,d,1.454,-.961,.746,1.12,id,a);
   box(p,shade,d-.014,1.441,-.972,.748,1.129,.011).rotation.z=a;
   for(let e of [-1,1]){
     box(p,paper,d+.261*e-.52*a,1.98+.261*a*e,-.954,.148,.049,.005).rotation.z=e*.548+a
   }
   const pile=group(p,j*.948,.895,.359);pile.rotation.y=.194*j+a;
   box(pile,paper,0,.043,0,.248,.086,.363,.009);
   leaflet(pile,0,.0871,0,.241,.358,id).rotation.x=-PI/2;
   for(let k=0;k<2;k++)box(pile,shade,.008,.038*k+.012,.003,.246,.006,.352);
   const cup=group(p,j*.948+.338,.895,.263+j*.026);
   cyl(cup,awnings[(id+2)%4],0,.098,0,.073,.059,.196,14);
   cyl(cup,paper,0,.206,0,.076,.076,.024,14);
   cyl(cup,tea,.013,.27,0,.009,.009,.123,7).rotation.z=-.166;
   contact(p,j*.948+.338,.263+j*.026,.277,.21,.685,.897);
 }
 contact(p,0,0,4.112,3.498,.639,.013)
}
function trackMeet(g,side,z,index){
 const base=group(g,side*5.298,.159,z);base.rotation.y=-side*.156;
 for(let i=0;i<4;i++){
   const p=group(base,0,0,i*.321);
   for(const s of [-1,1]){
     box(p,0xe9e5d8,s*.644,.509,0,.046,1.015,.046);
     box(p,0x344953,s*.644,.034,-.227,.085,.068,.533);
   }
   box(p,0xf2eddb,0,.944,0,1.398,.136,.043);
   for(let j=-2;j<=2;j++)box(p,0x166182,j*.28,.945,.024,.146,.132,.012);
 }
 for(let j=0;j<3;j++){
   const cone=group(base,(j-1)*.392,0,1.777+j*.061);
   box(cone,0x34312b,0,.016,0,.349,.038,.349,.018);
   cyl(cone,0xe14618,0,.25,0,.04,.156,.451,13);
   cyl(cone,0xf4efdf,0,.312,0,.075,.093,.071,13);
   contact(cone,0,0,.524,.589,.673,.006)
 }
 contact(base,0,.424,2.19,2.305,.485,.007)
}
function activities(stage,hall){
 const {sc}=stage,key=hall?stage.key:stage.lighting;
 const light=key.color.clone(),fog=sc.fog.color.clone(),intensity=key.intensity;
 const set=[[],[],[],[]];
 const add=(i,z,act)=>{
   const p=group(sc,0,0,z);act(p);bake(p);
   for(const c of p.children)if(c.material.transparent)c.renderOrder=1;
   p.visible=false;set[i].push(p)
 };
 if(hall){
   for(let j=0;j<5;j++){
    const z=15.711+j*12.14;
    add(1,z,p=>bunting(p,0,4.297,2*j+1,11.88,31));
    add(2,z,p=>{
      for(const s of [-1,1]){
        for(const x of [3.49,4.06,4.63]){
          const shade=awnings[(j+(x*10|0))%5];
          box(p,shade,s*x,3.908,0,.489,1.154,.032);
          box(p,awnings[3],s*x,3.529,-.016,.474,.037,.035)
        }
        const b=group(p,4.632*s,2.721,.051);b.rotation.y=PI;
        sign(b,j%2?'社 团 招 新':'欢 迎 新 生',0,0,0,3.007,.546,'#20595a')
      }
    });
    add(3,z,p=>{
      for(const s of [-1,1]){
        rod(p,cord,[s*3.569,4.759,0],[s*3.569,4.159,0],.012);
        lucky(p,s*3.569,3.698,0,.824);
        lucky(p,s*4.537,3.718,0,.648);
        rod(p,cord,[s*4.537,4.759,0],[s*4.537,4.101,0],.011)
      }
    });
   }
 }else{
   for(const [j,{z,side}] of stage.fairBays.entries()){
      add(1,z,p=>trackMeet(p,side,-.78,j));
      add(2,z,p=>tent(p,side*5.486,0,side,j))
   }
   let n=0;
   for(const [a,b] of [[-58.97,-36.13],[14.66,103.844]]){
    for(let z=a;z<b;z+=13.641){
      const j=n++;
      add(1,z,p=>bunting(p,0,5.171,7*j));
      if(j%2===0)add(2,z,p=>bunting(p,2.691,5.376,29+j));
      add(3,z,p=>{
        const path=u=>[(u-.5)*12.7,6.17+.921*(u*2-1)**2,-.161*Math.sin(u*PI)];
        curve(p,cord,Array.from({length:8},(_,i)=>path(i/7)),.014,5,19);
        for(let i=0;i<7;i++){
          const [x,y,q]=path((i+.5)/7);
          const k=.975+.065*(i%2);lucky(p,x,y-.638*k,q,k)
        }
      });
    }
   }
 }
 let previous=0;
 return (style,z)=>{
   if(style!==previous){
     for(const g of set[previous])g.visible=false;
     key.color.copy(light);
     sc.fog.color.copy(fog);
     key.intensity=intensity;
     if(style===1){
       key.color.lerp(new T.Color(0xfffbef),.358);
       sc.fog.color.lerp(new T.Color(0xb9def8),.266)
     }else if(style===2){
       key.color.lerp(new T.Color(0xffddaf),.285);
       sc.fog.color.lerp(new T.Color(0xf5e9d5),.358)
     }else if(style===3){
       key.color.lerp(new T.Color(0xffc482),.569);key.intensity*=1.071;
       sc.fog.color.lerp(new T.Color(0xf5d3aa),.538)
     }
     previous=style
   }
   for(const g of set[style]){
     const dist=(g.position.z-z)*(hall?1:-1);
     g.visible=dist>-14&&dist<(hall?45:69)
   }
 }
}

// Each spectator keeps its own two laugh weights. Project the same complete
// mesh in batches, once for the camera and once for shadow-casting spectators.
// Bounding spheres include both extremes of the animation and mirrored feet.
function packAudience(stage){
 const {sc,mirror}=stage,light=stage.key||stage.lighting;
 const visible=new T.Frustum(),view=new T.Matrix4(),sphere=new T.Sphere();
 const groups=new Map();
 sc.updateMatrixWorld(true);
 sc.traverse(o=>{
    if(!o.isMesh||!o.userData.spectator)return;
    const key=o.geometry;
    if(!groups.has(key))groups.set(key,[]);
    const parents=[];
    for(let p=o.parent;p&&p!==sc;p=p.parent)parents.push(p);
    groups.get(key).push({o,parents,box:key.boundingSphere.clone().applyMatrix4(o.matrixWorld)});
    o.visible=false
 });
 function batch(src,max,shadow){
   const m=new T.InstancedMesh(src.geometry,src.material,max);
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   m.setMorphAt(0,src);
   m.frustumCulled=false;m.visible=false;
   m.receiveShadow=src.receiveShadow;m.castShadow=shadow;
   let count=0;
   if(shadow){
     m.onBeforeShadow=()=>{m.count=count};
     m.onAfterShadow=()=>{m.count=0}
   }
   sc.add(m);
   return {
     add(o){m.setMatrixAt(count,o.matrixWorld);m.setMorphAt(count++,o)},
     commit(){
       m.visible=count>0;m.count=shadow?0:count;
       if(count){m.instanceMatrix.needsUpdate=true;m.morphTexture.needsUpdate=true}
     },
     clear(){count=0}
   }
 }
 const packs=[];
 for(const list of groups.values()){
   const src=list[0].o;
   packs.push({list,main:batch(src,list.length,false),shade:src.castShadow?batch(src,list.length,true):null})
 }
 return cam=>{
   cam.updateMatrixWorld();
   visible.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   light.updateWorldMatrix(true,false);light.target.updateWorldMatrix(true,false);
   light.shadow.updateMatrices(light);
   const shadow=light.shadow.getFrustum();
   for(const {list,main,shade} of packs){
     main.clear();shade?.clear();
     for(const {o,parents,box} of list){
       if(parents.some(p=>!p.visible))continue;
       let draw=visible.intersectsSphere(box);
       if(!draw&&mirror?.visible){
          sphere.copy(box);sphere.center.y=2*mirror.position.y-box.center.y;
          draw=visible.intersectsSphere(sphere)
       }
       if(draw)main.add(o);
       if(shade&&shadow.intersectsSphere(box))shade.add(o)
     }
     main.commit();shade?.commit()
   }
 }
}
