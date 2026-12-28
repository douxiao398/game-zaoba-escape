import {T,group,mesh,plane,box,rod,ball,ring,loft,cyl,curve,surface,drawTexture,picture,grain,PI,TAU,v,bake,contact} from '../art.js';
import {rand,clamp,lerp,smooth} from '../run.js';
import {iron,chrome,blackSteel,pbr,cached,cover,block,concrete} from './materials.js';
import {binary} from './cast.js';
function stoolBody(){
 const meshData=binary('seat'),[n,total]=new Uint32Array(meshData,0,2);
 const pos=Float32Array.from(new Int16Array(meshData,8,n*3),p=>p/64700);
 const idx=new Uint16Array(meshData,8+n*6,total),occ=new Uint8Array(meshData,8+n*6+total*2,n);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(idx,1));
 g.setAttribute('room',new T.BufferAttribute(occ,1,true));g.computeVertexNormals();
 const map=drawTexture('seat marks',768,768,(c,w,h)=>{
   const r=rand(7349);c.fillStyle='#777777';c.fillRect(0,0,w,h);
   grain(c,w,h,56,881);
   for(let i=0;i<2580;i++){
     const x=r()*w,y=r()*h;
     const t=r()*6.28,s=r()**3*34+1;
     c.lineWidth=.41+2*r()**3;c.strokeStyle=r()>.377?'rgba(248,248,248,'+(.23+r()*.71)+')':'#1d1d1d94';
     c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(t)*s,y+Math.sin(t)*s);c.stroke()
   }
   for(let i=0;i<55;i++){
     const x=r()*w,y=r()*h;const size=17+r()*63,g=c.createRadialGradient(x,y,0,x,y,size);
     g.addColorStop(0,r()>.4?'#1818184e':'#bdbdbd37');g.addColorStop(1,'#77777700');c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)
   }
 },true,false);
 const red=pbr(0xa83325,.341,.036,{envMapIntensity:.961});
 red.onBeforeCompile=s=>{
   s.uniforms.patina={value:map};
   s.vertexShader='attribute float room;varying vec3 chairPoint;varying float openness;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchairPoint=position;openness=room;');
   s.fragmentShader='uniform sampler2D patina;varying vec3 chairPoint;varying float openness;\n'+s.fragmentShader.replace('#include <color_fragment>',[
    '#include <color_fragment>',
    'vec3 p=chairPoint; float scratch=texture2D(patina,vec2(p.x+.782*p.z,p.y+.844*p.z-.42*p.x)*1.792).r;',
    'float wear=1.-smoothstep(.002,.028,min(abs(p.y-.002),abs(p.y-.428)));',
    'float buff=smoothstep(.434,.827,scratch);',
    'float fade=.81+.223*smoothstep(.059,.326,p.y);',
    'diffuseColor.rgb*=fade*(.638+.819*scratch);',
    'diffuseColor.rgb+=vec3(.356,.314,.262)*(.743*buff*wear+.414*smoothstep(.648,.936,scratch));'
   ].join('\n')).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=wear*.163+(scratch-.471)*.24;')
    .replace('#include <opaque_fragment>','#ifdef OPAQUE\n outgoingLight*=openness*mix(.857,1.02,openness);\n#endif\n#include <opaque_fragment>')
 };
 return {g,red}
}
export function stool(parent,x,y,z,yaw=0,size=1){
 const frame=group(parent,x,y,z);frame.rotation.y=yaw;frame.scale.setScalar(size);
 const {g,red}=cached('moulded seat',stoolBody);
 const item=mesh(frame,g,red);item.rotation.z=PI/2+.107;
 const rot=item.rotation.z,a=g.attributes.position;
 let bottom=1;
 for(let i=0;i<a.count;i++)bottom=Math.min(bottom,a.getX(i)*Math.sin(rot)+a.getY(i)*Math.cos(rot));
 item.position.set(.209,-bottom,0);
 contact(frame,0,0,.933,.729,.58,.006);
 for(const x of [.174,-.207])contact(frame,x,0,.172,.634,.64,.005);
 return frame
}
const bicycles=[];
export function cycleModel(fine=true,variant=0){
 const key=(fine?3:0)+(variant%3);
 if(bicycles[key])return bicycles[key].clone();
 const p=group(),metal=chrome(),rubber=pbr(0x1d1e1d,.8),coat=pbr([0x676763,0x404246,0x533430][variant%3],.39,.49),seat=pbr(0x282421,.45);
 const spokes=pbr(0x938f81,.52,.67),rim=pbr(0x8f958c,.34,.66);
 const pivot=group(p,.38,.827,0),fork=group(pivot,-.38,-.827,0);
 pivot.rotation.y=fine?.276:[.026,.147,-.292][variant%3];
 for(const s of [-1,1]){
  const wheel=group(s===1?fork:p,s*.548,.339,0);
  ring(wheel,rubber,0,0,0,.307,.0285,fine?56:26,fine?10:5);
  ring(wheel,rim,0,0,0,.272,.009,fine?48:24,5);
  const count=fine?32:12;
  for(let i=0;i<count;i++){
    const a=i/count*TAU;
    rod(wheel,spokes,[0,0,i%2?-.026:.026],[.277*Math.cos(a),.277*Math.sin(a),0],.00195,.0016,3)
  }
  rod(wheel,metal,[0,0,-.068],[0,0,.068],.027,.027,10);
  for(let j of [-1,1])rod(wheel,coat,[0,0,j*.05],s===1?[-.166,.481,j*.026]:[.331,.454,j*.023],.013,.009,6);
  const mud=[];
  for(let j=0;j<=9;j++){
    const a=PI*(.103+.73*j/9)+(s<0?.277:-.35);
    mud.push([.349*Math.cos(a),.349*Math.sin(a),0])
  }
  curve(wheel,coat,mud,.015,6,15);
 }
 const pedal=[-.094,.298,0],top=[-.225,.795,0],hub=[-.548,.339,0],front=[.38,.827,0];
 for(const [a,b,r] of [[pedal,top,.021],[top,front,.019],[pedal,[.422,.711,0],.023],[hub,pedal,.015],[front,[.437,.664,0],.023]]){
    rod(a===front?fork:p,coat,a,b,r,r*.961,9)
 }
 rod(p,metal,top,[-.26,.923,0],.016);
 box(p,seat,-.245,.938,0,.227,.044,.171,.023,2);
 ball(p,seat,-.168,.949,0,.139,.031,.05,10);
 box(p,coat,-.61,.733,0,.394,.023,.143);
 for(let n of [-1,1]){
  rod(p,coat,[-.777,.72,n*.064],[-.552,.334,n*.059],.0061,.0061,4);
  rod(p,coat,[-.38,.721,n*.067],[-.223,.784,n*.029],.0067,.0067,4);
  rod(p,iron(),[-.095,.29,.052*n],[-.155-.11*n,.301-.076*n,.071*n],.0102);
  box(p,rubber,-.155-.11*n,.301-.076*n,.112*n,.08,.024,.108)
 }
 ring(p,rim,-.094,.298,.056,.094,.008,26,6);
 rod(p,rubber,[-.094,.392,.056],[-.557,.379,.05],.006,.005);
 rod(p,rubber,[-.094,.203,.056],[-.557,.299,.05],.005,.005);
 box(p,coat,-.296,.379,.06,.44,.029,.021);
 if(fine){
  rod(p,metal,[-.094,.298,.134],[-.094,.298,-.135],.022,.022,9);
  for(let t=0;t<5;t++){const ang=TAU*t/5;rod(p,coat,[-.094,.298,.056],[-.094+.091*Math.cos(ang),.298+.091*Math.sin(ang),.056],.012,.008,5)}
 }
 rod(fork,metal,front,[.319,1.035,0],.017);
 for(const s of [-1,1]){
  curve(fork,metal,[[.321,1.037,0],[.332,1.043,s*.113],[.313,1.093,s*.181],[.179,1.087,s*.263]],.012,6,8);
  rod(fork,rubber,[.254,1.09,s*.221],[.145,1.088,s*.282],.024,.024,7);
  if(fine)curve(fork,rubber,[[.261,1.068,s*.232],[.308,.997,s*.158],[.623,1.002,s*.191],[.558,.84,s*.202],[.402,.799,0]],.003,4,10)
 }
 if(fine){
  for(let s of [-1,1]){
   box(p,0xc8973c,-.154-.11*s,.319-.076*s,.119*s,.054,.009,.063);
   rod(fork,0x373833,[.249,1.09,s*.201],[.218,1.007,s*.239],.009,.009,4);
   rod(fork,metal,[.217,1.007,s*.237],[.104,.979,s*.261],.011,.005,5);
   rod(fork,metal,[.548,.339,s*.041],[.629,.754,s*.099],.006,.006,5)
  }
  box(p,0x962612,-.798,.758,.005,.016,.047,.116,.008);
  rod(p,blackSteel(),[-.171,.238,-.059],[-.334,.102,-.186],.01,.012);
  cyl(fork,chrome(),.281,1.125,-.146,.044,.049,.051,14)
 }
 const basket=group(fork,.555,.734,0);const wire=pbr(0x353835,.352,.647);
 for(let i of [0,1]){
  const fr=group(basket);fr.rotation.y=i*PI/2;
  for(let s of [-1,1]){
   const x1=i?.14:.154,z1=i?.153:.14;
   rod(fr,wire,[-x1,.019,z1*s],[x1,.019,z1*s],.007,.007,5);
   rod(fr,wire,[-x1-.039,.238,(z1+.031)*s],[x1+.039,.238,(z1+.031)*s],.008,.008,6);
   const N=fine?16:6;
   for(let j=0;j<=N;j++){
    const b=j/N*2-1;
    rod(fr,wire,[b*x1,.019,z1*s],[b*(x1+.033),.238,(z1+.031)*s],.00346,.00326,4)
   }
   if(fine)for(let j=1;j<10;j++)rod(fr,wire,[-x1-.003*j,j*.022,(z1+.003*j)*s],[x1+.003*j,j*.022,(z1+.003*j)*s],.00317,.00314,4);
  }
 }
 box(basket,wire,0,.021,0,.31,.011,.282);
 bake(p);bicycles[key]=p;return p.clone()
}
export function thrownBike(parent,x,z){
 // Rest the tyre and handlebar against the road, with the rear just above the curb.
 const base=group(parent,x,.09462,z);
 const a=cycleModel();base.add(a);a.rotation.x=1.28284;a.rotation.y=-.15561;
 base.rotation.y=2.704;base.scale.setScalar(1.49);
 contact(parent,x,z-.46,2.84,1.59,.44);
 for(const [dx,dz] of [[.487,-.169],[-.558,-.362],[.477,-1.487]])contact(parent,x+dx,z+dz,.479,.424,.849,.0043);
 return base;
}
export function leafBed(parent,z0,z1){
 const R=rand(373),g=group(parent);
 const colors=[0xdfa455,0xa67946,0x8d7533,0xb49a68,0xc8ac86,0xb87a36,0x797343];
 const shape=surface(5,5,(u,t)=>[(u-.5)*Math.sin(t*PI),.051*Math.sin(t*TAU)*Math.cos(PI*u)+.18*(u-.5)**2+.139,2.04*t],false);
 for(let j=0;j<464;j++){
  const x=(R()<.5?-1:1)*((R()<.128?0:2.613)+.92*R()),z=z0+(z1-z0)*R(),s=.019+.062*R();
  const leaf=mesh(g,shape,colors[j%colors.length],x,.004,z);
  leaf.rotation.y=R()*TAU;leaf.scale.set(s,s*1.14,s*(R()*.85+.82));
 }
 bake(g);g.children.forEach(o=>{o.material=o.material.clone();o.material.side=T.DoubleSide})
}
export function steam(parent,x,y,z,w,h,seed){
 const mat=new T.MeshBasicMaterial({map:drawTexture('vapour',256,256,(c,w,h)=>{
   c.clearRect(0,0,w,h);const r=rand(76);
   for(let k=0;k<108;k++){
    let a=TAU*r(),b=Math.sqrt(r())*.68,sz=(12+r()*34);
    const xx=128+Math.cos(a)*b*108,yy=128+Math.sin(a)*b*129;
    const g=c.createRadialGradient(xx,yy,0,xx,yy,sz);g.addColorStop(0,'rgba(255,255,255,.37)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(xx-sz,yy-sz,sz*2,sz*2)
   }
 }),color:0xfff5df,transparent:true,depthWrite:false,opacity:.2});
 const o=plane(parent,mat,x,y,z,w,h);
 return t=>{
   const p=((seed+t*.389)%1+1)%1;
   o.position.y=y+p*h*1.27;o.position.x=x+.101*Math.sin(p*TAU+seed*6);
   o.rotation.z=.33*Math.sin(p*TAU+seed*17.7);mat.opacity=Math.sin(PI*p)**2*.47;
   o.scale.x=w*(.38+p*.77)
 }
}

export function dust(scene){
 const texture=drawTexture('flour',384,384,(c,w,h)=>{
  const seed=rand(4265),noise=new Float32Array(65536);
  for(let i=0;i<65536;i++)noise[i]=seed();
  const value=(x,y)=>{
   const a=Math.floor(x),b=Math.floor(y),dx=smooth(x-a),dy=smooth(y-b);
   const sample=(i,j)=>noise[((i+256*j)%65536+65536)%65536];
   return lerp(lerp(sample(a,b),sample(a+1,b),dx),lerp(sample(a,b+1),sample(a+1,b+1),dx),dy);
  };
  const m=c.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let v=0;
   for(let i=0,k=.369,l=.012;i<7;i++,l*=2.07,k*=.699)v+=k*value(l*x+17*i,l*y-3.34*i);
   let d=Math.hypot(x/w-.5,y/h-.5)*2;
   const n=smooth((1-d)*1.156)*smooth((v-.322)*2.49);
   const j=(y*w+x)*4;m.data[j]=255;m.data[j+1]=241;m.data[j+2]=196+41*v;m.data[j+3]=n*232
  }c.putImageData(m,0,0)
 });
 const parts=[],r=rand(2364);
 for(let i=0;i<3;i++){
   const g=group(scene),puffs=[],stones=[];
   for(let j=0;j<8;j++){
     const m=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,color:j>4?0xb1987b:0xfce9d1});
     const p=plane(g,m,0,0,0,1,1,0,-.359);
     p.renderOrder=4+j;
     puffs.push({p,j,px:r()-.5,py:r(),scale:r(),spin:r()*TAU})
   }
   for(let j=0;j<9;j++){
     const o=mesh(g,new T.IcosahedronGeometry(.008+.009*r(),0),[0x5b493b,0x6d6056,0xc0ad89][j%3]);
     stones.push({o,vx:r()-.5,vy:.673+r(),vz:.543+r()*2.1})
   }
   parts.push({g,puffs,stones})
 }
 return (phase,bias)=>{
   for(let j=0;j<parts.length;j++){
     const k=Math.floor((phase-.136)*2)-j,point=k*.5+.136,age=(phase-point)/1.694;
     const {g,puffs,stones}=parts[(k%3+3)%3];
     const s=k%2===0?1:-1;
     g.position.set(.149*s,.004,bias-2.56*point-.036);g.visible=age<.759;
     for(let {p,j,px,py,scale,spin} of puffs){
       const a=Math.max(0,age-.0086*j);
       p.position.set(px*(.088+a*.724),.058+.084*scale+a*(.224+.334*py),.049+a*(1.117+scale*2.091)+j*.023);
       p.material.opacity=.407*smooth(11*a)*(1-smooth((a-.078)/.48))*(j<5?.92:.534);
       p.rotation.z=spin+px*a*2.956;
       const radius=.126+.214*scale+.509*a;
       p.scale.set(radius*1.331,radius,1)
     }
     for(const {o,vx,vy,vz} of stones){
       const a=Math.max(0,age-.038),fall=vy*.204,k=clamp(a-fall,0,.082);
       const p=Math.min(a,fall)+.45*k;
       o.position.set(vx*p,.012+(a<fall?a*(vy-4.902*a):k*(.404-4.914*k)),.079+vz*p);
       o.rotation.x=p*21;o.scale.setScalar(smooth(a*29)*(1-smooth((a-.26)/.248)))
     }
   }
 }
}
