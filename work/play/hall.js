import {T,group,loft,mesh,plane,box,rod,ball,ring,cyl,curve,surface,drawTexture,picture,grain,PI,TAU,v,bake,contact} from '../art.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {rand,clamp,lerp,smooth,mod} from '../run.js';
import {runner,gallery} from './actor.js';
import {prefect} from '../review/carp.js';
import {distance} from './motion.js';
import {sun} from '../review/light.js';
import {pbr,cover,wallTile,grime,cloth,block,concrete,iron,blackSteel,chrome,glass,lightMat,sampler} from '../review/materials.js';
import {stool,steam} from '../review/details.js';
import {tree,hedge} from '../review/grove.js';
import {fixed} from '../review/bounce.js';
function floor(sc,small){
 const terrazzo=cover('terrazzo',[6.8,15],0xffffff,.366,.635);
 terrazzo.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hallXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhallXY=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 hallXY;\n'+shader.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <map_fragment>',[
    '#include <map_fragment>',
    'float value=dot(diffuseColor.rgb, vec3(.31,.55,.14));',
    'diffuseColor.rgb=max(vec3(.033),(mix(diffuseColor.rgb,vec3(value),.793)-.198)*2.066+.18);',
    'float joint=min(abs(fract(hallXY.x*.7576)-.5),abs(fract(hallXY.z*.7576)-.5));',
    'diffuseColor.rgb*=.673+.327*smoothstep(.0005,.002+fwidth(joint)*.9,joint);'
    ].join('\n')).replace('#include <lights_fragment_end>',[
    '#include <lights_fragment_end>',
        // Project lateral window fill in world space. The shorter key shadow is from the steeper skylight.
    'float reach=5.733+hallXY.x,wHeight=reach*.9718,wSide=hallXY.z-.099*reach;',
    'float soft=.013+.0035*max(reach,0.);',
    'float bars=abs(fract((wSide+15.541)/1.213+.5)-.5)*1.213;',
    'float sill=smoothstep(.842,.93,wHeight)*(1.-smoothstep(4.399,4.53,wHeight));',
    'float rail=min(abs(wHeight-2.161),min(abs(wHeight-3.249),min(abs(wHeight-3.867),abs(wHeight-4.409))));',
    'float panel=smoothstep(.026,.103+soft,bars)*smoothstep(.039,.089+soft,rail);',
    'float col=abs(fract((wSide+15.541)/4.852+.5)-.5)*4.852;',
    'float gate=smoothstep(.068,.143,col);',
    'float bright=sill*panel*gate;',
    'float rightReach=5.733-hallXY.x,rightHeight=rightReach*1.016,rightSide=hallXY.z-.384*rightReach;',
    'float rightBar=abs(fract((rightSide+15.541)/1.213+.5)-.5)*1.213;',
    'float rw=smoothstep(.81,.933,rightHeight)*(1.-smoothstep(4.329,4.52,rightHeight));',
    'rw*=smoothstep(.04,.095,rightBar)*smoothstep(.038,.077,min(abs(rightHeight-3.249),abs(rightHeight-2.161)));',
    'float keyMask=getShadowMask();',
    'float aisle=1.-smoothstep(2.217,3.948,abs(hallXY.x));',
    'float pool=.785+.21*sin(.738*hallXY.z-1.58*hallXY.x+.5)+.104*cos(1.127*hallXY.z+3.777*hallXY.x);',
    'vec3 wash=diffuseColor.rgb*vec3(1.124,1.047,.917);',
    'reflectedLight.directDiffuse*=mix(vec3(.362,.406,.474),vec3(.504,.547,.623)+vec3(.987,.988,1.014)*aisle,keyMask);',
    'reflectedLight.directDiffuse+=wash*keyMask*(.127+.401*aisle+(bright*3.423+rw*4.811)*pool);',
    'reflectedLight.indirectDiffuse*=.418+.312*keyMask;',
    'reflectedLight.indirectSpecular*=.522;'
    ].join('\n'))
 };
 const base=plane(sc,terrazzo,0,0,.5,15.4,32,0,-PI/2);
 base.receiveShadow=true;fixed(base);
 const mirror=new Reflector(new T.PlaneGeometry(15.3,31),{clipBias:.00016,textureWidth:small?416:1152,textureHeight:small?252:648,multisample:0});
 mirror.rotation.x=-PI/2;mirror.position.set(0,.001,39.25);mirror.scale.y=3.5;
 const m=mirror.material;m.transparent=true;m.depthWrite=false;mirror.renderOrder=-9;
 m.uniforms.speckle={value:sampler('terrazzo',6.22,15,false)};
 m.vertexShader='varying vec2 tileUv;\n'+m.vertexShader.replace('vUv =','tileUv=vec2(uv.x,3.5*uv.y-2.5);\n vUv =');
 m.fragmentShader=[
   'varying vec2 tileUv; varying vec4 vUv;',
   'uniform sampler2D speckle;uniform sampler2D tDiffuse;',
   'void main(){',
   'vec3 tex=texture2D(speckle,tileUv*vec2(6.8,15.)).rgb;',
   'vec2 p=vUv.xy/vUv.w;',
   'float blur=.00391+.0109*(1.-smoothstep(.015,.34,p.y));',
   'vec2 scatter=(tex.rg-vec2(.224,.182))*blur*2.768;',
   'vec3 total=vec3(0.);float weight=0.;',
   'for(int k=0;k<16;k++){float f=float(k)*.0625;vec2 unit=vec2(.519*cos(111.59*f),1.284*sin(111.59*f));float wt=1.-.63*f;',
   'vec2 q=p+blur*unit*sqrt(f)+scatter;total+=wt*texture2D(tDiffuse,q).rgb;weight+=wt;}',
   'float distanceBlur=smoothstep(2.537,7.814,abs(vUv.w));',
   'float strength=.051+.164*distanceBlur;',
   'vec3 mirrorL=min(total/weight,vec3(1.012+2.159*distanceBlur));',
   'gl_FragColor=vec4(mirrorL,clamp(strength+.19*(tex.r-.218),.024,.374));',
   '#include <tonemapping_fragment>',
   '#include <colorspace_fragment>',
   '}'
 ].join('\n');
 sc.add(mirror);return {mirror,base}
}
// Scratches, intertwined wipe marks and faint water spots follow each metal panel.
function brushed(color,polish,reflectance){
 const map=drawTexture('brushed hall steel',768,512,(c,w,h)=>{
   const r=rand(958);
   c.fillStyle='#e5e3e1';c.fillRect(0,0,w,h);
   for(let i=0;i<2400;i++){
     c.fillStyle=i%3?'#72655514':'#ffffff50';
     c.fillRect(r()*w-104,r()*h,18+536*r(),.19+.631*r())
   }
   for(let i=0;i<376;i++){
     const x=r()*w,y=r()*h,a=2+107*r()**4,d=c.createRadialGradient(x,y,0,x,y,a);
     d.addColorStop(0,i%4?'#6a463427':'#ffffff92');d.addColorStop(1,'#d9c89d00');
     c.fillStyle=d;c.fillRect(x-a,y-a,2*a,2*a)
   }
   for(let i=0;i<114;i++){
     const x=r()*w,y=r()*h,r0=7+195*r(),a=r()*6.283;
     c.strokeStyle=i%2?'#c8b09560':'#ffffff60';c.lineWidth=.12+r()*.46;
     c.beginPath();c.arc(x,y,r0,a,a+.132+r()*.671);c.stroke()
   }
   grain(c,w,h,28,8831)
 },true);
 return pbr(color,polish,.854,{map,roughnessMap:map,bumpMap:map,bumpScale:.00036,envMapIntensity:reflectance})
}
function tables(sc,crowd,aisle=false){
 const steel=brushed(0xbab8b0,.24,.86),under=brushed(0x605855,.354,.689),joints=blackSteel(),plastic=pbr(0x0f4395,.238,.217);
 const base=group(),sink=pbr(0x7a8180,.267,.827);
 box(base,steel,0,.785,0,.767,.058,1.786,.021,2);
 box(base,under,0,.738,0,.649,.062,1.637,.014);
 box(base,sink,0,.815,0,.733,.009,1.744,.003);
 for(const s of [-1,1]){
  const z=s*.561;
  box(base,under,0,.432,z,.076,.66,.072,.006);
  box(base,steel,-.202,.121,z,1.177,.069,.068,.005);
  box(base,joints,.331,.052,z,.09,.102,.074);
  for(let k of [-1]){
   box(base,joints,k*.717,.052,z,.091,.102,.074);
   cyl(base,steel,k*.717,.249,z,.032,.033,.335,14);
   cyl(base,plastic,k*.717,.458,z,.181,.178,.058,30);
   cyl(base,under,k*.717,.417,z,.117,.146,.021,18);
   cyl(base,plastic,k*.717,.489,z,.167,.173,.012,31)
  }
 }
 bake(base);fixed(base);
 const r=rand(5614);
 let count=0;
 for(let s of [-1,1])for(let row=0;row<1;row++){
  const x=s*(3.928+row*2.437);
  for(let j=0;j<(aisle===2?5:8);j++){
    const z=aisle===2?4.32+2.426*j:aisle?8.479-2.426*j:1.896-2.328*j;
    const u=base.clone();u.position.set(x,0,z);u.scale.y=1.549;u.rotation.y=s<0?PI:0;sc.add(u);
    for(let k of [-1,1]){
      contact(sc,x,z+k*.561,2.19,.618,.63,.006);
      contact(sc,x-s*.717,z+k*.561,.476,.276,.846,.007)
    }
    if(!aisle&&row===0&&j<5&&j>=1){
      const second=s>0&&j===2;
      const posX=x+s*(s<0?.814:second?1.125:j===1?.821:.839);
      const posZ=(s<0?[0,-3.498,-4.667,-8.79,-10.419]:[0,-3.711,-4.845,-8.88,-10.596])[j];
      const size=(j<3?1.064:1.038)+.061*r();
      crowd.add(posX,.766,posZ,-s*((j%2?1.235:1.303)+r()*.163)+(second?.187:0),size*(second?.961:1),++count);
      contact(sc,posX,posZ,.938,.698,.618,.772);
      // The far side of each table has a long shared bench.
      const seat=group(sc,posX,0,posZ);
      box(seat,plastic,0,.737,0,.719,.057,1.085,.024,2);
      box(seat,steel,0,.695,0,.489,.043,1.071);
      for(const e of [-1,1]){
         cyl(seat,steel,0,.361,e*.432,.036,.036,.662,12);
         box(seat,joints,0,.035,e*.432,.397,.07,.097)
      }
      bake(seat);fixed(seat);
      contact(sc,posX,posZ,.897,1.409,.553,.009)
    }
    if(r()>.14){
      const tray=group(sc,x+r()*.106,1.291,z+r()-.548);
      tray.rotation.y=.41*(r()-.5);
      box(tray,under,0,0,0,.311,.029,.47,.014,1);
      cyl(tray,pbr(0xece8db,.34),.025,.064,.089,.086,.052,.078,18);
      for(let k=0;k<2;k++)rod(tray,0x957349,[-.122,.022,.143-k*.018],[.071,.033,.177-k*.018],.0046,.0035);
      bake(tray,false);fixed(tray,false)
    }
  }
 }
}
function hallLights(sc,aisle=false){
 const wiring=group(sc,0,.263,0),shade=pbr(0xd4cfc4,.592,.15);
 const tube=lightMat(0xfffdf5);tube.color.setRGB(5.38,5.64,6.18);
 const moving=[];
 for(let j=-1;j<(aisle?4:6);j++){
  for(let i=-1;i<=1;i++){
   const x=4.056*i-.582,z=aisle?3.8816*(1-j):-j*3.98-2.839;
   box(wiring,shade,x,4.083,z,1.257,.092,.193);
   for(let s of [-1,1]){
     rod(wiring,tube,[x-.57,4.029,z+s*.051],[x+.57,4.029,z+s*.051],.023,.023,12);
     rod(wiring,0x665b47,[x+.449*s,4.109,z],[x+.449*s,4.799,z],.007,.007,4)
   }
  }
 }
 const green=pbr(0x32563f,.402,.36);
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){
   const x=(s<0?(i===1?-4.203:-2.651):4.364),z=aisle?8.538-i*4.852:-5.819-i*4.931;
   cyl(wiring,green,x,4.27,z,.019,.016,1.02,9);
   cyl(wiring,green,x,3.792,z,.073,.126,.192,16);
   cyl(wiring,green,x,3.661,z,.106,.091,.132,16);
   cyl(wiring,green,x,3.616,z,.143,.124,.061,28);
   cyl(wiring,0x99927c,x,3.603,z,.145,.144,.008,28);
   cyl(wiring,green,x,3.576,z,.104,.061,.045,24);
   const spin=group(sc,x,3.943,z);
   for(let j=0;j<3;j++){
    const a=group(spin);a.rotation.y=TAU*j/3;
    const end=box(a,green,.464,0,0,.832,.018,.14,.007,2);end.rotation.set(.186,.092,.016);
   }
   bake(spin,false);moving.push(spin)
  }
 }
 bake(wiring,false);fixed(wiring,false);
 return t=>moving.forEach((m,i)=>m.rotation.y=t*(1.729+i*.264)+i*1.277)
}
function counters(sc,porcelain,basePlaster){
 const wall=group(sc),steel=brushed(0xabaaa8,.329,.726),rim=brushed(0xe2ddd6,.249,.973),dark=pbr(0x484644,.528,.443);
 const glass=pbr(0x3b4548,.22,.705,{envMapIntensity:.428});
 const strip=lightMat(0xfbe9b6);strip.color.setRGB(1.97,1.841,1.412);
 const R=rand(7183);
 block(wall,basePlaster,0,2.42,-15.37,14.84,4.85,.203,2.933);
 block(wall,porcelain,0,1.437,-15.225,14.83,2.886,.102,2.527);
 box(wall,dark,0,3.714,-14.481,14.86,2.209,1.513);
 for(let k=-3;k<=3;k++){
   const x=1.961*k,z=-12.59;
   box(wall,steel,x,.592,z-.197,1.951,1.13,1.279);
   for(let q of [-1,1]){
    const u=x+.472*q;
    box(wall,rim,u,.564,z+.461,.922,.957,.055);
    box(wall,steel,u,.553,z+.495,.89,.928,.028);
    box(wall,dark,u,.942,z+.53,.208,.023,.042);
    box(wall,dark,x,.551,z+.537,.016,.937,.021)
   }
   box(wall,dark,x,.076,z+.474,1.964,.142,.159);
   box(wall,rim,x,1.142,z,1.956,.076,1.32,.016,1);
   box(wall,steel,x,1.732,z-.269,1.953,.069,.637);
   box(wall,steel,x-.951,1.912,z+.047,.049,1.639,.048);
   box(wall,glass,x,2.694,z-1.459,1.945,1.642,.081);
   box(wall,rim,x,2.493,z,1.927,.08,.109);
   box(wall,rim,x,1.844,z,1.974,.052,.079);
   for(let j=0;j<5;j++){
    const m=x+(j-2)*.358;
    for(let level=0;level<2;level++){
     if(R()<.148)continue;
     const y=level?1.853:1.238,t=R()*.22;
     const pz=z+(level?-.234:.268);
     cyl(wall,steel,m,y,pz,.168,.139,.118,15);
     cyl(wall,rim,m,y+.063,pz,.172,.169,.019,15);
     const c=[0xb06921,0xdfb661,0x8a5737,0xf7efdb,0x868d44,0xcb5816,0xdbd2b3][~~(R()*7)];
     for(let i=0;i<3;i++){
      ball(wall,c,m+(R()-.5)*.113,y+.024+.041*i,pz,.127-i*.02,(.063+t*.15)*(.8+R()*.4),.12,9)
     }
    }
    if(j%2===0){
     const u=m+R()*.16;
     cyl(wall,steel,u,1.506,z-2.133,.143,.151,.206+R()*.182,11);
     cyl(wall,0xb99e78,u,1.165,z-2.212,.167,.126,.151,12)
    }
   }
   // Back-of-house silhouettes are behind the hot line and the food pans.
   if(k!==0 && k!==-3 && k!==2){
      const cook=group(wall,x+(k<0?.184:-.315),0,z-1.047);
      cook.rotation.y=.971*Math.sin(k*2.141);
      const jacket=pbr(0xf0f2ed,.731,.01,{emissive:0x414852}),apron=pbr(0x757c72,.879);
      const skin=pbr(k===3?0xab7355:0xb78364,.64),mask=pbr(0xc1d4cf,.81,0,{emissive:0x394a48});
      loft(cook,jacket,[[.753,.236,.153,0],[1.351,.219,.136],[1.642,.247,.137,.021],[1.728,.259,.111,.06],[1.809,.097,.088,.071]],17,2);
      for(const sign of [-1,1]){
        rod(cook,jacket,[sign*.206,1.662,.037],[sign*.318,1.358,.172],.096,.075,10);
        rod(cook,skin,[sign*.318,1.358,.172],[sign*.207,1.351,.365],.067,.039,11);
      }
      box(cook,apron,0,1.354,.149,.331,.476,.043,.014);
      cyl(cook,skin,0,1.819,.056,.073,.089,.22,11);
      const cap=group(cook,0,2.012+.043*Math.cos(k*2.4),.096);
      cap.rotation.set(.11+.231*Math.sin(k),.39*Math.sin(k*2),-.059*k);
      ball(cap,skin,0,0,0,.117,.156,.138,16);
      ball(cap,0x29241d,0,.035,-.039,.124,.132,.126,14);
      ball(cap,mask,0,-.055,.074,.121,.083,.088,14);
      loft(cap,jacket,[[.041,.127,.144],[.092,.145,.166],[.205,.126,.143,-.026],[.222,.102,.133,-.024],[.226,.001,.002]],17,2);
      ball(cap,jacket,0,.035,.135,.123,.014,.099,12)
   }
   box(wall,steel,x,2.717,z-.675,1.949,.102,1.445);
   const hood=box(wall,steel,x,3.176,z-.578,1.945,.879,.143);hood.rotation.x=-.718;
   box(wall,rim,x,2.804,z-.056,1.949,.244,.444);
   box(wall,strip,x,2.676,z-.213,1.402,.021,.143);
   for(let j=0;j<3;j++){
     const u=x+(j-1)*.65;
     box(wall,steel,u,3.809,z-1.285,.649,1.71,.861);
     box(wall,dark,u,4.294,z-.812,.541,.528,.019);
     for(let i=0;i<7;i++)box(wall,rim,u,4.068+.072*i,z-.781,.531,.018,.013)
   }
   box(wall,steel,x,1.047,z-1.966,1.953,.763,.821);
   for(let i=0;i<3;i++){
    const u=x-.533+i*.516;
    cyl(wall,dark,u,1.393,z-1.832,.137,.124,.361,18);
    cyl(wall,rim,u,1.583,z-1.832,.139,.138,.021,18)
   }
 }
 bake(wall);wall.scale.y=1.254;fixed(wall);
}
function schoolWindows(sc,walls){
 const print=drawTexture('dining etiquette',336,422,(c,w,h)=>{
   const r=rand(8994);c.fillStyle='#e1dece';c.fillRect(0,0,w,h);
   c.fillStyle='#397d72';c.fillRect(0,0,w,46);
   c.fillStyle='#fff9db';c.textAlign='center';c.font='800 25px Field';c.fillText('文明就餐',168,32);
   c.fillStyle='#b64e32';c.font='900 42px Field';c.fillText('光盘行动',168,104);
   c.fillStyle='#397569';c.beginPath();c.arc(168,196,67,0,TAU);c.fill();
   c.fillStyle='#faf4df';c.beginPath();c.arc(168,196,53,0,TAU);c.fill();
   c.fillStyle='#b58a51';c.fillRect(73,142,7,112);c.fillRect(86,142,6,112);
   c.fillStyle='#54493f';c.font='700 21px Field';c.fillText('珍惜粮食   按需取餐',168,303);
   for(let j=0;j<5;j++)for(let i=0;i<19;i++)c.fillRect(42+13*i,327+j*11,5+r()*6,4);
   c.fillStyle='#598073';c.fillRect(0,h-18,w,18);grain(c,w,h,33,778)
 });
 const plaque=pbr(0xffffff,.496,.012,{map:print});
 const trim=pbr(0x6c6455,.286,.722);
 for(const [x,z] of [[-3.242,-3.962],[5.338,-3.962],[-5.338,-7.932],[5.338,-7.932]]){
    const sign=group(walls,x-Math.sign(x)*.318,1.748,z+.02);sign.rotation.y=-Math.sign(x)*PI/2;
    box(sign,trim,0,0,0,.411,.541,.026);
    plane(sign,plaque,0,0,.015,.383,.511)
 }
 const film=drawTexture('glass streaks',512,640,(c,w,h)=>{
   const r=rand(31961);c.fillStyle='#d3e7ef';c.fillRect(0,0,w,h);
   for(let i=0;i<13;i++)c.fillStyle='#fffef48c',c.fillRect(r()*w,r()*h,r()*42,h*.82);
   for(let k=0;k<760;k++){
     c.fillStyle=r()>.26?'#45433955':'#fafefc86';c.fillRect(r()*w,r()*h,.1+r()*1.5,r()*91)
   }grain(c,w,h,74)
 },true);
 const tint=new T.MeshBasicMaterial({map:sampler(film,24,2.5),color:0xe6f5ff,transparent:true,opacity:.212,depthWrite:false});
 const mull=pbr(0x343639,.412,.613),rubber=pbr(0x393834,.72);
 for(const s of [-1,1]){
   plane(sc,tint,s*5.754,2.688,0,31.44,3.544,-s*PI/2);
   for(let j=0;j<26;j++){
     const z=-15.541+1.213*j;
     box(walls,mull,s*5.667,2.668,z+.025,.044,3.48,.032);
     box(walls,rubber,s*5.671,2.668,z-.026,.024,3.492,.019);
     if(!(j%2))box(walls,mull,s*5.68,1.544,z+.577,.052,1.241,.041);
     for(const y of [1.012,2.193,3.239,3.865]){
       box(walls,mull,s*5.676,y,z+.602,.029,.026,1.205)
     }
   }
 }
}
function room(sc){
 const R=rand(466),porcelain=wallTile('jade').clone();porcelain.color.multiplyScalar(1.846);
 const ceiling=group(sc),walls=group(sc),grimes=group(sc);
 const metal=pbr(0x625f58,.394,.416),bar=iron(),basePlaster=cover('plaster',1,0xe0e0df,.93,.089);
 basePlaster.color.setRGB(1.,1.018,1.092);
 basePlaster.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat chips=smoothstep(.24,.453,diffuseColor.g); diffuseColor.rgb=mix(vec3(.373,.302,.227),vec3(.79,.775,.741),chips)*(.86+.19*diffuseColor.g);')
 };
 const ceilingTex=drawTexture('ceiling',768,768,(c,w,h)=>{
  c.fillStyle='#716860';c.fillRect(0,0,w,h);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   c.fillStyle='rgb('+[206,202,191].map(n=>Math.round(n+13*R())).join(',')+')';
   c.fillRect(192*i+1,192*j+1,188.9,188.9);
   c.fillStyle='#fffdf280';c.fillRect(192*i+1,192*j+1,188.7,1.02)
  }
  grain(c,w,h,16,546)
 },true);
 const cMat=pbr(0xffffff,.828,0,{map:sampler(ceilingTex,6,12)});
 cMat.emissive.setRGB(.327,.299,.283);cMat.emissiveMap=ceilingTex;const top=plane(ceiling,cMat,0,4.854,.5,15.5,32,0,PI/2);top.material.shadowSide=T.DoubleSide;
 for(let j=0;j<7;j++){
  const z=3.978-j*3.97;
  box(ceiling,0xcac9c3,0,4.735,z,15.68,.203,.241);
  for(let s of [-1,1]){
   const x=s*(j<2?5.366:s===-1?(j===2?3.242:5.338):5.338);
   block(walls,basePlaster,x,2.427,z,.591,4.854,.612,2.44);
   block(walls,porcelain,x,1.086,z,.612,2.167,.63,2.369);
   box(walls,0x818b77,x,2.188,z,.63,.062,.642);
   box(walls,0x554b3d,x,.087,z,.644,.171,.652);
   box(walls,0xc5c4b4,x,4.625,z,.749,.35,.747);
   contact(sc,x,z,1.589,1.893,.821,.01);
   grime(grimes,x,2.077,z+.317,.59,.185,0,.505)
  }
 }
 for(let s of [-1,1]){
  const x=s*5.733;
  block(walls,porcelain,x,.395,.04,.208,.815,32,1.799);
  block(walls,basePlaster,x,4.689,.04,.227,.373,32,2);
  box(walls,0xa29582,x,.832,0,.37,.084,32);
  const n=27;
  for(let j=0;j<n;j++){
    const z=-15.541+j*1.213;
    box(walls,bar,x,2.65,z,.087,3.732,.059);
    if(j%4===0)block(walls,basePlaster,x,2.14,z,.198,5.421,.132,1.82);
    for(let y of [.949,2.161,3.249,4.409]){
      box(walls,bar,x,y,z+.606,.069,.053,1.225)
    }
    if(s===1&&j%4===0)box(walls,0x697876,x,2.361,z+.607,.051,2.88,1.184);
  }
 }
 schoolWindows(sc,walls);
 bake(ceiling,false);bake(walls,false);fixed(ceiling);fixed(walls);
 counters(sc,porcelain,basePlaster);
 cloth(sc,'文明就餐',1.037,3.748,-6.961,6.872,.911,.083);
 for(const s of [-1,1]){

   for(let k=0;k<5;k++){
    const a=tree(sc,s*(8.2+1.117*R()),1.74-k*3.931,33+5*s+9*k,.709+R()*.153,s,.264);
    a.position.y=-1.796+.888*R();
    a.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;if(o.material.vertexColors){o.material=o.material.clone();o.material.emissive.set(0xacaa8a)}}})
   }
 }
 const fog=Array.from({length:23},(_,i)=>steam(sc,(i%4-1.5)*1.96-.111,1.253,-11.82-R()*.057,.736+R()*.518,1.123+R()*.548,R()));
 for(let i=0;i<6;i++)fog.push(steam(sc,-1.053+.229*Math.sin(1.93*i),2.394,-11.505,.668+R()*.344,1.136+R()*.216,i*.177));
 return t=>fog.forEach(f=>f(t))
}

