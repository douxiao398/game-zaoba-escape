import {T,group,mesh,curve,box,ball,surface,PI,TAU} from '../art.js';
import {clamp,smooth,lerp} from '../run.js';
import {pbr} from './materials.js';
const profiles=[[1.368,.29,.264,.029],[1.383,.285,.253,.03],[1.437,.249,.222,.031],[1.504,.219,.199,.039],[1.612,.206,.193,.052],[1.701,.191,.179,.064],[1.766,.156,.155,.066]];
function faceZ(x,y){
 let i=0;
 while(i<profiles.length-2&&profiles[i+1][0]<y)i++;
 const a=profiles[i],b=profiles[i+1];
 const f=(k)=>lerp(a[k],b[k],clamp((y-a[0])/(b[0]-a[0])));
 const rx=f(1),rz=f(2);
 x*=1+.021*smooth((1.57-y)/.38);
 return f(3)+rz*Math.sqrt(Math.max(.02,1-x*x/(rx*rx)))
}
function mouthCoords(x,y){
 let X=x/.136,Y=(y-1.523)/.117;
 for(let j=0;j<5;j++){
   Y=(y-1.523)/.117-.434*X*X;
   X=x/(.136*clamp(.973+.095*Y,.73,1.126))
 }
 return Math.hypot(X,Y)
}
export function recessed(geometry,low=false){
 const g=geometry.clone(),p=g.attributes.position,ids=g.attributes.skinIndex.array,w=g.attributes.skinWeight.array;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(y<1.295||y>1.762||z<.071||Math.abs(x)>.221)continue;
   const d=mouthCoords(x,y);
   const carve=1-smooth((d-.657)/.45);
   const crease=.0016*Math.exp(-(((d-1.158)/.081)**2))*smooth((Math.abs(x)-.037)/.095);
   if(d<1.36)p.setZ(i,z-(low?.104:.097)*carve-crease);
   const f=(1-smooth((d-1.157)/.656))*smooth((z-.071)/.068);
   const k=i*4;
   if(f>.002){
      const other=[];
      let sum=f*255;
      for(let j=0;j<4;j++){
       if(ids[k+j]===3)sum+=w[k+j]*(1-f);
       else if(w[k+j]>0)other.push([ids[k+j],(1-f)*w[k+j]])
      }
      const parts=[[3,sum],...other].sort((a,b)=>b[1]-a[1]);
      let diff=255;
      for(let j=0;j<4;j++){
       ids[k+j]=parts[j]?.[0]??0;w[k+j]=Math.round(parts[j]?.[1]??0);diff-=w[k+j]
      }
      w[k]+=diff
   }
 }
 g.userData.grin=true;return g
}
export function smile(face,small){
 const shell=group(face);
 const rows=[[.0001,-.071,0x260c0e],[.46,-.058,0x1d0a0a],[.726,-.049,0x220d0c],[.819,-.034,0x2f0e0d],[.891,-.016,0x421211],[.933,-.004,0x3a110f],[.968,.004,0x6c2b16],[1.001,.0071,0xb05b24],[1.046,.005,0xe99128],[1.103,.0019,0xf8b539],[1.16,-.006,0xffbe40]];
 const rings=surface(small?28:72,rows.length-1,(u,t)=>{
   const [r,d,col]=rows[Math.round(t*(rows.length-1))];
   const a=-u*TAU,xx=r*Math.cos(a),yy=r*Math.sin(a);
   const x=.136*xx*(.973+.095*yy),y=1.523+.117*(yy+.434*xx*xx);
   const color=new T.Color(col);
   if(r<.91)color.multiplyScalar(1.-.375*yy);
   return [x,y,faceZ(x,y)+d,u,t,color.toArray()]
 });
 const interior=pbr(0xffffff,.874,.0,{side:T.DoubleSide,vertexColors:true,emissive:0x100503,envMapIntensity:.035});
 const hole=mesh(shell,rings,interior);hole.castShadow=false;
 const tooth=pbr(0xfff7e7,.353,.0,{emissive:0x80736a});
 for(let i=-4;i<=4;i++){
   const q=Math.abs(i)/4,x=i*.0247;
   const h=.027-.004*q*q,y=1.618-.002*q*q;
   const crown=box(shell,tooth,x,y,faceZ(x,y)-.0107+.002*q,.0249,h,.0181,.0064,small?1:3);
   crown.rotation.set(-.114,4.31*x,-.041*i/4,'YXZ');
   crown.castShadow=false
 }
 const tongue=ball(shell,pbr(0xc05250,.654,0,{envMapIntensity:.28}),0,1.428,.202,.074,.043,.036,small?15:29);tongue.castShadow=false;
 const lid=pbr(0x471f08,.628),brow=pbr(0xfbba3f,.661);
 for(let s of [-1,1]){
    const path=(up=0)=>{
      let points=[];
      for(let i=0;i<=12;i++){
        const t=i/12,x=s*(.04+.112*t),y=1.676+.0218*Math.sin(PI*t)+.003*t+up;
        points.push([x,y,faceZ(x,y)+.003]);
      }return points
    };
    curve(shell,brow,path(-.011),.0113,small?5:8,small?9:18);
    curve(shell,lid,path(),.0072,small?5:9,small?11:25);
    for(const pt of [path()[0],path()[12]])ball(shell,lid,...pt,.0069,.0072,.0072,7);
    const tips=[];
    for(let j=0;j<5;j++){
     const x=(.123+.00966*j)*s,y=1.677-.00225*j;
     tips.push([x,y,faceZ(x,y)+.0024])
    }
    curve(shell,pbr(0x925925,.722),tips,.0023,5,6)
 }
}
