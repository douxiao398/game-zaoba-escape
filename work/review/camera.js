import {T} from '../art.js';

const passVS = 'varying vec2 st; void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }';
const shared=[
'varying vec2 st; uniform sampler2D surface; uniform sampler2D depthBuffer;',
'uniform vec2 px;uniform vec2 slope;uniform vec2 depthLimit;uniform vec4 viewInfo;uniform vec3 artistic;uniform vec4 movement;',
'float depth(vec2 uv){float z=textureLod(depthBuffer,uv,0.).r;',
'return depthLimit.x*depthLimit.y/(depthLimit.y-z*(depthLimit.y-depthLimit.x));}',
'vec3 viewPos(vec2 uv){uv=(floor(uv/px)+.5)*px;float z=depth(uv);return vec3((2.*uv-1.)*slope,-1.)*z;}',
'float pattern(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}',
'const mat2 spiral=mat2(-.73737,.67549,-.67549,-.73737);'
].join('\n');
const ambient=shared+'\n'+[
'void main(){',
'vec2 sampleCentre=(floor(gl_FragCoord.xy)*2.+.5)*px;vec3 p=viewPos(sampleCentre); float d=-p.z;',
'if(d>49.){gl_FragColor=vec4(1.);return;}',
'vec3 l=p-viewPos(sampleCentre-px*vec2(1.,0.)),r=viewPos(sampleCentre+px*vec2(1.,0.))-p;',
'vec3 b=p-viewPos(sampleCentre-px*vec2(0.,1.)),u=viewPos(sampleCentre+px*vec2(0.,1.))-p;',
'vec3 ddx=abs(l.z)<abs(r.z)?l:r,ddy=abs(b.z)<abs(u.z)?b:u;',
'vec3 n=normalize(cross(ddx,ddy)+vec3(0.,0.,.000000001));',
'float a=6.2831853*pattern(gl_FragCoord.xy);vec2 dir=vec2(cos(a),sin(a));',
'float radius=min(.64,.31+.0125*d);float size=clamp(radius/(d*2.*slope.y*px.y),3.,137.);',
'float occlusion=0.;',
'for(int i=0;i<24;i++){',
'float t=(float(i)+.32)/24.;vec2 x=sampleCentre+px*dir*(1.737+size*t*t);',
'vec3 v=viewPos(x)-p; float len=max(.0001,length(v));',
'float f=max(0.,1.-len/radius);',
'occlusion+=min(1.,max(0.,(dot(n,v)-.0012)/len-.074))*f*f;',
'dir=spiral*dir;',
'}',
'float shade=max(.175,1.-occlusion*.146*(1.-smoothstep(31.,49.,d)));',
'gl_FragColor=vec4(shade, min(1.,d/50.),0.,1.);',
'}'
].join('\n');