function accident(sc){
 const g=group(sc);
 const steel=brushed(0xe3dbd1,.328,1.184),darkSteel=brushed(0xc8bfb7,.388,1.129);
 const rim=pbr(0xf7f3f0,.176,.857,{envMapIntensity:1.597});
 const corners=(width,height,r,x,y)=>{
   const pts=[];
   for(let i=0;i<4;i++){
     const ax=x+(i===1||i===2?-1:1)*(width/2-r),ay=y+(i<2?1:-1)*(height/2-r);
     for(let j=0;j<=11;j++){
       const u=(i+j/11)*PI/2;pts.push(new T.Vector2(ax+r*Math.cos(u),ay+r*Math.sin(u)))
     }
   }return pts
 };
 const frame=new T.Shape(corners(.521,.367,.045,0,0));
 const slots=[[-.129,.083,.219,.139],[-.129,-.076,.219,.155],[.118,.0,.226,.313]];
 for(const [x,y,w,h] of slots){
   frame.holes.push(new T.Path(corners(w,h,.029,x,y).reverse()));
   const profile=[[.001,.004],[.005,.003],[.013,-.002],[.021,-.014],[.028,-.043],[.034,-.048],[.04,-.051],[.056,-.053]];
   const points=profile.map(([d,z])=>corners(w-d,h-d,.029-.17*d,x,y));
   const basin=surface(48,profile.length-1,(u,t)=>{
     const j=Math.round(t*(profile.length-1)),q=points[j][Math.round(48*u)%48];
     return [q.x,q.y,profile[j][1]]
   });
   const metal=mesh(g,basin,steel);metal.material.side=T.DoubleSide;
   const base=new T.Shape(points[points.length-1]);
   mesh(g,new T.ExtrudeGeometry(base,{depth:.002,bevelEnabled:false}),darkSteel,0,0,-.055);
 }
 mesh(g,new T.ExtrudeGeometry(frame,{depth:.004,bevelEnabled:false}),steel);
 const lip=corners(.51,.356,.044,0,0).map(q=>[q.x,q.y,.003]);
 curve(g,rim,lip.concat([lip[0]]),.005,7,121);bake(g);
 const verts=[];
 for(const o of g.children){
  const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i+=2)verts.push(v(p.getX(i),p.getY(i),p.getZ(i)).multiplyScalar(.899));
 }
 g.scale.setScalar(.899);
 const support=new T.Vector3(),down=v(0,-1,0);
 function step(t){
   const u=clamp(t,-.277,1.36),tc=clamp(u,0,.612);
   const xy=u<0?u:tc-.75*tc*tc;
   const fall=smooth((u-.089)/.48);
   g.rotation.set(lerp(.167-2.299*u,-PI/2,fall),lerp(.852+u*1.644,.064,fall),-.965+1.253*xy,'YXZ');
   support.copy(down).applyQuaternion(g.quaternion.clone().invert());
   let floor=0;for(let i=0;i<verts.length;i++)floor=Math.max(floor,support.dot(verts[i]));
   const impact=Math.max(0,u-.383);
   const dip=.919+.065*u-4.79*u*u;
   const bounce=Math.max(0,impact*(1.338-6.05*impact));
   const lift=Math.max(floor+.0036+bounce,dip);
   g.position.set(-1.453+xy*.845,lift,.907+xy*1.644);
   return lift
 }
 const random=rand(161),rice=[];
 const grainMat=pbr(0xfff7e8,.537,0,{emissive:0x534434});
 const count=252;
 const grains=new T.InstancedMesh(new T.SphereGeometry(1,7,6),grainMat,count);
 const stem=new T.Object3D();grains.frustumCulled=false;sc.add(grains);
 for(let i=0;i<count;i++){
   const a=random()*TAU,r=Math.sqrt(random());
   const local=v(.106+.081*r*Math.cos(a),-.079+.06*r*Math.sin(a),-.018+.053*(1.-r*r)+random()*.023).multiplyScalar(.899);
   const start=i<77?-.242+.142*random():.017+random()*.168;
   step(start);const place=local.clone().applyQuaternion(g.quaternion).add(g.position);
   const type=random(),velocity=v(.772+random()*2.218,.377+3.091*random()-.244*(i%2),.592+random()*1.814);
   const tf=(velocity.y+Math.sqrt(velocity.y**2+19.62*Math.max(0,place.y-.007)))/9.81;
   rice.push({local,start,place,velocity,tf,type});
 }
 const seat=stool(sc,-1.604,.001,.494,1.089,1.044);
 fixed(seat,false);
 const shadow=contact(sc,0,0,.901,.577,.47,.009);shadow.material=shadow.material.clone();
 return t=>{
   const h=step(t);
   shadow.position.set(g.position.x,.007,g.position.z);shadow.material.opacity=.682*Math.exp(-h*4.33);
   for(let i=0;i<count;i++){
    const {start,type,place,velocity,tf,local}=rice[i];
    const age=t-start,tail=clamp(age-tf,0,.198);
    const tau=clamp(age,0,tf)+tail*.326*(1.-2.52*tail);
    if(age<=0)stem.position.copy(local).applyQuaternion(g.quaternion).add(g.position);
    else{
     stem.position.copy(place).addScaledVector(velocity,tau);
     stem.position.y=age<tf?place.y+velocity.y*age-4.905*age*age:.0064+tail*(.991-5.005*tail);
    }
    stem.rotation.set(4.41*type+12.15*tau,i*.53+5.43*tau,8*type+tau*9.2);
    stem.scale.set(.0132,.0069,.0074);stem.updateMatrix();grains.setMatrixAt(i,stem.matrix)
   }
   grains.instanceMatrix.needsUpdate=true
 }
}
export function hall(sc,small,setCam){
 sc.background=new T.Color().setRGB(2.67,2.883,3.312);sc.fog=new T.FogExp2(0xe0e0d9,.0148);sc.environmentIntensity=.572;
 const key=sun(sc,[-6.667,9.889,-2.197],[0,0,-1.537],4.29,0xffefdc,20,small?2048:4096,.0046);key.shadow.radius=1.263;
 sc.add(new T.HemisphereLight(0xdfedff,0xffe1c1,.451));
 const bounce=new T.DirectionalLight(0xfff7f2,.67);bounce.position.set(2.907,5,2.65);sc.add(bounce);
 const edge=new T.DirectionalLight(0xdaebff,1.217);edge.position.set(-5.916,2.86,-6.773);sc.add(edge);
 const crowd=gallery(sc),avatar=runner(sc),carp=prefect(sc);
 const {mirror,base}=floor(sc,small);
 const steam=room(sc),fan=hallLights(sc);
 tables(sc,crowd);
 const action=accident(sc);
 function draw(t){
   const tm=t+.288;const z=distance(tm)-distance(.288);
   avatar.g.position.set(-.703,.0001,z);avatar.g.rotation.y=0;avatar.pose(tm,{relax:.316});
   carp.g.position.set(1.421,0,z-1.918);carp.g.scale.setScalar(1.);carp.pose(t,z);
   steam(t);crowd.update(t);fan(t);action(t);
   setCam([0,1.085,3.431+z],[-.232,.824,-7+z],41.91)
 }
 return {sc,avatar,draw,carp,crowd,mirror,base,stone:base.material,key,steam,fan,action}
}

