import {T,group,mesh,surface,plane,box,rod,ball,ring,cyl,curve,drawTexture,picture,grain,PI,TAU,v,bake,contact} from '../art.js';
import {rand,clamp,lerp,smooth} from '../run.js';
import {runner,gallery} from './actor.js';
import {distance,cycle} from './motion.js';
import {sun} from '../review/light.js';
import {pbr,cover,wallTile,grime,clock,cloth,block,concrete,iron,blackSteel,chrome,glass,lightMat} from '../review/materials.js';
import {stool,thrownBike,cycleModel,leafBed,dust} from '../review/details.js';
import {tree,hedge} from '../review/grove.js';

import {fixed} from '../review/bounce.js';
function poster(seed){
 const tex=drawTexture('papers-'+seed,512,410,(c,w,h)=>{
   const r=rand(seed);
   c.fillStyle='#565646';c.fillRect(0,0,w,h);
   const choices=['#a99b8c','#928977','#b3b4ac','#cac4b7','#a4ada9','#c9c3b6','#dbd5ca'];
   for(let i=0;i<26;i++){
     c.save();c.translate(w*r()*.94,h*r()*.802);c.rotate((r()-.5)*.118);
     c.fillStyle=choices[Math.floor(choices.length*r())];const ww=54+96*r(),hh=ww*1.36;c.fillRect(0,0,ww,hh);
     c.fillStyle='#723b23';c.fillRect(ww*.17,hh*.09,ww*.66,hh*.076);
     for(let j=0;j<12;j++){
       c.fillStyle='#51493e9c';c.fillRect(.08*ww,hh*(.23+j*.054),(.196+r()*.67)*ww,2.35)
     }
     c.restore()
   }
   grain(c,w,h,24)
 });
 return pbr(0xffffff,.71,0,{map:tex})
}
function AC(g,x,y,z){
 const a=group(g,x,y,z);
 const metal=pbr(0xbcb9a9,.73,.162,{emissive:0x504e4a,envMapIntensity:.914});
 box(a,metal,0,0,0,.998,.603,.356,.026);
 box(a,0x393933,-.167,.008,.181,.529,.521,.033);
 const vent=pbr(0x777b70,.68,.48);
 for(let i=1;i<=6;i++)ring(a,vent,-.164,.008,.203,i*.041,.0078,18,3);
 for(let i=0;i<4;i++){
   const s=.24*Math.sin(i*PI*.25),c=.24*Math.cos(i*PI*.25);
   rod(a,vent,[-.166+s,.012+c,.205],[-.166-s,.012-c,.205],.009,.009,4)
 }
 box(a,0x355860,.293,.105,.193,.219,.047,.012);
 for(let j=0;j<5;j++)box(a,0x747066,.294,-.114-.023*j,.182,.281,.012,.017);
 for(let s of [-1,1])box(a,0x715840,s*.34,-.317,0,.062,.047,.461);
 curve(a,0xcbc0ac,[[.496,-.238,-.051],[.615,-.202,-.04],[.633,.191,-.22],[.799,.469,-.236]],.028,5,10);
 return a
}
function passage(parent,wall){
 const g=group(parent),blue=pbr(0x304b4c,.419,.46),inside=pbr(0x363b39,.728),rubber=pbr(0x181a1b,.52,.214);
 const line=pbr(0x4c5651,.327,.43);
 const tiles=cover('walk',[2,3],0x505554,.481,.43);
 const soffit=group(g);soffit.rotation.x=-.018;
 box(soffit,inside,0,3.182,-3.362,4.179,.235,7.698);
 // Let the far side open on a sunlit walkway, with a graded tile floor.
 block(g,tiles,0,.046,-2.76,4.135,.183,7.17,1.82);
 const tube=new T.MeshBasicMaterial({color:new T.Color().setRGB(.836,.956,.883),toneMapped:false});
 const dim=pbr(0x171a19,.682), glimmer=pbr(0x213334,.237,.449,{envMapIntensity:.441});
 for(let k=0;k<4;k++){
   const z=.128-1.942*k,y=3.078-.036*k;
   box(g,dim,0,y,z,3.982,.092,.173);
   box(g,inside,0,y-.083,z,1.292,.084,.223);
   box(g,tube,0,y-.149,z+.033,1.043-.089*k,.025,.062);
   for(let s of [-1,1]){
     box(g,line,s*1.398,y-.006,z,.091,.161,.432);
     box(g,dim,s*1.818,1.442,z-.36,.293,2.664,.124);
     box(g,blue,s*1.81,1.424,z-1.1,.18,.077,1.43)
   }
 }
 for(let s of [-1,1]){
   box(g,inside,s*1.982,1.683,-2.769,.226,3.196,6.65);
   block(g,wall,s*1.844,.678,-2.53,.106,1.109,6.5,2.38);
   box(g,blue,s*1.781,1.256,-2.533,.031,.077,6.53);
   box(g,dim,s*1.767,.202,-2.533,.073,.191,6.53)
 }
 for(let k=0;k<2;k++){
   const z=.737-k*6.832,h=k?3.007:3.264,w=k?.983:1;
   box(g,blue,0,h,z,4.106,.088,.133);
   for(let s of [-1,1]){
    for(let j=0;j<2;j++)box(g,blue,s*(1.18+j*.742)*w,(h+.142)*.5,z,.077,h-.128,.126);
    const frame=group(g,s*1.553*w,(h+.13)*.5,z+.016);
    box(frame,glimmer,0,.016,-.051,.683*w,h-.193,.042);
    for(let a of [-1,1])box(frame,blue,a*.354*w,.01,.032,.068,h-.11,.092);
    for(const cy of [.23,1.171,h-.093])box(g,blue,s*1.55*w,cy,z+.039,.756*w,.088,.106);
    if(!k){
      box(g,blue,s*1.537,2.612,z+.028,.809,.068,.119);
      const door=group(g,s*1.174,.138,z-.041);door.rotation.y=s*1.342;
      const width=.995;
      for(const d of [0,width])box(door,blue,-s*d,1.211,0,.071,2.416,.112);
      for(const cy of [.134,1.135,2.374])box(door,blue,-s*width*.5,cy,0,width,.078,.125);
      box(door,glimmer,-s*width*.5,.636,0,width-.064,.937,.046);
      box(door,dim,-s*width*.5,1.748,0,width-.064,1.171,.039);
      box(door,chrome(),-s*.899,1.03,.091,.024,.361,.038);
      for(let dx of [-.11,.11])box(door,chrome(),-s*.899,1.03+dx,.065,.024,.024,.113);
      for(let i=0;i<4;i++)box(door,0x9c845e,-s*.008,.431+.533*i,.074,.038,.094,.032)
    }
   }
 }
 for(let s of [-1,1])box(g,blue,s*2.021,1.678,.72,.143,3.244,.128);
 box(g,dim,0,.138,.818,4.18,.016,.072);
 const pool=drawTexture('atrium spill',256,512,(c,w,h)=>{
    const map=c.createImageData(w,h),a=map.data;
    for(let i=0;i<h;i++)for(let j=0;j<w;j++){
      const row=i/h,d=2*j/w-1;
      const outer=Math.exp(-row*3.64)*.79+.306*Math.exp((row-1)*6.77);
      const spill=Math.exp(-d*d*(1.447+row*1.857));
      let tube=0;
      for(let k=0;k<4;k++)tube+=Math.exp(-((row-(k+.413)*.278)**2)*227-(d*d)*3.45);
      const n=4*(i*w+j);
      a[n]=184;a[n+1]=204;a[n+2]=203;
      a[n+3]=(outer*spill+.032*tube)*smooth((1-Math.abs(d))*5)*smooth(row*14)*smooth((1-row)*15)*137
    }
    c.putImageData(map,0,0);grain(c,w,h,14,282)
 });
 plane(g,new T.MeshBasicMaterial({map:pool,transparent:true,opacity:.423,depthWrite:false}),0,.142,-2.636,3.792,6.915,0,-PI/2);
 bake(g);fixed(g);
 g.traverse(o=>{
   if(!o.isMesh||o.material.isMeshBasicMaterial)return;
   const m=o.material=o.material.clone();m.fog=true;
   if(m.color)m.color.multiplyScalar(.67);
   if(m.isMeshStandardMaterial)m.envMapIntensity=.153
 });
 return g
}
function dripLine(g,x,y,z,w,h,seed){
 const dirty=drawTexture('runoff'+seed,1196,238,(c,W,H)=>{
   const r=rand(1671+seed*23);
   for(let n=0;n<67;n++){
     const p=~~(r()*41)*W/41;
     const tint=n%3?'#59432b':'#43382e';
     const s=2.4+34*r()**5,len=(.113+1.006*r()**2.53)*H;
     const b=c.createLinearGradient(p,0,p,len);
     b.addColorStop(0,tint+'d6');b.addColorStop(.29,tint+'a3');b.addColorStop(1,tint+'00');
     c.fillStyle=b;c.fillRect(p-s/2,0,s,len);
     for(let j=0;j<12;j++){
        const x=p+(r()-.5)*24,y=r()**2*len*.671;
        c.fillStyle=tint+(r()<.33?'66':'9d');
        c.beginPath();c.ellipse(x,y,.51+r()*3.1,1+8*r()**3,r(),0,TAU);c.fill()
     }
   }
   for(let j=0;j<364;j++){c.fillStyle='#32291d79';c.fillRect(r()*W,r()*H,1+r()*2,2+r()*4)}
 },true);
 const mat=new T.MeshBasicMaterial({map:dirty,transparent:true,opacity:.919,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 plane(g,mat,x,y,z,w,h)
}
function laundry(g,x,y,z,k){
 const rack=group(g,x,y,z);
 rod(rack,0x434444,[-1.516,0,0],[1.504,0,0],.014,.013,6);
 const r=rand(8441+k),tones=[0x4b5d73,0x939693,0xa76356,0x3c4147,0x8094a1,0x55576b,0xbeb8a6];
 for(let j=0;j<6;j++){
   const width=.297+.197*r(),length=.693+.315*r(),px=(j-2.5)*.46;
   const f=surface(13,12,(u,t)=>{
     const k=u*12.3,tail=.032*Math.sin(39*u)+.0265*Math.sin(18*u+t);
     return [px+(u-.5)*width*(1+.229*t)+.057*Math.sin(t*2.15),.013-length*t+.0268*t*Math.sin(k),.018+tail+.021*Math.sin(2.2*k+1.51*t)+.133*t*t]
   },false);
   const m=pbr(tones[Math.floor(tones.length*r())],.962,0,{side:T.DoubleSide});
   mesh(rack,f,m)
 }
}
function facade(scene,crowd){
 const wall=wallTile().clone();wall.color.setRGB(1.077,1.087,1.104);
 const frame=pbr(0x304947,.427,.326,{emissive:0x152528}),edges=pbr(0x828276,.721,.25);
 const inset=wall.clone();inset.emissive.setHex(0x7c7a6c);inset.emissiveIntensity=.617;inset.emissiveMap=wall.map;
 const R=rand(1446);
 const glassMats=[0x374340,0x587174,0x6f8681,0x3d5358,0x4b605e].map((c,k)=>{
   const window=drawTexture('old window '+k,176,436,(p,w,h)=>{
     const r=rand(713+k);const grad=p.createLinearGradient(0,0,0,h);
     grad.addColorStop(0,'#b1b9b9');grad.addColorStop(.229,'#657171');
     grad.addColorStop(.445,'#383a43');grad.addColorStop(.91,'#64615c');grad.addColorStop(1,'#323333');
     p.fillStyle=grad;p.fillRect(0,0,w,h);
     if(k===2||k===3){
       for(let t=0;t<6;t++){
         const x=t*30,d=p.createLinearGradient(x,0,x+30,0);
         d.addColorStop(0,'#3934335f');d.addColorStop(.448,'#aaa7994c');d.addColorStop(1,'#31292869');
         p.fillStyle=d;p.fillRect(x,88,30,h)
       }
     }
     if(k===1){p.fillStyle='#8e9ba14c';p.fillRect(13,136,149,196);p.fillStyle='#1719196c';p.fillRect(53,136,4,203)}
     for(let j=0;j<475;j++){
       p.fillStyle=j%3?'#11121322':'#e1eae729';
       p.fillRect(r()*w,r()*h,.3+.8*r(),r()*39)
     }
     p.fillStyle='#263337ad';p.fillRect(0,0,w,12);p.fillRect(0,0,9,h);
     p.fillStyle='#bca27e60';p.fillRect(0,h-9,w,8);grain(p,w,h,18,k*37+81)
   });
   return pbr(0x989d99,.28,.268,{map:window,emissive:c,emissiveMap:window,emissiveIntensity:.902,envMapIntensity:.295})
 });
 const win=(g,x,y,z,w,h,n=4)=>{
   box(g,0x202d2b,x,y,z,w+.146,h+.125,.103);
   for(let i=0;i<n;i++){
     const xo=x+((i+.5)/n-.5)*w;
     const gm=glassMats[~~(R()*glassMats.length)];
     const k=box(g,gm,xo,y,z+.071,w/n-.028,h,.036);k.rotation.y=R()<.118?R()*.54:0;
     box(g,frame,xo-w/n*.5,y,z+.117,.043,h,.08);
     if(R()<.542)box(g,0x616356,xo,y+h*.379,z+.115,w/n-.012,.037,.066);
     box(g,0x746d61,xo+.31*w/n,y-h*.086,z+.163,.028,.144,.023)
   }
   box(g,frame,x+w/2,y,z+.115,.052,h,.082);
   for(let a of [-.5,.24,.5])box(g,frame,x,y+h*a,z+.126,w+.073,.061,.082);
   box(g,edges,x,y-h*.5-.04,z+.137,w+.255,.087,.324)
 };
 const building=group(scene,0,0,-23.5),structure=group(building),extras=group(building);
 const W=29.176,portal=4.588,edge=(W-portal)*.5;
 for(let s of [-1,1]){
   block(structure,wall,s*(edge+portal)*.5,2.076,-1.512,edge,4.15,3.028,2.734);
   for(let i=0;i<3;i++)win(structure,s*(5.82+i*3.48),1.806,.013,1.966,1.946,3);
   block(structure,wall,s*2.245,2.006,.231,.399,4.012,1.07,2.7);
   const notice=group(structure,s*3.454,1.811,.128);
   box(notice,0x544638,0,0,0,1.833,1.562,.128);
   plane(notice,poster(23+s),0,0,.071,1.719,1.433);
   for(let i=0;i<4;i++)grime(extras,s*(2.773+i*3.58),3.607,.024,3.522,.98,0,.71)
 }
 block(structure,wall,0,3.697,.275,4.899,.793,1.094,2.736);
 passage(building,wall);
 for(let j=0;j<3;j++)block(structure,concrete(),0,.069-j*.05,1.161+j*.35,5.66,.126,.368,1.41);
 for(let i=0;i<3;i++){
   const y=4.012+i*3.084;
   block(structure,inset,0,y+1.54,-1.109,W,3.082,.376,2.744);
   block(structure,wall,0,y,-.689,W,.274,3.188,2.744);
   block(structure,wall,0,y+.342,.773,W,.728,.266,2.744);
   box(structure,edges,0,y+.713,.789,W,.074,.36);
   rod(structure,chrome(),[-W/2,y+1.109,.852],[W/2,y+1.109,.852],.036,.036,8);
   for(let j=-25;j<=25;j++){
     const x=j*.567;
     rod(structure,edges,[x,y+.719,.839],[x,y+1.126,.839],.021,.021,5)
   }
   for(let j=-4;j<=4;j++){
     const x=j*3.204;
     if(j%2===0&&j!==0)block(structure,wall,x+1.577,y+1.587,-.571,.186,3.117,.291,2.744);
     win(structure,x,y+1.267,-.858,1.991,2.168,4);
     if(Math.abs(j)%2===0){const unit=AC(structure,x-1.466,y+2.312,-.677);unit.scale.set(1.037,1.075,1)}
     if(j%2===0){cyl(structure,0x4d5048,x,y+2.861,-.672,.153,.152,.061,14);cyl(structure,0xc6c7b3,x,y+2.821,-.672,.128,.126,.027,12)}
     box(structure,0x756b5a,x,y+.04,-.642,3.121,.04,2.501);
     for(let s of [-1,1]){
       box(structure,0xa69b87,x+s*1.375,y+2.876,-.701,.105,.373,2.919);
     }
     grime(extras,x,y+.317,.911,3.2,.696,0,.653+R()*.314)
   }
   for(let k=-2;k<=2;k++)dripLine(extras,k*4.929,y+.365,.933,4.925,.744,(k+i+6)%4);
   let k=0;
   for(let j=-4;j<=4;j++){
     if(i===0&&Math.abs(j)<3)continue;
     crowd.add(j*(i===0?1.924:1.833)+(R()-.5)*.239,y+.256,-23.144,-.671+.353*(R()-.5),1.012+R()*.126,21*i+7+k++)
   }
 }
 block(structure,wall,0,13.479,-.724,W,.883,3.476,2.708);
 box(structure,0x887969,0,13.987,-.638,W+.19,.109,3.42);
 grime(extras,0,13.52,1.027,29,.946,0,.838);
 for(let k=-2;k<=2;k++)dripLine(extras,k*4.798,13.488,1.051,4.788,.985,(k+6)%4);
 box(structure,0xc6bcb2,4.365,14.146,-1.668,.528,.303,.864);
 for(let s of [-1,1]){
   for(let i=0;i<3;i++){
     const x=s*(7.671+i*2.921);
     rod(structure,0x827d68,[x,0,1.023],[x,13.913,1.023],.064,.064);
     for(let k=0;k<7;k++)cyl(structure,iron(),x,1.1+2*k,1.023,.082,.082,.067,10)
   }
   const use=group(scene,s*(s===1?8.43:8.15),.1,-10.31);use.rotation.y=-s*PI/2;
   block(use,wall,0,7.347,-.51,30,14.7,.594,2.817);
   for(let i=0;i<5;i++){
    const y=i*2.91;
    block(use,wall,0,y+.185,.005,29.9,.427,.94,2.872);
    if(s<0&&i>1&&i<5)laundry(use,i===2?3.89:6.23,y+1.798,.461,i);
    for(let j=0;j<8;j++){
     const x=-12.6+j*3.6;
     win(use,x,y+1.562,-.142,2.217,1.78,3);
     if(i!==0&&j%2===0)AC(use,x+1.386,y+1.191,.168)
    }
   }
   bake(use,s===-1);fixed(use)
 }
 bake(structure);fixed(structure);
 building.name='classrooms';
 clock(building,0,6.609,1.135,1.029).name='clock';
 cloth(building,'禁止奔跑',0,5.032,1.244,10.686,2.157,.26).name='motto';
}

function lane(scene){
 const a=group(scene);
 const speck=drawTexture('stone chips',768,768,(c,w,h)=>{
   const r=rand(222);c.fillStyle='#818181';c.fillRect(0,0,w,h);
   grain(c,w,h,92,139);
   for(let i=0;i<37615;i++){
     const x=w*r(),y=h*r();
     c.fillStyle=r()<.426?'#291d19b8':'#fffbe4bd';
     const s=.426+r()**5*2;
     c.beginPath();c.ellipse(x,y,s,s*(.45+.52*r()),r()*PI,0,TAU);c.fill()
   }
 },true,false);
 const fissure=drawTexture('patch repair',1536,1536,(c,w,h)=>{
   const r=rand(34838);c.fillStyle='#fff';c.fillRect(0,0,w,h);
   const H=(x,y,a,len,width,depth=0)=>{
     c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);
     let q=0,u=0;
     const parts=[];
     for(let i=0;i<len;i++){
       q+=r()*5+1.9;u+=(r()-.51)*(9+.401*width);c.lineTo(q,u);
       const k=r();
       if(depth<2&&k<.078)parts.push([q,u,(r()>.5?1:-1)*(.343+r()*.979),Math.max(2,len*r()*.283),width*.547,depth+1])
     }
     c.strokeStyle='rgba(67,55,49,'+(.142+.198*r())+')';c.lineWidth=width*3.78;c.stroke();
     c.strokeStyle='rgba(40,35,30,'+(.586+.291*r())+')';c.lineWidth=width;c.stroke();
     for(const p of parts)H(...p);
     c.restore()
   };
   for(let j=0;j<19;j++)H(w*r(),h*r(),TAU*r(),10+94*r(),.696+1.56*r());
   for(let i=0;i<2405;i++){
     c.fillStyle=i%2?'#50493c33':'#705c4b1f';
     const sz=.6+r()**6*7;c.beginPath();c.ellipse(w*r(),h*r(),sz,sz*(.17+.49*r()),TAU*r(),0,TAU);c.fill()
   }
 },true,false);
 const asphalt=cover('asphalt',[2.23,10.6],0xfafcff,.844,1.136);
 asphalt.onBeforeCompile=s=>{
   s.uniforms.stones={value:speck};s.uniforms.dents={value:fissure};
   s.fragmentShader='uniform sampler2D stones;uniform sampler2D dents;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',[
    '#include <map_fragment>',
    'vec3 chips=texture2D(map,vMapUv*4.791+vec2(.732,.2703)).rgb;',
    'vec3 sand=texture2D(map,vMapUv*1.877+vec2(.387,.964)).rgb;',
    'diffuseColor.rgb*=clamp(vec3(.538)+2.26*chips+.478*sand,vec3(.581),vec3(2.071));',
    'float rock=texture2D(stones,vMapUv*1.034).r-.5; diffuseColor.rgb*=clamp(1.093+2.169*rock,.333,1.914);',
    'float weather=texture2D(dents,vMapUv*vec2(.426,.461)+vec2(.246,.613)).r;',
    'diffuseColor.rgb*=mix(.183,1.021,weather);'
   ].join('\n')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=.574;reflectedLight.directDiffuse*=1.078;')
 };
 const street=plane(a,asphalt,0,0,-10.4,7.252,35.62,0,-PI/2);
 street.receiveShadow=true;
 const dash=drawTexture('used paint',256,1024,(c,w,h)=>{
   let r=rand(887);
   c.fillStyle='#ded9c9';c.fillRect(0,0,w,h);
   c.globalCompositeOperation='destination-out';
   for(let i=0;i<1141;i++){
      const side=r()>.39,x=(side?(r()<.5?r()**4:1-r()**4):r())*w;
      c.fillStyle='rgba(0,0,0,'+(.2+r()*.8)+')';c.fillRect(x,r()*h,2+r()*24,3+r()*21)
   }
   for(let j=0;j<17;j++){
     let x=-23,y=r()*h;c.lineWidth=.61+5.59*r();c.strokeStyle='#111';c.beginPath();c.moveTo(x,y);
     for(let t=0;t<19;t++){
       x+=r()*16+4;y+=r()*41-19;c.lineTo(x,y)
     }c.stroke();
   }
   c.globalCompositeOperation='source-over';grain(c,w,h,66);
 });
 const paint=new T.MeshLambertMaterial({map:dash,alphaTest:.424,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const sidewalk=cover('walk',[1.5,10.8],0xd6ccc0,.875,.85);
 for(const s of [-1,1]){
   plane(a,sidewalk,s*5.637,.159,-10,4.763,35,0,-PI/2);
   for(let j=-2;j<10;j++){
    plane(a,paint,s*1.462,.002,-j*2.671+.239,.118,2.129,0,-PI/2);
   }
   for(let j=0;j<39;j++){
    block(a,concrete(),s*3.304,.087,6.5-j*.79,.221,.172,.783,.87)
   }
 }
 bake(a,false);
 for(let m of a.children)m.receiveShadow=true;fixed(a);
 leafBed(scene,-23,5);return {asphalt,sidewalk,paint}
}
function lines(scene){
 const poles=group(scene),wires=group(scene);
 for(const z of [-7.478]){
   for(const s of [-1,1]){
     const x=s*(z< -15?6.94:s<0?5.53:4.17);
     const fix=group(poles,x,.158,z);fix.rotation.z=s*-.012;fix.scale.y=z< -15?1.185:1.317;
     const p=cover('plaster',[1.55,5.27],0xc3beb7,.855,.916);
     cyl(fix,p,0,4.284,0,.108,.164,8.568,16);
     cyl(fix,0xccc5b4,0,.615,0,.145,.151,1.23,14);
     for(let k=0;k<3;k++){
      cyl(fix,0x5f5443,0,7.486-k*.278,0,.118,.123,.073,12);
      box(fix,iron(),0,7.51-k*.278,0,1.087,.054,.069);
      for(let j of [-1,1])cyl(fix,0x75614c,j*.473,7.62-k*.278,0,.046,.069,.172,9)
     }
     if(s<0)continue;
     const end=-1.385*s;
     curve(fix,0x786e60,[[0,5.909,0],[0,6.224,0],[.37*end,6.655,0],[end,6.806,0]],.031,6,13);
     const shade=group(fix,end,6.813,0);shade.rotation.z=-.168;
     ball(shade,pbr(0x878787,.33,.677),0,0,0,.377,.104,.198,23);
     const bead=ring(shade,pbr(0xb3afa8,.296,.684),0,-.044,0,.345,.018,36,8);bead.rotation.x=PI/2;bead.scale.y=.535;
     ball(shade,pbr(0x4b4a45,.45),0,-.058,0,.343,.052,.179,25);
     ball(shade,pbr(0xe7e3ca,.215,.129),0,-.079,0,.243,.043,.121,25);
     rod(shade,0x756b57,[.216,.019,.001],[.524,-.024,0],.067,.037,9);
     for(let j=0;j<2;j++){const c=ring(fix,0x272420,-s*.178,5.975+.046*j,.054,.179,.014,26,5);c.scale.y=1.654;c.rotation.z=.24*j}
     for(let i=0;i<3;i++)cyl(fix,0x3a3430,0,5.879+i*.254,0,.139,.134,.03,17);
     for(let j=0;j<7;j++)box(fix,0x4f473d,-.005,1.8+j*.69,.121,.025,.732,.024)
   }
   const d=z< -15?6.94:4.17;
   if(z< -15)continue;
   for(let k=0;k<3;k++)curve(wires,0x242226,[[-5.177,10.194-k*.366,z],[-d*.37,9.039-k*.341,z-.11],[.434*d,9.431-k*.347,z],[d-.354,10.194-k*.366,z]],.0108,5,23)
 }
 for(let k=0;k<3;k++){
   const off=.472;
   curve(wires,0x232427,[[4.248+off,10.018-.386*k,5],[4.288+off,10.193-.366*k,-7.478],[5.738+off,9.511-.315*k,-12.235],[7.721+off,11.418-.362*k,-16.262]],.0087,4,25)
 }
 bake(wires,false);bake(poles);fixed(poles,false)
}
function sky(scene){
 const g=new T.SphereGeometry(152,48,32);
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p; void main(){vec3 d=normalize(p);float h=clamp((d.y-.02)*1.67,0.,1.);vec3 rgb=mix(vec3(.98,.977,1.),vec3(.244,.466,.88),pow(h,.656));rgb+=vec3(.286,.195,.112)*smoothstep(-.082,.39,d.x);gl_FragColor=vec4(rgb,1.);\n#include <colorspace_fragment>\n}'});
 const dome=mesh(scene,g,m);dome.castShadow=dome.receiveShadow=false;dome.renderOrder=-100;dome.name='sky';
}
export function campus(world,small,setCam){
 const sc=group(world);sc.name='mainGate';
 world.background=new T.Color(0xbdcce1);world.fog=new T.FogExp2(0xcdd8e1,.00468);
 sky(world);world.environmentIntensity=.124;
 const lighting=sun(world,[17.625,20,7.576],[0,0,-11],4.728,0xffebd5,34,small?2048:4096,.0053);
 lighting.shadow.radius=1.4;
 world.add(new T.HemisphereLight(0xe3ecff,0xd6bda3,.947));
 const avatar=runner(world),crowd=gallery(sc);
 const palette=lane(sc);facade(sc,crowd);lines(sc);
 const r=rand(552);
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const z=-10.694-j*2.696+(s>0?.092:0);const pos=s*([4.973,4.835,4.768][j]+.128*r());
   crowd.add(pos,.16,z,-s*(1.113+.194*r()),1.312-.168*j+.109*r(),j+2+3*s+6);
   contact(sc,pos,z,1.876,.961,.82,.163)
  }
  for(let j=0;j<7;j++){
    const bb=cycleModel(false,j);
    sc.add(bb);fixed(bb,false);bb.position.set(s*(4.026+.419*r()),.158,-21.88+j*.656);
    bb.rotation.y=-s*(.25+r()*.4)+(j%2?0:PI);bb.rotation.x=.082;
    contact(sc,bb.position.x,bb.position.z,2.61,.825,.615,.164)
  }
 }
 const planeTree=tree(sc,-4.642,-7.268,87,1.142,1,.768);planeTree.rotation.z=-.078;planeTree.scale.y=1.579;tree(sc,11.336,8.771,481,1.126,1,.638);
 tree(sc,-6.012,-18.532,60,.567,-1,.409);tree(sc,6.283,-19.104,155,.528,1,.394);
 tree(sc,9.229,-2.751,73,.82,1,.458);tree(sc,6.893,-13.779,319,.873,-1,.319);tree(sc,-7,-1.548,182,1.212,1,.52);

 hedge(sc,-4.055,-8.053,3.044);hedge(sc,4.111,-14.091,2.348);
 const dustLayer=group(world),kick=dust(dustLayer);
 const draw=(t,r)=>{
   const z=distance(.470)-distance(t+.470);
   kick(cycle(t+.470),distance(.470));avatar.pose(t+.470,{relax:.758,tuck:.424,sweep:.149});avatar.g.rotation.y=PI;avatar.g.position.set(0,0,z);
   crowd.update(t);
   setCam([-.038,3.291,6.261+z],[-.199,2.278,z-14],59.56);
 };
 return {sc:world,avatar,draw,crowd,lighting,kick,dustLayer,main:sc,palette}
}

// A 36 m length of campus. It has two open ends. Dashes and kerbs meet the gate sections.
export function walkway(palette){
 const root=group(),g=group(root),r=rand(20271);
 const {asphalt,sidewalk,paint}=palette;
 const rd=plane(g,asphalt,0,0,0,7.252,36.012,0,-PI/2);rd.receiveShadow=true;
 const ct=concrete(),curb=ct.clone(),m=wallTile().clone(),metal=pbr(0x2b5354,.39,.427);
 for(let s of [-1,1]){
   plane(g,sidewalk,s*5.637,.159,0,4.763,36.006,0,-PI/2);
   for(let j=0;j<14;j++)plane(g,paint,s*1.462,.002,-17.071+j*(36/14),.118,1.992,0,-PI/2);
   for(let j=0;j<45;j++)block(g,curb,s*3.304,.087,-17.6+j*.8,.221,.172,.792,.87);
   for(let j=0;j<8;j++){
     const z=-15.75+4.5*j;
     box(g,0x444844,s*3.028,.0034,z,.274,.006,.633);
     for(let k=0;k<10;k++)box(g,iron(),s*3.028,.008,z-.284+.063*k,.244,.012,.019)
   }
 }
 bake(g,false);for(const c of g.children)c.receiveShadow=true;fixed(g);leafBed(root,-18,18);
 const b=group(root),edge=pbr(0xabb6b4,.561,.296),dark=pbr(0x242e2e,.52,.18);
 const pane=Array.from({length:6},(_,i)=>pbr([0x375758,0x28434a,0x5a6968,0x374c50,0x3b504b,0x657477][i],.243,.385,{emissive:0x0f1618,envMapIntensity:.764}));
 block(b,m,-8.849,7.422,0,2.361,14.86,36,2.83);
 const post=group(root);
 for(let j=0;j<10;j++){
   const z=-16.2+j*3.6;
   const wing=group(b,-7.505,0,z);wing.rotation.y=PI*.5;
   for(let k=0;k<4;k++){
     const y=1.97+3.261*k;
     block(wing,m,0,y+1.625,.021,3.6,.359,1.397,2.84);
     box(wing,0x9c9685,0,y+1.82,.096,3.6,.052,1.328);
     box(wing,dark,0,y,0,2.348,2.008,.341);
     for(let a=-1;a<=1;a++){
       const dx=a*.733;
       const w=box(wing,pane[Math.floor(r()*6)],dx,y,.182,.709,1.917,.032);
       if(r()<.093)w.rotation.y=.483;
       box(wing,metal,dx-.361,y,.214,.04,1.972,.068);
       box(wing,metal,dx,y+.508,.215,.728,.058,.063)
     }
     box(wing,edge,0,y-1,.12,2.523,.083,.586);
     if(k&&j%3===1)AC(wing,1.548,y-.615,.179);
     if(j%5===2&&k===2)laundry(wing,0,y+.524,.514,k+2)
   }
   if(j%3===0){
     block(wing,m,-1.571,6.47,.256,.321,13.1,.818,2.64);
     cyl(wing,iron(),-1.287,6.822,.194,.057,.057,13.566,8)
   }
 }
 for(let i=0;i<3;i++){
   const z=-12.732+12*i;
   block(post,ct,4.171,.229,z,.335,.176,.331,.78);
   cyl(post,0x566062,4.171,3.514,z,.061,.112,6.45,12);
   curve(post,0x475155,[[4.17,6.736,z],[4.015,7.083,z],[3.47,7.244,z],[2.971,7.269,z]],.047,6,11);
   ball(post,0x5c6265,2.913,7.244,z,.497,.126,.238,18);
   ball(post,0xfff9e9,2.885,7.174,z,.417,.093,.209,18);
   for(let a of [-1,1])for(let y of [4.681,5.844])rod(post,0x344142,[4.171,y,z],[4.171,y,z+a*.853],.021,.021,6);
   for(let a of [-1,1]){
     const x=group(post,4.171,5.264,z+a*.49);x.rotation.y=PI/2;
     const tex=drawTexture('sports-'+a,186,297,(c,w,h)=>{
       c.fillStyle=a>0?'#9e231c':'#185951';c.fillRect(0,0,w,h);
       c.fillStyle='#faecc8';c.textAlign='center';c.font='900 61px Field';c.fillText(a>0?'早起':'锻炼',93,121);c.fillText(a>0?'早睡':'身体',93,198);
       c.fillRect(22,224,142,4);grain(c,w,h,30,11)
     });
     plane(x,pbr(0xffffff,.8,0,{map:tex,side:T.DoubleSide}),0,0,0,.682,1.158)
   }
 }
 bake(b,true);fixed(b);bake(post);fixed(post,false);
 const court=group(root);
 const clay=cover('asphalt',[7,11],0xb44f3d,.865,.385);clay.color.multiplyScalar(1.79);
 const grass=cover('asphalt',[11,11],0x6aa269,.966,.176);grass.color.multiplyScalar(1.833);
 const green=pbr(0x205748,.589,.283);
 plane(court,clay,12.111,.111,0,10.512,36.043,0,-PI/2);
 plane(court,grass,35.2,.106,0,35.793,36.043,0,-PI/2);
 for(let j=0;j<=8;j++)box(court,0xf3e8cf,7.543+j*1.199,.114,0,.052,.006,36.024);
 block(court,ct,6.908,.273,0,.349,.308,36,2.074);
 const wire=drawTexture('woven wire',256,256,(c,w,h)=>{
    c.strokeStyle='#294c45';c.lineWidth=2.25;c.beginPath();
    for(let j=-7;j<=14;j++){
      for(const d of [-1,1]){
        const x=j*64;c.moveTo(x,0);c.lineTo(x+d*256,h);
      }
    }c.stroke()
 },true);
 const net=wire.clone();net.repeat.set(62,6.19);net.needsUpdate=true;
 const fence=plane(court,pbr(0xbfd2d1,.62,.19,{map:net,transparent:true,opacity:.838,depthWrite:false,side:T.DoubleSide}),6.896,2.15,0,36,3.462,-PI/2);
 fence.receiveShadow=false;
 for(let j=0;j<12;j++)cyl(court,green,6.876,2.101,-18+3*j,.055,.06,3.91,8);
 for(let y of [.44,2.156,3.889])box(court,green,6.888,y,0,.059,.065,36);
 for(let i=0;i<12;i++){
   const z=-16.5+i*3;
   block(court,m,37,5,z,7,11,3,2.4);
   for(let k=0;k<3;k++)box(court,0x385255,33.411,2.141+k*2.949,z,.182,1.93,1.897);
 }
 for(let i=0;i<2;i++){
   const z=i*21.64-10;
   const hoop=group(court,17.843,.11,z);hoop.rotation.y=-.931;
   box(hoop,green,0,.161,0,.998,.321,1.418,.068);
   rod(hoop,green,[0,.18,0],[0,2.803,.732],.116,.094,10);
   rod(hoop,green,[0,2.803,.732],[0,3.45,2.297],.085,.076,10);
   box(hoop,0xf3f0da,0,3.484,2.308,1.859,1.105,.068);
   for(const d of [-1,1]){
    box(hoop,0xac3827,d*.313,3.293,2.348,.041,.476,.012);
    box(hoop,0xac3827,0,3.293+d*.223,2.35,.659,.041,.013)
   }
   const rim=ring(hoop,0xbc4323,0,3.052,2.568,.236,.026,23);rim.rotation.x=PI*.5;
   for(let k=0;k<11;k++){
    const t=k/11*TAU;rod(hoop,0xecece5,[.227*Math.cos(t),3.052,2.57+.227*Math.sin(t)],[.166*Math.cos(t+.8),2.751,2.57+.166*Math.sin(t+.8)],.007,.006,4)
   }
 }
 bake(court,false);fixed(court,false);
 return root
}