const flare=shared+'\n'+[
'void main(){',
'vec3 sum=vec3(0.);',
'for(int j=0;j<4;j++){for(int i=0;i<4;i++){',
'vec3 x=textureLod(surface,st+px*(vec2(float(i),float(j))-1.5),0.).rgb;',
'float peak=max(max(x.r,x.g),x.b);',
'sum+=min(x,vec3(6.))*smoothstep(.54,1.794,peak)*.0625;',
'}}gl_FragColor=vec4(sum,1.);}'
].join('\n');
const haze=[
'varying vec2 st;uniform vec2 scale;uniform sampler2D bright;',
'void main(){vec3 a=texture2D(bright,st).rgb*.142;',
'for(int i=1;i<9;i++){float f=float(i);vec2 d=scale*f*1.65;',
'float w=exp(-.057*f*f);',
'a+=(texture2D(bright,st+d).rgb+texture2D(bright,st-d).rgb)*(.135*w);}',
'gl_FragColor=vec4(a,1.);}'
].join('\n');
const composite=shared+'\n'+[
'uniform sampler2D occlusion;uniform sampler2D lightBlur;',
'vec3 opticallySoft(vec3 c,float d){',
'float offset=st.x-.5;',
'float groundY=movement.x+d*((2.*st.y-1.)*slope.y*movement.z+movement.y);',
'float floorFade=1.-smoothstep(.015,.127,abs(groundY));',
'float gate=max(smoothstep(.276,.501,abs(offset))*(1.-smoothstep(2.58,4.91,d)),.526*floorFade);',
'float shutter=movement.w*gate*(1.+.569*smoothstep(.342,.49,abs(offset))*(1.-smoothstep(2.67,3.41,d)))*(1.-smoothstep(4.11,9.25,d))/max(1.,d);',
'if(shutter>.001){',
'vec2 flow=shutter*(st-vec2(.506,.5));',
// Resolve rapid foreground movement at the resolution of the render target.
// Keep tap locations continuous with motion, fading in the outer pair.
'float halfWidth=clamp(.434*length(flow/px),3.,artistic.x<0.?9.:MAX_FLOW);',
'vec2 delta=flow/(2.*halfWidth+1.);',
'float w=1.;vec3 col=c;',
'int extent=int(ceil(halfWidth));',
'for(int j=1;j<=extent;j++){',
'float t=float(j);vec2 qa=st+delta*t,qb=st-delta*t;',
'float fade=min(1.,halfWidth+1.-t);',
'float a=fade*(1.-.869*smoothstep(.117,.28,abs(depth(qa)-d)));',
'float b=fade*(1.-.869*smoothstep(.117,.28,abs(depth(qb)-d)));',
'col+=textureLod(surface,qa,0.).rgb*a+textureLod(surface,qb,0.).rgb*b;w+=a+b;',
'}',
'c=mix(col/w,c,.056);',
'}',
'float focus=viewInfo.y;',
'float coC=max(smoothstep(focus*1.45,focus*3.87,d),1.-smoothstep(focus*.44,focus*.775,d));',
'float pixels=viewInfo.z*coC*min(1./px.y,1850.)*.00131;',
'if(pixels<.41)return c;',
'vec2 ray=vec2(.7071,.7071);',
'float weight=1.;vec3 x=c;',
'for(int j=0;j<12;j++){',
'float f=(float(j)+.5)/12.; vec2 a=st+ray*sqrt(f)*pixels*px;',
'float k=smoothstep(.0,1.,1.-abs(depth(a)-d)/max(1.,.6*d));',
'x+=textureLod(surface,a,0.).rgb*k;weight+=k;ray=spiral*ray;}',
'return x/weight;',
'}',
'float shadowing(float d){',
'if(artistic.x<0.)return 1.;',
'float total=0.,weight=0.;',
'for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){',
'vec2 q=textureLod(occlusion,st+px*vec2(float(x),float(y))*1.69,0.).rg;',
'float k=1./(1.+abs(q.g*50.-d)*9.+float(x*x+y*y)*.747);',
'total+=q.r*k;weight+=k;',
'}return mix(1.,total/weight,artistic.x);}',
'vec3 film(vec3 x){',
'x=max(vec3(.0),x);',
'float l=max(x.r,max(x.g,x.b));',
'float y=l<.556?l:.556+.436*(1.-exp(-2.22*(l-.556)));',
'x*=y/max(.00001,l);',
'x=mix(x,vec3(y),.356*(1.-exp(-.343*max(0.,l-.745))));',
'return max(x,vec3(.0));}',
'void main(){',
'float d=depth(st);',
'vec3 c=opticallySoft(texture2D(surface,st).rgb,d);',
'float occ=d>47.?1.:shadowing(d);',
'c*=max(.105,occ)*viewInfo.x;',
'vec3 bright=texture2D(lightBlur,st).rgb;',
'c+=artistic.y*bright;',
'vec2 centered=st-.5;float dist=dot(centered,centered);',
'c*=1.032-.365*dist-.64*dist*dist;',
'float lum=dot(c,vec3(.229,.691,.08));',
'c=mix(vec3(lum),c,viewInfo.w);',
'c=film(c);',
'c*=1.036;',
'vec3 shadows=vec3(.018,.022,.028);float shade=1.-smoothstep(.0,.185,lum);',
'c=pow(max(c,vec3(0.)),vec3(1.099,1.112,1.134))+shadows*shade*.182;',
'c+=vec3(.00089,.00113,.0014);',
'gl_FragColor=vec4(c,1.);',
'#include <colorspace_fragment>',
'gl_FragColor.rgb+=artistic.z*(pattern(gl_FragCoord.xy)-.5);',
'}'
].join('\n');