export const SPAN=19.408, CENTER=16.5+SPAN*.5;
export function aisle(stage){
 const sc=group(),g=group(sc);
 const floorMat=stage.stone;
 const ground=plane(g,floorMat,0,0,0,15.4,SPAN+.003,0,-PI/2);
 // Start on the same terrazzo texel as the first room.
 ground.geometry=ground.geometry.clone();
 const uv=ground.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setY(j,(uv.getY(j)-1)*SPAN/32);
 ground.receiveShadow=true;
 const ceramic=wallTile('jade').clone();ceramic.color.multiplyScalar(1.846);
 const plaster=cover('plaster',1,0xe0e0df,.93,.089),bar=iron();
 const cMap=drawTexture('ceiling',768,768,()=>{},true);
 const cMat=pbr(0xffffff,.828,0,{map:sampler(cMap,6,12*SPAN/32)});
 cMat.emissive.setRGB(.327,.299,.283);cMat.emissiveMap=cMat.map;
 const ceil=plane(g,cMat,0,4.854,0,15.5,SPAN+.006,0,PI/2);
 ceil.material.shadowSide=T.DoubleSide;
 const mull=pbr(0x343639,.412,.613),rubber=pbr(0x393834,.72);
 const tint=new T.MeshBasicMaterial({map:sampler(drawTexture('glass streaks',512,640,()=>{},true),15,2.5),color:0xe6f5ff,transparent:true,opacity:.212,depthWrite:false});
 for(let s of [-1,1]){
   const x=s*5.733;
   block(g,ceramic,x,.395,-.46,.208,.815,SPAN,1.799);
   block(g,plaster,x,4.689,-.46,.227,.373,SPAN,2);
   box(g,0xa29582,x,.832,-.46,.37,.084,SPAN);
   plane(g,tint,s*5.754,2.688,-.78,SPAN,3.544,-s*PI/2);
   for(let j=0;j<16;j++){
      const z=-15.541+1.213*(26+j)-CENTER;
      box(g,bar,x,2.65,z,.087,3.732,.059);
      if((j+2)%4===0)block(g,plaster,x,2.14,z,.198,5.421,.132,1.82);
      for(let y of [.949,2.161,3.249,4.409])box(g,bar,x,y,z+.606,.069,.053,1.225);
      box(g,mull,s*5.667,2.668,z+.025,.044,3.48,.032);
      box(g,rubber,s*5.671,2.668,z-.026,.024,3.492,.019);
      if(j%2===0)box(g,mull,s*5.68,1.544,z+.577,.052,1.241,.041);
      for(let y of [1.012,2.193,3.239,3.865])box(g,mull,s*5.676,y,z+.602,.029,.026,1.205);
   }
 }
 bake(g,false);fixed(g);
 for(let j=0;j<4;j++){
   const z=4.852*(j-1.886);
   pillar(sc,z,plaster,ceramic)
 }
 const seats=group(sc);tables(seats,null,1);seats.name='seats';
 const fan=hallLights(sc,true);
 sc.name='dining';
 return {sc,fan}
}
function pillar(sc,z,plaster,ceramic){
 const g=group(sc);
 box(g,0xcac9c3,0,4.735,z,15.68,.203,.241);
 for(const s of [-1,1]){
    const x=s*5.338;
    block(g,plaster,x,2.427,z,.591,4.854,.612,2.44);
    block(g,ceramic,x,1.086,z,.612,2.167,.63,2.369);
    box(g,0x818b77,x,2.188,z,.63,.062,.642);
    box(g,0x554b3d,x,.087,z,.644,.171,.652);
    box(g,0xc5c4b4,x,4.625,z,.749,.35,.747);
    contact(sc,x,z,1.589,1.893,.821,.01);
    grime(sc,x,2.077,z-.317,.59,.185,PI,.505);
 }
 bake(g,false);fixed(g);
}
export function vestibule(sc){
 const ceramic=wallTile('jade').clone();ceramic.color.multiplyScalar(1.846);
 const plaster=cover('plaster',1,0xe0e0df,.93,.089);
 const row=group(sc);tables(row,null,2);bake(row);
 for(const m of row.children)if(m.material.transparent)m.renderOrder=1;
 for(let j=0;j<2;j++)pillar(sc,8.21+4.852*j,plaster,ceramic);
 const run=group(sc,0,0,10.04);
 for(let j=0;j<3;j++)for(let x of [-4.63,-.57,3.47]){
   let z=(j-1)*3.86;
   box(run,0xceccbf,x,4.344,z,1.257,.092,.193);
   for(const s of [-1,1]){
     rod(run,lightMat(0xfffdf5),[x-.57,4.288,z+s*.051],[x+.57,4.288,z+s*.051],.023,.023,12);
     rod(run,0x665b47,[x+.449*s,4.375,z],[x+.449*s,4.813,z],.007,.007,4)
   }
 }
 bake(run,false)
}
export function exitHall(sc){
 const g=group(sc,0,0,81.413);g.rotation.y=PI;
 const edge=pbr(0x274145,.452,.228),glass=pbr(0x659594,.235,.554),jade=wallTile('jade').clone();jade.color.multiplyScalar(1.89);
 const painted=cover('plaster',1,0xe0e0df,.93,.089);
 block(g,painted,0,4.049,0,12.22,1.756,.372,2.17);
 const view=group(g);
 for(let s of [-1,1]){
   block(g,painted,s*4.784,1.631,0,2.99,3.262,.365,1.822);
   block(g,jade,s*4.774,.903,.105,2.96,1.806,.21,2.143);
   for(let i=0;i<3;i++)box(g,edge,s*(1.23+i*1.03),1.586,.06,.081,3.172,.134);
   box(g,glass,s*2.269,1.517,0,2.012,2.962,.058);
   for(let k=0;k<3;k++)box(g,edge,s*2.269,.235+k*1.179,.083,2.117,.073,.122);
   const wing=group(g,s*1.204,0,.023);wing.rotation.y=s*1.467;
   for(const dx of [-1.09,0])box(wing,edge,s*dx,1.317,0,.062,2.634,.094);
   for(let y of [.123,1.119,2.591])box(wing,edge,s*-.546,y,0,1.101,.084,.105);
   box(wing,glass,-s*.545,1.36,-.016,1.067,2.464,.095);
   box(wing,0xd9d6bc,-s*.935,1.16,.095,.037,.489,.043);
 }
 for(let y of [2.655,3.16])box(g,edge,0,y,.092,6.637,.089,.175);
 const mark=drawTexture('exit lamp',512,137,(c,w,h)=>{
   c.fillStyle='#137a54';c.fillRect(0,0,w,h);c.strokeStyle='#d4efbd';c.lineWidth=5;c.strokeRect(9,9,w-18,h-18);
   c.fillStyle='#efffce';c.font='900 76px Field';c.textAlign='center';c.fillText('安全出口  ↑',w*.5,h*.717)
 });
 plane(g,new T.MeshBasicMaterial({map:mark}),0,2.903,.197,1.414,.378);
 bake(g);
 const banner=cloth(sc,'文明就餐',0,3.743,80.704,7.339,.895,.111);banner.rotation.y=PI;
 for(let i=-3;i<=3;i++){
   const b=group(view,i*3.7,0,-15);
   box(b,0xdbd6c3,0,6,0,3.7,13,1);
   for(let j=0;j<4;j++)box(b,0x567476,0,1.71+j*3,.631,2.218,1.806,.268)
 }
 plane(view,cover('walk',[5,10]),0,-.004,-7.3,18,15,0,-PI/2);
 for(let s of [-1,1]){
   hedge(g,s*2.619,-6.34,6.776,27+12*s);
 }
 bake(view,false);g.add(view);view.children.forEach(o=>o.receiveShadow=false)
}
function hedgeFallback(view,s){
 const panel=pbr(0x657a43,.9,.03);
 for(let k=0;k<17;k++){
   const size=.43+.12*Math.sin(k*14.91);
   ball(view,panel,s*(1.964+.37*(k%3)),.364,-3.014-.427*k,size,.436,size,10)
 }
}
