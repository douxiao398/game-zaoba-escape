import {T,v,group,mesh,box,plane,PI} from '../art.js';
// A small high-dynamic-range probe expressed in the same coordinates as the building.
// Window bars, narrow tube lights and a cool exterior register in curved metal.
export function env(gl){
 const w=768,h=384,pixels=new Uint16Array(w*h*4);
 const f=T.DataUtils.toHalfFloat;
 for(let j=0;j<h;j++){
  const a=((j+.5)/h-.5)*PI,y=Math.sin(a),b=Math.cos(a);
  for(let i=0;i<w;i++){
   const t=((i+.5)/w-.5)*2*PI,x=b*Math.cos(t),z=b*Math.sin(t);
   const left=x<0,proj=5.941/Math.max(.001,Math.abs(x));
   let c=0,heat=0;
   const dz=z*proj,dy=y*proj+1.5;
   if(dy>4.2){
    const m=2.72/y,dx=x*m,d=z*m;
    c=.378+.132*(1-Math.abs(x));heat=.052;
    if(Math.abs(dx/4-Math.round(dx/4))<.141&&Math.abs(d/3.66-.332-Math.round(d/3.66-.332))<.019){c=5.4;heat=-.036}
    if(d< -7)c*=.424
   }else if(dy<0){
    const p=-1.5/y;
    c=.166+.141*(1-Math.abs(x))+.087*Math.cos(z*p*2.47);heat=.122;
    if(x*p< -2.811&&x*p> -3.867)c*=.43;
   }else if(Math.abs(dz)<15&&dy>.824&&dy<3.838){
    const k=dz/1.204;
    const bar=Math.abs(k-Math.round(k))<.031||Math.abs(dy-2.727)<.049;
    c=bar?.162:(left?2.728:1.16)*(.691+.21*Math.cos(k*5.091)+.133*Math.sin(6.11*dy)+.36*Math.sin(z*3)*Math.sin(y*3));
    if(Math.abs(dz-1.45)<1.253&&left)c*=2.431;
    heat=left?-.017:.04;
   }else{c=.144+.091*Math.cos(y*63)+.028*Math.sin(x*64+z*52);heat=.086}
   // Broad softbox over the upper side window.
   c+=3.961*Math.max(0,-.725*x+.515*y-.445*z)**36;
   let o=(j*w+i)*4;
   pixels[o]=f(c*(1+heat));pixels[o+1]=f(c*(1-heat*.18));pixels[o+2]=f(c*(1-heat*1.38));pixels[o+3]=f(1)
  }
 }
 const src=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
 src.mapping=T.EquirectangularReflectionMapping;src.needsUpdate=true;
 const pm=new T.PMREMGenerator(gl),target=pm.fromEquirectangular(src);
 src.dispose();pm.dispose();return target.texture
}
export function sun(g,xyz,tar,power=3,tint=0xffefdc,width=6,res=2048,bias=.0065){
 const l=new T.DirectionalLight(tint,power);
 l.position.set(...xyz);l.target.position.set(...tar);l.castShadow=true;
 l.shadow.mapSize.setScalar(res);l.shadow.radius=2;
 const d=l.position.distanceTo(l.target.position);Object.assign(l.shadow.camera,{left:-width/2,right:width/2,top:width/2,bottom:-width/2,near:.05,far:d+width*1.15});
 l.shadow.bias=-.00012;l.shadow.normalBias=bias;
 g.add(l,l.target);return l
}
export function studioLights(scene,small){
  const backdrop=new T.Color().setRGB(.374,.355,.319);scene.background=backdrop;
  scene.fog=null;
  scene.environmentIntensity=.229;
  const key=sun(scene,[-3.669,7.31,3.326],[0,.5,0],2.248,0xfff7eb,7.891,small?1024:2048,.0037);
  key.shadow.radius=2.434;
  const rim=new T.DirectionalLight(0xfff1d6,2.43);rim.position.set(1.651,2.011,-4.517);scene.add(rim);
  const fill=new T.HemisphereLight(0xe3ecff,0xffe3c3,.742);scene.add(fill);
  const card=new T.DirectionalLight(0xffffff,.842);card.position.set(-3.515,1.068,2.55);scene.add(card);
  const mat=new T.MeshStandardMaterial({color:0xc2bdb4,roughness:.957});
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sweep;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsweep=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 sweep;\n'+s.fragmentShader.replace('#include <opaque_fragment>',[
     'vec2 uv=vec2(sweep.x*.158, (sweep.z+1.531)*.173);',
     'float r=dot(uv,uv);',
     'vec3 neutral=mix(vec3(.374,.355,.319),vec3(.596,.562,.498),smoothstep(-10.,-3.,sweep.z));',
     'vec3 lit=outgoingLight*vec3(.883,.932,.991)*(.862+.181*exp(-r));',
     'outgoingLight=mix(neutral,lit,smoothstep(-6.,-1.3,sweep.z));',
     '#include <opaque_fragment>'
    ].join('\n'))
  };
  const ground=plane(scene,mat,0,0,0,180,180,0,-PI/2);
  ground.receiveShadow=true;
}