export function createLens(gl,cam,portable){
 const size=new T.Vector2();
 const can=gl.extensions.has('EXT_color_buffer_float');
 let active=!!can,economy=false;
 const target=(opts={})=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,...opts});
 const depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const ctx=gl.getContext();
 const supported=can?ctx.getInternalformatParameter(ctx.RENDERBUFFER,ctx.RGBA16F,ctx.SAMPLES):[];
 const samples=Math.max(0,...Array.from(supported||[]).filter(x=>x<=(portable?2:4)));
 const raw=target({depthTexture,depthBuffer:true,type:T.HalfFloatType,samples});
 const ao=target({type:T.HalfFloatType}),one=target({type:T.HalfFloatType}),two=target({type:T.HalfFloatType});
 const uniforms={
   movement:{value:new T.Vector4()},px:{value:new T.Vector2()},slope:{value:new T.Vector2()},depthLimit:{value:new T.Vector2(cam.near,cam.far)},
   surface:{value:raw.texture},depthBuffer:{value:depthTexture},occlusion:{value:ao.texture},
   bright:{value:one.texture},lightBlur:{value:one.texture},scale:{value:new T.Vector2()},
   viewInfo:{value:new T.Vector4()},artistic:{value:new T.Vector3(1.295,.043,.014)}
 };
 const shader=fs=>new T.ShaderMaterial({vertexShader:passVS,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false,toneMapped:false});
 const pass=shader(ambient),flarePass=shader(flare),blur=shader(haze),grade=shader(composite.replace('MAX_FLOW',portable?'18.':'66.'));
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),grade),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,2);
 quad.frustumCulled=false;ortho.position.z=1;
 function resize(){
   if(!active)return;
   const {x:w,y:h}=gl.getDrawingBufferSize(size);
   raw.setSize(w,h);ao.setSize(Math.ceil(w/2),Math.ceil(h/2));
   one.setSize(Math.ceil(w/4),Math.ceil(h/4));two.setSize(one.width,one.height);
   uniforms.px.value.set(1/w,1/h)
 }
 function post(out,m){quad.material=m;gl.setRenderTarget(out);gl.render(quad,ortho)}
 function render(scene,id){
   gl.info.reset();gl.setRenderTarget(null);
   if(!active){gl.render(scene,cam);return}
   const sy=Math.tan(.5*cam.fov*Math.PI/180)*(cam.view?.enabled?cam.view.height/cam.view.fullHeight:1);
   uniforms.slope.value.set(sy*cam.aspect,sy);
   const m=cam.getWorldDirection(new T.Vector3()),blur=cam.view?.enabled?0:id==='hall'?.084:id==='yard'?.028:0;
   uniforms.movement.value.set(cam.position.y,m.y,Math.sqrt(1-m.y*m.y),blur);
   uniforms.viewInfo.value.set(...(id==='yard'?[1.06,6.3,.278,.997]:id==='hall'?[1.048,3.43,.946,.958]:[1.035,5.99,.248,.981]));
   gl.setRenderTarget(raw);gl.render(scene,cam);
   if(!economy)post(ao,pass);
   uniforms.artistic.value.x=economy?-1:1.295;
   uniforms.occlusion.value=economy?one.texture:ao.texture;
   post(one,flarePass);
   uniforms.bright.value=one.texture;uniforms.scale.value.set(1/one.width,0);post(two,blur);
   uniforms.bright.value=two.texture;uniforms.scale.value.set(0,1/one.height);post(one,blur);
   post(null,grade)
 }
 function setActive(v){
   if(v===active)return;
   active=can&&v;
   if(active)resize();else [raw,ao,one,two].forEach(i=>i.dispose())
 }
 resize();
 return {render,resize,setActive,get economy(){return economy},setEconomy(v){economy=!!v},get active(){return active},can,uniforms}
}
