import {T,group,mesh,plane,box,rod,ball,ring,loft,surface,drawTexture,picture,grain,images,PI,TAU,v,bake} from '../art.js';
import {rand,clamp,lerp,smooth} from '../run.js';
const paint=new Map();
export const cached=(k,f)=>{if(!paint.has(k))paint.set(k,f());return paint.get(k)};
export const pbr=(color,roughness=.72,metalness=0,extra)=>extra?new T.MeshStandardMaterial({color,roughness,metalness,...extra}):cached('mat'+[color,roughness,metalness],()=>new T.MeshStandardMaterial({color,roughness,metalness}));
export const lightMat=col=>cached('glow'+col,()=>new T.MeshBasicMaterial({color:col,toneMapped:false}));
export function sampler(key,x=1,y=x,linear=false){
 return cached('texture'+[key,x,y,linear],()=>{
  const m=typeof key==='string'?picture(key,true):key;
  const t=m.clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;
  t.repeat.set(x,y);t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;return t
 })
}
export function cover(name,repeat,x=0xffffff,rough=.82,strength=.61){
 return cached([name,repeat,x,rough,strength].join('|'),()=>{
  const [a,b]=Array.isArray(repeat)?repeat:[repeat,repeat];
  const map=sampler(name,a,b),normalMap=sampler(name+'N',a,b,true);
  return pbr(x,rough,0,{map,normalMap,normalScale:new T.Vector2(strength,strength)})
 })
}
export const concrete=()=>cover('plaster',1,0xc1bfb7,.9,.68);
export const iron=()=>pbr(0x464b49,.41,.62);
export const chrome=()=>pbr(0xc6c4bd,.247,.79);
export const blackSteel=()=>pbr(0x273437,.42,.61);
export const glass=()=>pbr(0x32484a,.187,.55,{envMapIntensity:.9});
export function tileMap(style='wall'){
 return drawTexture('tile-map'+style,1024,1024,(c,w,h)=>{
  const r=rand(457);
  const old=style==='wall',n=old?25:14,step=w/n;
  c.fillStyle=old?'#554937':'#687974';c.fillRect(0,0,w,h);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=i*step,y=j*step;
   const col=new T.Color(old?0xede7df:0x98b7ae).multiplyScalar((old?.813:.84)+(old?.334:.228)*r()-(r()<.057?(old?.278:.138):0));
   c.fillStyle='#'+col.getHexString();c.fillRect(x+1.59,y+1.46,step-3.27,step-3.29);
   c.fillStyle='#fff4e76c';c.fillRect(x+1,y+1,step-1.9,.8);c.fillRect(x+1,y+1,.92,step-1.9);
   c.fillStyle='rgba(91,67,48,.33)';c.fillRect(x+1,y+step-1.89,step-2.15,.84);
   if(r()<.118){
    c.fillStyle='rgba(104,83,61,.42)';c.beginPath();c.moveTo(x,y);c.lineTo(x+2+r()*7,y);c.lineTo(x,y+2+r()*7);c.fill()
   }
  }
  for(let i=0;i<88;i++){
   const x=w*r(),y=h*r(),d=9+42*r(),ht=19+127*r();
   const grad=c.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,old?'#70544022':'#20363611');grad.addColorStop(1,'#91735f00');
   c.save();c.translate(x,y);c.scale(d,ht);c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(let i=0;i<(old?187:113);i++){
   const x=~~(r()*n)*step+r()*4,y=~~(r()*n)*step;
   c.fillStyle=old?'#49311d3d':'#44372922';
   c.fillRect(x,y,2+r()*3,r()*169)
  }
  if(old){
   // Grout carries the runoff. Sparse broken corners and hairline cracks continue into the tile.
   for(let i=0;i<73;i++){
      const x=~~(r()*n)*step,y=~~(r()*n)*step,ht=33+r()*154;
      const rust=c.createLinearGradient(x,y,x+2,y+ht);
      rust.addColorStop(0,'#69452147');rust.addColorStop(.37,'#69432524');rust.addColorStop(1,'#70423500');
      c.fillStyle=rust;c.fillRect(x-r()*6,y-2,5+r()*15,ht);
      if(i%2===0){
        const dir=r()>.5?1:-1,scale=.46+r()*1.35;
        c.save();c.translate(x+dir*2,y+2);c.scale(dir*scale,scale);
        c.fillStyle=i%6?'#645a4bba':'#6a5d4df5';c.beginPath();c.moveTo(0,0);
        c.lineTo(9,.6);c.lineTo(5,4);c.lineTo(3,3.8);c.lineTo(1.2,9);c.lineTo(0,11);c.fill();
        if(i%4===0){
          c.beginPath();c.moveTo(5,4);c.lineTo(8,10);c.lineTo(12+r()*4,15);
          c.lineTo(14,22);c.lineTo(22,26);c.strokeStyle='#55371fad';c.lineWidth=.73;c.stroke()
        }
        c.restore()
      }
   }
   for(let i=0;i<3451;i++){
      const x=w*r(),y=h*r(),sz=.597+r()**5*4.7;
      c.fillStyle=i%5===0?'#5734145d':'#9787773a';
      c.beginPath();c.ellipse(x,y,sz*.84,sz*1.25,.177,0,TAU);c.fill()
   }
  }
  grain(c,w,h,33,337)
 },true)
}
export function wallTile(style='wall'){
 const old=style==='wall',map=tileMap(style);
 return cached('tile-'+style,()=>pbr(0xffffff,old?.678:.354,0,{map,bumpMap:map,bumpScale:old?.0054:.0025}))
}
// Dimension-aware coordinates keep joint widths and stone scale consistent across adjoining boxes.
export function block(p,m,x,y,z,w,h,d,unit=1){
 const geometry=cached('unit'+[w,h,d,unit],()=>{
   const g=new T.BoxGeometry(w,h,d);
   const uv=g.attributes.uv,pos=g.attributes.position,nor=g.attributes.normal;
   for(let i=0;i<pos.count;i++){
    const n=Math.abs(nor.getX(i))>.5,b=Math.abs(nor.getY(i))>.5;
    uv.setXY(i,(n?pos.getZ(i)+d*.5:pos.getX(i)+w*.5)/unit,(b?pos.getZ(i)+d*.5:pos.getY(i)+h*.5)/unit);
   }
   return g;
 });
 return mesh(p,geometry,m,x,y,z)
}
export function grime(p,x,y,z,w,h,rot=0,depth=.7){
 const tex=drawTexture('water-run',1024,256,(c,w,h)=>{
   const r=rand(6660);
   const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#261e19af');grad.addColorStop(.185,'#2c241c53');grad.addColorStop(.53,'#5e473721');grad.addColorStop(1,'#70554200');c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(let i=0;i<510;i++){
    const x=r()*w,l=h*(.015+.94*r()**2);
    const g=c.createLinearGradient(0,0,0,l);g.addColorStop(0,'#261e1966');g.addColorStop(1,'#60442500');c.fillStyle=g;c.fillRect(x,0,r()*8+1,l)
   }
 },true);
 const m=cached('stain'+depth,()=>new T.MeshBasicMaterial({map:tex,color:0x4e433a,transparent:true,opacity:depth,depthWrite:false}));
 return plane(p,m,x,y,z,w,h,rot)
}
export function cloth(parent,title,x,y,z,width,height,tension=.085){
 const g=group(parent,x,y,z);
 const outside=title==='禁止奔跑';
 const pattern=drawTexture('cloth-'+title,2048,384,(c,w,h)=>{
  c.fillStyle=outside?'#862019':'#91241e';c.fillRect(0,0,w,h);
  const r=rand(745);
  c.save();c.font='860 268px Field,sans-serif';c.textBaseline='middle';c.textAlign='center';
  for(let i=0;i<title.length;i++){
   c.save();c.fillStyle=outside?'#fff5ec':'#fff9f0';c.translate(w*(.184+.211*i),h*(outside?.459:.449));
   c.scale(outside?1.111:.965,1);c.fillText(title[i],0,0,382);c.restore()
  }
  c.restore();
  for(let i=0;i<18;i++){
   const y=r()*h;c.fillStyle='rgba(69,29,20,.053)';c.fillRect(0,y,w,.27+r())
  }
  for(let i=0;i<3000;i++){c.fillStyle=i%2?'#160b0a11':'#f9dab311';c.fillRect(r()*w,r()*h,1+r()*1.2,1+r()*15)}
  c.strokeStyle='#701712';c.lineWidth=4;c.strokeRect(4,4,w-8,h-8);
  c.setLineDash([2,4]);c.lineWidth=1.2;c.strokeStyle='#ffc8a483';c.strokeRect(11,10,w-22,h-21);
  grain(c,w,h,42,2121)
 });
 const canvas=pbr(0xffffff,.87,0,{map:pattern,side:T.DoubleSide,vertexColors:true});
 const cloth=surface(187,52,(u,t)=>{
  const q=1-4*(u-.5)**2,edge=1-q,stretch=Math.min(u,1-u)*width/height;
  const fold=Math.sin(32*u+2.62*t)*.018+.012*Math.sin(67*u-2.48*t)+.0048*Math.sin(187*u+6.15*t);
  const corner=(t,tilt)=>{
    const r=Math.hypot(stretch,t),a=Math.atan2(t,stretch+.025);
    const p=15*a+2.416*r+tilt;
    const truss=Math.sin(p)*.891+.212*Math.sin(p*1.836+.25)+.157*Math.sin(p*2.81);
    return truss*Math.min(1,5.6*r)*Math.exp(-1.684*r)
  };
  const gather=corner(1-t,u>.5?-1.3:.03)+.502*corner(t,u>.5?.967:3.61);
  const drape=.097*height*gather+.008*Math.sin(29*(t+Math.min(u,1-u)*1.48))*edge**3;
  const occlusion=.985+(.343*gather-.215*edge**2)*Math.min(1,.6+.533*t);
  const ax=(u-.5)*width*(1.-.034*Math.sin(t*PI));
  const ay=(t-.5)*height-tension*(q-.45)+.022*Math.sin(u*13.75+t*.73)*q;
  return [ax,ay,.122*(1-t)*q+fold*(.74+.53*edge)+drape+.018*Math.sin(TAU*t+4*u),u,t,[occlusion,occlusion,occlusion]]
 },false);
 const a=mesh(g,cloth,canvas);
 a.material.shadowSide=T.DoubleSide;
 for(let s of [-1,1]){
  const xx=s*(width*.5-.039);
  for(let h of [-1,1]){
    const yy=h*(height/2-.04)+.45*tension;
    ring(g,pbr(0xb78b54,.35,.68),xx,yy,.017,.022,.0062,12);
    const far=outside?[xx+s*(h===1?.88:.779),yy+(h===1?.481:.292),-.53]:[xx+(h===1?.378:.531)*s,1.112,-.069];
    rod(g,0x77604b,[xx,yy,.016],far,outside?.019:.009,outside?.016:.007,6);
    if(outside)rod(g,0x6d5543,[xx,yy,.006],[far[0],far[1]-.095,far[2]],.01,.011,5)
  }
 }
 return g;
}
export function clock(p,x,y,z,size=1){
 const g=group(p,x,y,z);g.scale.setScalar(size);
 box(g,0x4c4744,0,0,0,3.2,.936,.12,.046);
 box(g,pbr(0x17181a,.31,.15),0,0,.064,3.095,.843,.036,.019);
 const tex=drawTexture('digits',1024,256,(c,w,h)=>{
  c.fillStyle='#211e20';c.fillRect(0,0,w,h);c.save();c.translate(121,35);c.transform(1,0,-.139,1,25,0);
  const leds=(x,y,w,h,lit=true)=>{
    c.fillStyle=lit?'#ff492a':'#431e1f';c.shadowColor='#ff1d00';c.shadowBlur=lit?12:0;
    c.beginPath();let q=Math.min(w,h)*.39;
    c.moveTo(x+q,y);c.lineTo(x+w-q,y);c.lineTo(x+w,y+q);c.lineTo(x+w,y+h-q);c.lineTo(x+w-q,y+h);c.lineTo(x+q,y+h);c.lineTo(x,y+h-q);c.lineTo(x,y+q);c.closePath();c.fill()
  };
  const ab=[[14,0,91,15],[106,12,15,74],[106,99,15,74],[14,167,91,15],[0,99,15,74],[0,12,15,74],[14,84,91,15]];
  for(const [num,x] of [['012345',17],['012',197],['02356',431],['012356',611]]){
   ab.forEach(([a,b,d,e],i)=>leds(a+x,b,d,e,num.includes(i)))
  }
  leds(360,42,16,19);leds(360,117,16,19);c.restore();
  c.fillStyle='#18060636';for(let i=1;i<w;i+=4)c.fillRect(i,0,1,h)
 });
 plane(g,new T.MeshBasicMaterial({map:tex,toneMapped:false}),0,0,.084,3,.792);
 return g;
}
