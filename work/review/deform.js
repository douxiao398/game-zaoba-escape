import {T} from '../art.js';

// Dual quaternion skinning preserves volume through the almost-folded leg
// and the large twist at the shoulder. The second pass recomputes the actual
// surface normals so diffuse and rim light follow the bent silhouette.
export function deform(source,bones,lightweight=false){
 const g=new T.BufferGeometry(),base=source.attributes.position;
 const rest=base.array,idx=source.index.array,ids=source.attributes.skinIndex.array,wts=source.attributes.skinWeight.array;
 const n=base.count,total=rest.length;
 const pos=new Float32Array(total),nor=new Float32Array(total);
 const dyn=x=>new T.BufferAttribute(x,3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',dyn(pos));g.setAttribute('normal',dyn(nor));
 g.setAttribute('rest',base);g.setAttribute('color',source.attributes.color);g.setIndex(source.index);
 g.boundingSphere=new T.Sphere(new T.Vector3(0,.95,.14),1.75);
 const q=new Float32Array(bones.length*8);
 const adjacency=new Uint32Array(n+1),cur=new Uint32Array(n),neighbors=new Uint32Array(idx.length);
 const relax=new Float32Array(n),shading=new Float32Array(n),copy=new Float32Array(total);
 for(let i=0;i<idx.length;i++)cur[idx[i]]++;
 for(let i=0;i<n;i++){
   adjacency[i+1]=adjacency[i]+cur[i];
   cur[i]=adjacency[i];
   const y=rest[3*i+1],x=Math.abs(rest[3*i]);
   const body=(x>.27&&y>1.12||y<.785&&y>.145);
   relax[i]=y<.11||y>1.502||x>.894?.033:body?.831:.319;
   const cheek=source.userData.grin&&y>1.282&&y<1.744&&x<.209&&rest[3*i+2]>.068;
   shading[i]=cheek?.953:x>.818&&x<.943?.843:x>.943?.416:Math.max(relax[i],y>1.401?.526:.215);
 }
 for(let i=0;i<idx.length;i+=3){
   neighbors[cur[idx[i]]++]=idx[i+1]*3;
   neighbors[cur[idx[i+1]]++]=idx[i+2]*3;
   neighbors[cur[idx[i+2]]++]=idx[i]*3;
 }
 const smooth=(a,b,t,gain=relax)=>{
   for(let k=0;k<n;k++){
     const i=k*3,lo=adjacency[k],hi=adjacency[k+1];let x=0,y=0,z=0;
     for(let j=lo;j<hi;j++){const t=neighbors[j];x+=a[t];y+=a[t+1];z+=a[t+2]}
     const m=t*gain[k],d=m/Math.max(1,hi-lo),inv=1-m;
     b[i]=a[i]*inv+x*d;b[i+1]=a[i+1]*inv+y*d;b[i+2]=a[i+2]*inv+z*d;
   }
 };
 // Relax pigment coordinates with the very same neighbourhood as the posed skin.
 // Interpolating the unsmoothed field here leaves a jagged edge on the belly.
 if(!lightweight){
   const pigment=new Float32Array(total);
   smooth(rest,copy,.966);smooth(copy,pigment,.723);
   smooth(pigment,copy,.808);smooth(copy,pigment,.749);
   smooth(pigment,copy,.822);smooth(copy,pigment,.68);
   g.setAttribute('rest',new T.BufferAttribute(pigment,3))
 }
 // Fillet the elbow along its bend plane. The section stays round through
 // closed poses, where the two rigid arm segments used to cross in profile.
 const detail=[];
 const d=110,frames=[new Float32Array((d+1)*12),new Float32Array((d+1)*12)];
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 for(let i=0;i<total;i+=3){
    const x=Math.abs(rest[i]),y=rest[i+1];
    if(x>.368&&x<.837&&y>1.121&&y<1.522){
     const mul=ease((x-.368)/.126)*ease((.837-x)/.129);
     const q=(x-.368)*d/.469;
     const cy=1.383-.11*(x-.25)-.019*Math.sin((x-.25)*10);
     detail.push(i,rest[i]>0?1:0,mul,Math.floor(q)*12,q%1,y-cy,rest[i+2])
    }
 }
 const corrections=new Float32Array(detail);
 const fingers=[.129,.157,.162,.144];
 function bendArms(trace){
    const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),t=new T.Vector3(),x0=new T.Vector3(),up=new T.Vector3(),toward=new T.Vector3(),q=new T.Quaternion();
    for(let j=0;j<2;j++){
      const {shoulder,elbow,wrist}=trace[j],s=j*2-1,grid=frames[j];
      a.copy(shoulder).lerp(elbow,.275);b.copy(elbow).lerp(wrist,.876);x0.set(s,0,0);
      const dot=up.copy(elbow).sub(a).normalize().dot(toward.copy(b).sub(elbow).normalize());
      const weight=.715+.285*Math.max(.45,Math.sqrt(.5+.5*dot));
      const U=up.copy(a).sub(elbow).clone(),V=toward.copy(b).sub(elbow).clone();
      for(let l=0;l<=d;l++){
         const u=l/d,z=1-u;
         // Circular fillet. A polynomial elbow loses its inside radius on a sharp backswing.
         const denom=z*z+2*weight*z*u+u*u;
         const grad=(weight-1)*(1-2*u);
         p.copy(U).multiplyScalar(z*z).addScaledVector(V,u*u).multiplyScalar(1/denom);
         t.copy(U).multiplyScalar(-z).addScaledVector(V,u).addScaledVector(p,-grad).multiplyScalar(1/denom);
         p.add(elbow);p.x+=s*.016*u*z*4;
         t.x+=s*.032*(1-2*u);
         q.setFromUnitVectors(x0,t.normalize());
         up.set(0,1,0).applyQuaternion(q);toward.set(0,0,1).applyQuaternion(q);
         for(let k=0;k<3;k++){
          const ix=l*12+k;grid[ix]=p.getComponent(k);grid[ix+3]=up.getComponent(k);grid[ix+6]=toward.getComponent(k)
         }
      }
    }
    for(let z=0;z<corrections.length;z+=7){
       const i=corrections[z],grid=frames[corrections[z+1]],m=corrections[z+2],ix=corrections[z+3],f=corrections[z+4],y=corrections[z+5],w=corrections[z+6];
       for(let k=0;k<3;k++){
        const l=ix+k;
        const p=grid[l]+grid[l+3]*y+grid[l+6]*w;
        const r=grid[l+12]+grid[l+15]*y+grid[l+18]*w;
        pos[i+k]+=m*(p+(r-p)*f-pos[i+k])
       }
    }
 }
 // Small normal correction over the soft pad of the hamstring. The mesh still
 // retains its flexion crease outside of the load-bearing portion of the stride.
 const pads=[];
 for(let i=0;i<total;i+=3){
    const x=Math.abs(rest[i]),y=rest[i+1],z=rest[i+2];
    if(z>=0||x>.36||x<.031||y<.166||y>.873)continue;
    const weight=ease((x-.031)/.111)*ease((.36-x)/.075)*ease((y-.166)/.239)*ease((.873-y)/.227)*ease(-z/.093);
    if(weight>.001)pads.push(i,+(rest[i]>0),weight,(x-.194)*6.454*Math.sign(rest[i]))
 }
 const rear=new Float32Array(pads);
 function update(trace){
   for(let k=0;k<bones.length;k++){
    const b=bones[k],i=k*8,{x,y,z,w}=b.quaternion;
    const a=b.position.x*.5,c=b.position.y*.5,d=b.position.z*.5;
    q[i]=x;q[i+1]=y;q[i+2]=z;q[i+3]=w;
    q[i+4]=a*w+c*z-d*y;q[i+5]=c*w+d*x-a*z;q[i+6]=d*w+a*y-c*x;q[i+7]=-a*x-c*y-d*z;
   }
   for(let k=0;k<n;k++){
    const i=k*3,u=k*4,m=8*ids[u];
    let x=q[m],y=q[m+1],z=q[m+2],w=q[m+3],dx=q[m+4],dy=q[m+5],dz=q[m+6],dw=q[m+7];
    if(wts[u]!==255){
     const a=wts[u];
     x*=a;y*=a;z*=a;w*=a;dx*=a;dy*=a;dz*=a;dw*=a;
     for(let h=u+1;h<=u+3&&wts[h];h++){
       const j=8*ids[h];
       let wt=wts[h];
       if(q[m]*q[j]+q[m+1]*q[j+1]+q[m+2]*q[j+2]+q[m+3]*q[j+3]<0)wt=-wt;
       x+=wt*q[j];y+=wt*q[j+1];z+=wt*q[j+2];w+=wt*q[j+3];dx+=wt*q[j+4];dy+=wt*q[j+5];dz+=wt*q[j+6];dw+=wt*q[j+7];
     }
    }
    const mul=2/(x*x+y*y+z*z+w*w),b=rest[i+1];
    let a=rest[i],c=rest[i+2];
    const ax=Math.abs(a);
    let hy=b;
    if(ax>.894&&b>1.173&&b<1.434){
      const sign=a>0?1:-1,{open,cradle}=bones[sign>0?13:7].userData;
      if((c<.018||ax>1.061)&&ax>.957){
        const digit=Math.min(3,Math.max(0,Math.round((b-1.226)/.051)));
        const length=fingers[digit];
        const u=Math.min(1,Math.max(0,(ax-.966)/length));
        const theta=(3.117+.031*(1.5-digit))*(1-open)+(.238+.096*(3-digit))*open;
        const rad=(length*(.412+.588*open)+(.151-.0061*Math.abs(digit-1.5))*.588*(1-open))*(cradle?.858:1)/theta,angle=theta*u;
        const tip=Math.max(0,ax-.966-length);
        const sn=Math.sin(angle),cs=Math.cos(angle),depth=(c+.024-.0028*u)*(1+.221*ease(u/.288)*(1-open));
        a=sign*(.966+(rad-depth)*sn+tip*cs+Math.min(0,ax-.966));
        c=-.024+rad*(1-cs)+depth*cs+tip*sn;
        if(cradle)c+=.016*u*u;
        const join=ease(u/.294);
        const line=1.226+digit*.051+.0064*(digit-1.5)*u;
        hy+=(digit-1.5)*join*(-.0178+(cradle?.017:.025)*open)+(b-line)*.16*join*(1-open);
      }else if(c>=.018&&b>1.276){
        const amount=ease((ax-.926)/.087)*ease((c-.018)/.034);
        if(cradle){
          const grip=ease((ax-.895)/.092)*ease((c-.018)/.034)*ease((b-1.291)/.049);
          const angle=-grip*1.585,cs=Math.cos(angle),sn=Math.sin(angle);
          const ry=b-1.343,rz=c-.022;
          hy=1.343+ry*cs-rz*sn;
          c=.022+rz*cs+ry*sn-.020*grip;
          a+=sign*.028*amount;
          const excess=c-.044;
          c-=.87*ease((ax-.898)/.036)*.5*(excess+Math.hypot(excess,.009));
        }else{
          a-=sign*amount*.029*(1.-open);
          c-=amount*(.014-.026*open);hy+=amount*(open*.042-.029);
        }
      }
    }
    const rx=y*c-z*hy+dx,ry=z*a-x*c+dy,rz=x*hy-y*a+dz;
    pos[i]=a+mul*(w*rx+y*rz-z*ry-x*dw);
    pos[i+1]=hy+mul*(w*ry+z*rx-x*rz-y*dw);
    pos[i+2]=c+mul*(w*rz+x*ry-y*rx-z*dw);
   }
   if(trace)bendArms(trace);
   if(!lightweight){
    smooth(pos,copy,.966);smooth(copy,pos,.723);
    smooth(pos,copy,.808);smooth(copy,pos,.749);
    smooth(pos,copy,.822);smooth(copy,pos,.68);
   }else{smooth(pos,copy,.736);smooth(copy,pos,.436)}
   nor.fill(0);
   for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
    const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    nor[a]+=nx;nor[b]+=nx;nor[c]+=nx;nor[a+1]+=ny;nor[b+1]+=ny;nor[c+1]+=ny;nor[a+2]+=nz;nor[b+2]+=nz;nor[c+2]+=nz
   }
   for(let i=0;i<total;i+=3){
    const l=1/Math.sqrt(nor[i]**2+nor[i+1]**2+nor[i+2]**2+1.e-21);
    nor[i]*=l;nor[i+1]*=l;nor[i+2]*=l
   }
   if(!lightweight){smooth(nor,copy,.811,shading);smooth(copy,nor,.667,shading)}
   if(source.userData.grin){smooth(nor,copy,.872,shading);smooth(copy,nor,.732,shading)}
   if(trace&&!source.userData.grin&&!lightweight){
     for(let side=0;side<2;side++){
       const {u,hip,ankle}=trace[side];
       const drive=.663*Math.exp(-((Math.sin(Math.PI*(u-.284))/.502)**2));
       if(drive<.002)continue;
       const sy=Math.max(-.126,Math.min(.38,(hip.z-ankle.z)*.579));
       for(let j=0;j<rear.length;j+=4)if(rear[j+1]===side){
         const i=rear[j],x=rear[j+3],w=drive*rear[j+2]*ease((.31-nor[i+2])/.593);
         const inv=1/Math.sqrt(x*x+sy*sy+1);
         nor[i]+=w*(x*inv-nor[i]);nor[i+1]+=w*(sy*inv-nor[i+1]);nor[i+2]+=w*(-inv-nor[i+2])
       }
     }
   }
   g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true
 }
 return {g,update}
}
