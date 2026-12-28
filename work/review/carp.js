import {T,group,mesh,plane,box,rod,ball,ring,loft,cyl,curve,surface,drawTexture,picture,grain,PI,TAU,v,bake,contact} from '../art.js';
import {rand,clamp,lerp,smooth,mod} from '../run.js';
import {iron,chrome,blackSteel,pbr,cached,cover,block,concrete} from './materials.js';
import {distance,bend,rollingSupport,curve as spline} from './motion.js';

function scales(bump){
 return drawTexture(bump?'carp scales relief':'carp scales',2048,1024,(c,w,h)=>{
  const R=rand(48683),grayscale=t=>'rgb('+[t,t,t].join(',')+')';
  function ramp(x,y,a,b,stops){const g=c.createLinearGradient(x,y,a,b);for(const [t,col] of stops)g.addColorStop(t,col);return g}
  const palette=[[0,'#242a28'],[.183,'#313a3b'],[.323,'#535950'],[.465,'#a59b76'],[.537,'#c9be9e'],[.643,'#d9cdb9'],[.842,'#ded2c3'],[1,'#ebe1d9']];
  c.fillStyle=bump?'#888888':ramp(0,0,0,h,palette);
  c.fillRect(0,0,w,h);
  // Offset rows of overlapping scales. The outer lip occludes the next row.
  // Colour and height are drawn with the same seed so the thin glints follow the scales.
  // Every rim terminates exactly at the crown of the next two scales.
  const node=(i,j)=>{
    const s=(j+(i&1)*.5)*76.71;
    const y=516+s+6.5*Math.sin(i*.221)+4.2*Math.sin(i*.697+s*.033)+2.247*Math.sin(i*7.133+j*1.983);
    const x=448+i*27.4+38*Math.sin(y/217+.25)+6.63*Math.cos(i*.375+y*.01)+1.74*Math.sin(i*2.25-j*4.31);
    return [x,y]
  };
  for(let i=60;i>=0;i--){
    for(let j=-9;j<=9;j++){
     const [cx,y]=node(i,j),x=cx-27;
     const index=j+(i&1);
     const [ax,ay]=node(i-1,index-1),[bx,by]=node(i-1,index);
     const tx=ax-x,ty=ay-y,bx2=bx-x,by2=by-y;
     const low=smooth((y-539)/227),top=smooth((463-y)/241),tone=R();
     c.save();c.translate(x,y);
     const g=1.11*(R()-.5),k=1.42*(R()-.5);
     const edge=()=>{
       c.moveTo(tx,ty);c.bezierCurveTo(tx+.541*(27-tx),ty+6+g,27+k,-14,27,0);
       c.bezierCurveTo(27-k,14,bx2+.53*(27-bx2),by2-6+g,bx2,by2)
     };
     c.beginPath();edge();
     c.quadraticCurveTo(-44,12,-46,2);c.quadraticCurveTo(-36,-24,tx,ty);
     c.closePath();
     const flash=(.177+.356*tone)*(1.-.58*top-.421*low);
     c.fillStyle=bump?ramp(-27,-18,25,4,[[0,'#696969'],[.49,'#898989'],[.823,'#9e9e9e'],[.968,'#c2c2c2'],[1,'#777777']]):
       ramp(-17,-22,21,19,[[0,'#2827235d'],[.26,'#31312548'],[.49,'rgba(232,226,183,'+flash*.43+')'],[.71,'rgba(255,254,237,'+flash+')'],[1,'#b6a07718']]);
     c.fill();
     c.beginPath();edge();
     c.lineWidth=2.63+3.571*R();
     c.strokeStyle=bump?'#555555':'rgba(22,20,14,'+(.944-.679*low-.17*tone)+')';c.stroke();
     c.save();
     c.translate(-3.3,-.6);
     c.lineWidth=1.22+R()*1.436;c.strokeStyle=bump?'#bdbdbd':'rgba(243,237,211,'+(.483-.334*top+.227*tone)+')';
     c.beginPath();edge();c.stroke();
     for(let q=0;q<7;q++){
       c.translate(-.96-R()*1.22,.04);
       c.lineWidth=.43+R()*.58;
       c.strokeStyle=bump?'#96969674':(q%3?'#5949304c':'#e0dac069');
       c.beginPath();edge();c.stroke()
     }c.restore();
     const spec=R();
     c.fillStyle=bump?'#c3c3c38f':'rgba(255,254,240,'+(.116+.791*spec)*(1.-low*.6)+')';
     c.beginPath();c.ellipse(11+R()*7,12.9+R()*8,1.149+R()*2.12,1.885+spec*9,.523,0,TAU);c.fill();
     c.restore()
    }
  }
  const border=(v)=>603-487*(v-.59)**2-39*smooth((v-.694)/.141);
  c.beginPath();c.moveTo(0,0);
  for(let y=0;y<=h;y+=4)c.lineTo(border(y/h),y);
  c.lineTo(0,h);c.closePath();
  c.fillStyle=bump?'#838383':ramp(0,0,0,h,[[0,'#2b312f'],[.247,'#383c31'],[.343,'#504a31'],[.436,'#716137'],[.516,'#907b4c'],[.597,'#b5a283'],[.68,'#d8c9b4'],[.768,'#c9b6a0'],[1,'#ddd0c3']]);
  c.fill();
  c.save();c.clip();
  for(let q=0;q<4;q++){
    const size=[98,44,11,2.38][q];
    for(let i=0;i<[64,314,2834,8748][q];i++){
     const x=R()*625,y=R()*h,d=size*(.151+R()*.945);
     const color=R();
     const spot=c.createRadialGradient(x,y,0,x,y,d);
     spot.addColorStop(0,bump?(color>.55?'#a9a9a956':'#55555551'):(color>.56?'#ece3b93c':color>.31?'#48381e30':'#32271f49'));
     spot.addColorStop(1,bump?'#82828200':'#fffbea00');
     c.fillStyle=spot;c.fillRect(x-d,y-d,2*d,2*d)
    }
  }
  c.restore();
  for(const [dx,col,radius,start,end] of [[0,'#211c1996',5.2,.319,.794],[-6,'#3724128b',2.19,.389,.81],[-12,'#fff7e584',6.42,.418,.88],[-26,'#43352f58',3.52,.478,.852],[-42,'#fbf3db78',4.1,.67,.893]]){
    c.beginPath();
    for(let v=start;v<end;v+=.002)c.lineTo(border(v)+dx+1.8*Math.sin(48*v+dx),v*h);
    c.strokeStyle=bump?(dx%3===0?'#474747':'#939393'):col;c.lineWidth=radius;c.stroke()
  }
  for(let j=0;j<4;j++){
    c.beginPath();c.moveTo(196+28*j,596+j*26);c.bezierCurveTo(291+38*j,661+j*26,458-9*j,758+j*12,508-7*j,687+j*22);
    c.lineWidth=4-j*.5;c.strokeStyle=bump?'#767676':'#53392829';c.stroke()
  }
  grain(c,w,h,bump?8:24,44118)
 },false,!bump)
}
function fin(parent,root,edge,n,fore=0x413727,tip=0xb69678){
 const e=new T.CatmullRomCurve3(edge.map(a=>v(...a)),false,'catmullrom',.61),b=v(...root);
 const wing=Math.abs(root[0])>.41,tail=n>=30,dir=root[0]<0?-1:1;
 const def=n*7,depth=13;
 const geom=surface(def,depth,(u,h)=>{
   const q=b.clone().lerp(e.getPoint(u),.018+.982*h);
   const vein=TAU*(u*n+.108*Math.sin(6.214*u)+.316*h*Math.sin(u*7));
   const rad=(.5+.5*Math.cos(vein))**3;
   const grain=.169*Math.sin(94*u+2*h)+.064*Math.sin(107.61*u-32*h)+.0561*Math.cos(55.221*u+71*h);
   const stripe=.864+.145*Math.sin(h*19.426+u*5.216)+.121*Math.sin(h*37.59+u*1.87);
   q.x+=dir*(.0064*rad+.012*Math.sin(PI*h)*Math.sin(u*5));
   q.z+=h**6*.014*Math.sin(vein);
   q.y+=.006*h*Math.sin(vein*.371);
   const rib=Math.max(rad,.53*smooth((h-.72)/.274));
   const col=new T.Color(fore).lerp(new T.Color(tip),.847*h).multiplyScalar(stripe*(.621+1.069*rib+grain)*(wing?1.478:1.157));
   return [q.x,q.y,q.z,u,h,col.toArray()]
 },false);
 const leaf=mesh(parent,geom,pbr(0xffffff,.297,.115,{side:T.DoubleSide,vertexColors:true,envMapIntensity:1.016}));
 const points=geom.attributes.position,rest=points.array.slice(),uv=geom.attributes.uv;
 const mask=new Float32Array(points.count);
 for(let i=0;i<mask.length;i++)mask[i]=uv.getY(i)**1.54;
 if(wing||tail){
   leaf.userData.flex=phase=>{
    const wave=Math.sin(phase*1.053+(tail?.925:dir*.77));
    const lift=Math.cos(phase*1.07+(tail?.322:dir*.894));
    for(let i=0;i<points.count;i++){
      const u=uv.getX(i),w=mask[i],span=uv.getY(i);
      points.setXYZ(i,rest[i*3]+w*dir*(tail?.143*Math.sin(phase+.889*span+u):.074*wave),
       rest[i*3+1]+w*lift*(tail?.047*(1-2*u):.052),rest[i*3+2]+dir*.0251*w*wave*(2*u-1))
    }
    points.needsUpdate=true;geom.computeVertexNormals()
   }
 }
}
function grassCarp(parent){
 const body=group(parent),finTail=group(body,0,.012,-1.146);
 const mat=new T.MeshPhysicalMaterial({color:0xfffdfd,roughness:.208,metalness:.189,map:scales(false),bumpMap:scales(true),bumpScale:.01036,envMapIntensity:1.138,clearcoat:.907,clearcoatRoughness:.142,iridescence:.128,iridescenceIOR:1.517,iridescenceThicknessRange:[197,326]});
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',[
    'vec3 gleam=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);',
    'vec3 nFish=inverseTransformDirection(normal,viewMatrix);',
    'float front=1.-smoothstep(.214,.342,vMapUv.x),belly=1.-smoothstep(.263,.517,vMapUv.y);',
    'float mottled=texture2D(bumpMap, vBumpMapUv).r;',
    'float falloff=.44+smoothstep(.421,.673,mottled);',
    'float grazing=pow(max(0.,1.-dot(normal,normalize(vViewPosition))),3.);',
    'float longPanel=pow(max(0.,dot(gleam,normalize(vec3(-.81,.491,.23)))),18.);',
    'float brightEdge=pow(max(0.,dot(gleam,normalize(vec3(-.787,.536,-.371)))),15.);',
    'float panels=pow(max(0.,1.-abs(gleam.y-.648)),8.)*(.628+.372*cos(gleam.x*26.+gleam.z*5.));',
    'float high=smoothstep(.481,.706,vMapUv.y);',
    'float glint=1.024*longPanel+.973*brightEdge+.469*panels;',
    'float wet=smoothstep(.158,.39,max(0.,mottled-.226));',
    'float hood=smoothstep(-.66,.06,nFish.y);',
    'outgoingLight*=mix(.929,.682,high)*(.729+.282*hood);',
    'outgoingLight+=diffuseColor.rgb*(.049+.104*belly+.053*falloff)*(1.-.561*front*high);',
    'outgoingLight+=vec3(1.,.966,.862)*(.061+grazing*.523)*glint*falloff;',
    'float foil=smoothstep(.626,.701,mottled);',
    'outgoingLight+=vec3(.911,.957,1.)*(.046+.124*glint)*wet*(1.-front*.838);',
    'outgoingLight+=vec3(.896,.964,1.)*(.224+.876*glint)*foil*(.34+high);',
    'outgoingLight+=vec3(1.,.962,.876)*pow(max(0.,dot(gleam,normalize(vec3(-.764,.584,.227)))),64.)*1.637*front*wet;',
    'float strip=pow(clamp(dot(gleam,normalize(vec3(-.929,.346,-.122))),0.,1.),36.);',
    'outgoingLight+=vec3(.867,.906,1.)*(.072+.251*wet+.633*foil)*strip;',
    'outgoingLight+=vec3(.641,.636,.748)*grazing*(.04+.244*high);',
    // Curved cheek meets the operculum. The lower folds remain continuous as the head turns.
    'float u=vMapUv.x,ty=vMapUv.y;',
    'float arc1=u-.185+1.076*pow(abs(ty-.522),2.);',
    'float arc2=u-.265+.701*pow(abs(ty-.481),2.);',
    'float arc3=u-.251+1.253*pow(abs(ty-.542),2.);',
    'float cheek=smoothstep(.219,.396,ty)*(1.-smoothstep(.51,.712,ty));',
    'float flank=smoothstep(.031,.272,ty)*(1.-smoothstep(.645,.826,ty));',
    'float jaw=smoothstep(.049,.241,ty)*(1.-smoothstep(.27,.437,ty));',
    'float cut=exp(-arc1*arc1*40281.)*.38*cheek+exp(-arc2*arc2*14641.)*.486*flank+exp(-arc3*arc3*21904.)*.313*jaw;',
    'float raised=exp(-pow(abs(arc1+.012),2.)*2437.)*cheek+exp(-pow(abs(arc2+.009),2.)*4532.)*flank+exp(-pow(abs(arc3-.011),2.)*2801.)*jaw;',
    'outgoingLight*=1.-cut;',
    'outgoingLight+=vec3(1.,.935,.832)*(.134+.107*wet)*raised;',
    'float sidePanel=pow(max(0.,dot(gleam,normalize(vec3(-.85,.357,.278)))),18.);',
    'float lipPanel=pow(max(0.,dot(gleam,normalize(vec3(-.779,.651,.044)))),7.);',
    'float softbox=pow(max(0.,dot(gleam,normalize(vec3(-.687,.542,.619)))),10.);',
    'float sparkle=mix(.258,1.09,smoothstep(.479,.546,mottled));',
    'outgoingLight+=front*vec3(.913,.961,1.)*sparkle*(1.04*sidePanel+.52*lipPanel+.39*softbox+.079);',
    'outgoingLight+=vec3(.868,.903,1.)*(.24*lipPanel+.121*softbox)*(1.-front)*(.654+.494*wet);',
    'outgoingLight+=diffuseColor.rgb*vec3(.131,.123,.056)*front*(.532+.806*hood);',
    // Reflections of the canteen skylights break up in the pebbled forehead and flank.
    'float fluo=pow(max(0.,dot(gleam,normalize(vec3(-.203,.678,-.693)))),17.);',
    'float fine=texture2D(bumpMap,vBumpMapUv*1.536+vec2(.002,.046)).r;',
    'float spots=smoothstep(.491,.584,mottled+.526*(fine-.52));',
    'float spec=fluo*(1.-smoothstep(.112,.27,u))*(.274+3.866*pow(spots,2.5));',
    'float rimline=pow(max(0.,dot(gleam,normalize(vec3(-.302,.931,-.212)))),77.);',
    'float white=smoothstep(.749,.944,ty)*smoothstep(.773,.924,gleam.y)*(.098+.248*spots)*(1.-smoothstep(.12,.27,u));',
    'float points=pow(max(0.,dot(gleam,normalize(vec3(.144,.91,.359)))),18.)*.738*spots;',
    'float cheekHigh=smoothstep(.462,.772,ty)*front;',
    'outgoingLight*=1.-front*(.046+.139*belly)-.253*cheekHigh;',
    'outgoingLight+=vec3(.827,.909,1.)*(spec+front*(.667*rimline*(.453+spots)+white+points));',
    'float pearl=pow(max(0.,dot(gleam,normalize(vec3(.172,-.11,.921)))),14.);',
    'outgoingLight+=vec3(.758,.804,.87)*front*pearl*.198*(.19+spots);',
    'outgoingLight+=vec3(.948,.927,.783)*smoothstep(.693,.781,ty)*grazing*.24;',
    '#include <opaque_fragment>'
   ].join('\n'))
 };
 const arc=z=>.532*Math.max(0,z-.677)**2;
 const yaw=z=>.665*smooth((z-.647)/.683)+.329*smooth((z-1.118)/.207);
 const turn=(x,z)=>{
    const c=arc(z),a=yaw(z);
    return [c+(x-c)*Math.cos(a),z-(x-c)*Math.sin(a)*.921]
 };
 function wrapHead(geo){
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const [x,z]=turn(p.getX(i),p.getZ(i));
      p.setXYZ(i,x,p.getY(i),z)
    }
    geo.computeVertexNormals();return geo
 }
 const rows=[[1.41,.237,.091,-.056],[1.372,.249,.143,-.037],[1.333,.265,.191,-.024],[1.244,.318,.259,-.006],
 [1.088,.352,.346,-.012],[.855,.422,.463,.024],[.611,.432,.508,.029],[.331,.456,.594,.043],[.019,.448,.612,.048],
 [-.331,.403,.525,.058],[-.64,.318,.402,.063],[-.89,.222,.281,.05],[-1.062,.158,.211,.031],[-1.211,.113,.167,.014],[-1.366,.066,.118,.008],[-1.405,.008,.012,-.023]];
 const path=new T.CatmullRomCurve3(rows.map(([z,w,h])=>v(w,h,z)),false,'catmullrom',.46);
 const axis=new T.CatmullRomCurve3(rows.map(([z,,,y])=>v(0,y,z)),false,'catmullrom',.44);
 const shell=surface(221,165,(u,t)=>{
   const pt=path.getPoint(u),line=axis.getPoint(u),a=(t-.5)*TAU;
   const k=smooth((pt.z-.265)/.597)*smooth((1.423-pt.z)/.206);
   const side=Math.cos(a),lip=smooth((pt.z-1.094)/.316);
   const z=pt.z-.126*lip*side*side;
   const tu=(1.439-pt.z)/2.844,tv=.5+Math.asin(Math.sin(a))/PI;
   const seam=tu*2048-(603-487*(.41-tv)**2-39*smooth((.306-tv)/.141));
   const slit=Math.exp(-((seam/7.46)**2));
   const cheek=.0289*Math.exp(-(((seam+44)/51)**2))-.0077*slit;
   const ridge=.0167*Math.sin(a*2.3+.831)+.0116*Math.sin(a*8.96-pt.z*15)*smooth((.145-Math.sin(a))/.567);
   const groove=.013*Math.sin(a*14+pt.z*14)*smooth((.17-Math.sin(a))/.495);
   const jade=.024*Math.exp(-(((tu-.168)/.089)**2+((tv-.434)/.108)**2));
   const rim2=tu-.264+.689*(tv-.481)**2;
   const rim1=tu-.185+1.076*(tv-.522)**2;
   const cover=.017*Math.exp(-(((rim1+.02)/.025)**2))-.0102*Math.exp(-((rim1/.0095)**2))+.022*Math.exp(-(((rim2+.018)/.0192)**2))-.009*Math.exp(-((rim2/.0095)**2));
   const gill=k*(ridge+.99*groove+1.439*cheek+cover+.0069*Math.cos(seam*.151)*Math.exp(-(((seam+46)/91)**2)))+jade;
   const throat=.022*smooth((pt.z-.314)/.686)*smooth((1.393-pt.z)/.146);
   return [arc(z)+(pt.x+gill)*side,line.y+(pt.y+gill*.651)*Math.sin(a)-throat*smooth(-Math.sin(a))-.064*lip*side*side,z,tu,tv]
 },false);
 mesh(body,wrapHead(shell),mat);
 // A continuous recess, mouth lining and rolled wet lip which meets the first section of the head.
 const lipRows=[
  [1.16,.001,.001,-.061,.001,.002,0x18100d],[1.253,.121,.031,-.055,.057,.084,0x281415],
  [1.388,.162,.022,-.052,.064,.126,0x2d100f],[1.419,.173,.0165,-.054,.066,.111,0x491c11],
  [1.444,.183,.039,-.053,.061,.121,0xb98b75],[1.464,.204,.065,-.055,.066,.138,0xeac6ad],
  [1.443,.221,.094,-.055,.063,.137,0xdcbfa9],[1.408,.236,.094,-.056,.064,.129,0xb79a7c],
  [1.391,.237,.092,-.054,.064,.128,0x795c45]
 ];
 const flesh=surface(74,104,(u,t)=>{
   const a=(t-.5)*TAU,xx=Math.cos(a),yy=Math.sin(a);
   const m=u*(lipRows.length-1),i=Math.min(lipRows.length-2,Math.floor(m)),p=m-i;
   const prop=j=>{
    const d=lipRows[Math.max(0,i-1)][j],e=lipRows[i][j],f=lipRows[i+1][j],g=lipRows[Math.min(lipRows.length-1,i+2)][j];
    return e+.5*p*(f-d+p*(2*d-5*e+4*f-g+p*(3*(e-f)+g-d)))
   };
   const z=prop(0)-prop(5)*xx*xx+.00084*Math.sin(a*98)+.0048*yy;
   const tint=new T.Color(lipRows[i][6]).lerp(new T.Color(lipRows[i+1][6]),p);
   tint.multiplyScalar((1.066-.057*yy)*(1.+.056*Math.sin(73*a)+.023*Math.sin(61*a+u*7)));
   return [arc(z)+prop(1)*xx,prop(3)+prop(2)*yy-prop(4)*xx*xx,z,u,t,tint.toArray()]
 },false);
 mesh(body,wrapHead(flesh),pbr(0xfff9f3,.215,.056,{vertexColors:true,side:T.DoubleSide,envMapIntensity:1.12}));
 for(let s of [-1,1]){
  const zz=s>0?1.149:1.078;
  const [ex,ez]=turn(s*.321+arc(zz),zz);const eye=group(body,ex,.078,ez);eye.rotation.y=s*(.824+.034*s)+yaw(zz);eye.scale.set(.891,.921,.845);eye.rotation.x=-.159;
  ball(eye,pbr(0x6f6547,.244),0,0,-.016,.102,.108,.053,39);
  ring(eye,pbr(0x484434,.283,.136),0,0,-.012,.091,.0134,44,10);
  ring(eye,pbr(0xd8ceae,.219,.229),0,0,.014,.075,.0122,51,12);
  ball(eye,pbr(0x776f50,.181,.152),0,0,.028,.071,.07,.036,36);
  ring(eye,pbr(0xdfb158,.18,.273),0,0,.053,.042,.0057,42,8);
  ball(eye,pbr(0x06060a,.182,.018),-.005,.001,.052,.033,.043,.0263,38);
  ball(eye,new T.MeshBasicMaterial({color:0xfafffa}),-.012,.019,.075,.005,.0041,.0025,9);
  // Sample the finished curved skin for each nostril, instead of placing it on a flat section.
  const row=Math.round(165*(.5+(s>0?.978:PI-1.042)/TAU)),col=Math.round(221*(s>0?.154:.18));
  const point=v().fromBufferAttribute(shell.attributes.position,row*222+col);
  const normal=v().fromBufferAttribute(shell.attributes.normal,row*222+col).normalize();
  const nose=group(body);nose.position.copy(point);nose.quaternion.setFromUnitVectors(v(0,0,1),normal);
  ball(nose,pbr(0x372d22,.291),0,0,.0004,.015,.013,.005,15);
  ring(nose,pbr(0x816b54,.274),0,0,.002,.0156,.0036,22,6);
  fin(body,[.438*s,-.143,.603],[[.398*s,-.063,.548],[.538*s,-.016,.373],[.616*s,-.018,.132],[.639*s,-.081,.106],[.597*s,-.175,.167],[.495*s,-.261,.324],[.431*s,-.21,.496]],16);
  fin(body,[.246*s,-.347,-.126],[[.239*s,-.359,-.075],[.337*s,-.45,-.208],[.363*s,-.517,-.449],[.301*s,-.565,-.504],[.119*s,-.501,-.383]],15)
 }
 fin(body,[0,.423,.075],[[0,.54,.202],[0,.704,.055],[0,.739,-.141],[0,.727,-.262],[0,.624,-.356],[0,.466,-.627],[0,.332,-.686]],21,0x443e30,0x95856b);
 fin(body,[0,-.217,-.723],[[0,-.319,-.613],[0,-.435,-.703],[0,-.513,-.98],[0,-.308,-.975],[0,-.173,-.773]],14);
 fin(finTail,[0,0,.082],[[0,.19,-.012],[0,.247,-.354],[0,.506,-.852],[0,.536,-.984],[0,.402,-.938],[0,.048,-.738],[0,-.386,-.986],[0,-.461,-.968],[0,-.31,-.613],[0,-.174,-.083]],36);
 const flex=[];body.traverse(o=>{if(o.userData.flex)flex.push(o.userData.flex)});
 const p=flesh.attributes.position,uv=flesh.attributes.uv,base=p.array.slice();
 const mask=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
   const u=uv.getX(i),a=TAU*(uv.getY(i)-.5);
   mask[i]=Math.sin(a)*(Math.sin(a)>0?.32:.754)*smooth(u/.346)*smooth((.94-u)/.242);
 }
 function breathe(phase){
   const k=.0166*Math.sin(phase*1.883-.775)+.009*Math.sin(phase*.834-.658);
   for(let i=0;i<p.count;i++)p.setY(i,base[3*i+1]+k*mask[i]);
   p.needsUpdate=true;flesh.computeVertexNormals();
   for(const flap of flex)flap(phase)
 }
 return {body,finTail,breathe}
}
function fishLeg(parent){
  const a=group(),b=group(),c=group();
  const sock=drawTexture('knitted cotton',512,192,(ctx,w,h)=>{
   ctx.fillStyle='#f8f5f1';ctx.fillRect(0,0,w,h);
   for(let j=0;j<64;j++){
    ctx.fillStyle='#c5beb7';ctx.fillRect(j*8,0,2,h);
    ctx.fillStyle='#e5dfd7';ctx.fillRect(j*8+2,0,2,h)
   }
   grain(ctx,w,h,21,141)
  },true);
  const cotton=pbr(0xffffff,.848,0,{map:sock,bumpMap:sock,bumpScale:.00064});
  cyl(b,cotton,0,.721,0,.089,.101,.615,48);
  for(let j=0;j<2;j++)cyl(b,0xd3cabb,0,.46+j*.019,0,.1,.099,.011,27);
  const leather=pbr(0x19181a,.279,.36),cap=pbr(0x191718,.193,.34);
  // Cross sections along the shoe, from the heel to the toe. The dark heel
  // and forefoot are separated under the arch with a thin welt above them.
  const boot=(mat,rows,ex=.79)=>{
    const o=loft(c,mat,rows,32,3,ex);o.rotation.x=PI/2;return o
  };
  boot(pbr(0x262221,.698),[[-.144,.012,.006,.08],[-.13,.084,.025,.087],[-.085,.121,.033,.091],[.024,.124,.032,.088],[.106,.105,.031,.08],[.198,.126,.033,.09],[.295,.134,.033,.096],[.372,.097,.032,.092],[.403,.032,.016,.085],[.409,.001,.002,.087]],.61);
  boot(0x50372b,[[-.141,.023,.003,.068],[-.09,.118,.012,.068],[.028,.123,.011,.065],[.106,.106,.01,.059],[.241,.133,.012,.065],[.316,.132,.011,.065],[.385,.092,.011,.064],[.404,.007,.004,.07]]);
  boot(pbr(0x302725,.73),[[-.136,.037,.017,.113],[-.111,.102,.033,.112],[-.072,.116,.035,.111],[.014,.113,.036,.11],[.042,.089,.03,.107],[.052,.009,.005,.112]],.52);
  boot(pbr(0x392e28,.73),[[.13,.012,.013,.113],[.154,.104,.028,.115],[.221,.121,.029,.117],[.316,.125,.028,.116],[.377,.073,.025,.108],[.397,.006,.011,.099]],.58);
  boot(leather,[[-.133,.007,.016,.007],[-.113,.09,.06,-.014],[-.046,.117,.092,-.028],[.031,.114,.098,-.028],[.102,.097,.084,-.018],[.157,.107,.074,-.005],[.233,.126,.061,.005],[.338,.118,.046,.012],[.399,.026,.038,.014]],.83);
  boot(cap,[[.224,.122,.051,.007],[.242,.134,.059,.007],[.297,.128,.061,.007],[.35,.112,.057,.01],[.385,.075,.05,.013],[.406,.008,.011,.024]],.836);
  for(let q=0;q<2;q++){
   const points=[];
   for(let j=0;j<=18;j++){
     let y=PI*(j/18-.5);points.push([.12691*Math.sin(y),.0117+.0436*Math.cos(y),.243+q*.009+.031*Math.cos(y)]);
   }
   curve(c,q?0x4b4139:0x0f0e0e,points,.0024,4,18)
  }
  for(let i=0;i<3;i++){
    rod(c,0x867c6e,[-.067,.116-.015*i,.056+.036*i],[.067,.106-.015*i,.084+.036*i],.0055);
    rod(c,0x534c46,[.067,.116-.015*i,.056+.036*i],[-.067,.106-.015*i,.084+.036*i],.006);
  }
  const tread=pbr(0x50453c,.887);
  for(const z of [-.109,-.081,-.055,-.022,.014,.173,.205,.237,.269,.301,.333,.353]){
     const w=z<.13?.087:(z>.321?.08:.105);
     for(let s of [-1,1]){
      const pad=box(c,tread,s*w*.504,-.148,z,w*.948,.0068,.0121,.003,1);
      pad.rotation.y=s*.183;
      box(c,tread,s*w*.852,-.148,z-.013,.009,.0062,.014,.002,1)
     }
  }
  for(const s of [-1,1]){
   const pts=[[.102*s,-.025,-.092],[.116*s,-.019,-.047],[.097*s,.024,.117],[.117*s,.009,.214],[.127*s,-.018,.261],[.102*s,-.04,.35]];
   curve(c,0x503e32,pts,.0027,5,17);
   curve(c,0x19171a,[[0,.113,.089],[.065*s,.142,.11],[.069*s,.124,.133],[0,.114,.092],[-s*.062,.095,.064]],.0042,6,20)
  }
  parent.add(a,b,c);bake(b);bake(c);
  const material=pbr(0x29262a,.752,.019,{side:T.DoubleSide,vertexColors:true});
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 seamUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseamUv=uv;');
    s.fragmentShader='varying vec2 seamUv;\n'+s.fragmentShader.replace('#include <opaque_fragment>',[
      'float alpha=seamUv.x*6.283185;',
      'float seam=abs(cos(alpha+.014*sin(6.*seamUv.y)));',
      'float rib=smoothstep(.003,.014,seam)*(1.-smoothstep(.017,.036,seam));',
      'float edge=abs(seamUv.y-.917);',
      'float stitch=(1.-smoothstep(.0011,.0026,edge))*(.25+.21*sin(447.*seamUv.x));',
      'outgoingLight*=.787+.219*smoothstep(.004,.024,seam)+.179*rib+stitch;',
      'float f=1.-max(0.,dot(normal,normalize(vViewPosition)));',
      'outgoingLight+=vec3(.064,.057,.055)*pow(max(0.,f),2.29);',
      '#include <opaque_fragment>'
    ].join('\n'))
  };
  const sides=66,along=83;
  const props=[];
  const geo=surface(sides,along,(u,t)=>{
    const q=u*TAU,st=t*1.52,front=Math.cos(q),outside=Math.sin(q);
    const crease=(at,k)=>Math.exp(-(((st-at)/k)**2));
    const pleat=(at,k)=>crease(at,k)-.643*crease(at+1.391*k,1.04*k);
    // Short crescent folds on the compressed side of each knee.
    const back=smooth((.71-front)/1.579);
    const seam=pleat(.498+.243*outside,.044)*(.454+.526*front);
    const high=pleat(.232+.097*Math.cos(q*2+.824),.051)*(.426+.531*outside);
    const crinkle=.016*pleat(.803+.193*Math.sin(q-.523),.048)*smooth((.76-outside)*.839)
      +.022*pleat(.946+.104*Math.sin(q+.246),.043)*back
      +.021*pleat(1.115-.153*outside,.056)*smooth((outside+.706)/1.53)
      +.0141*pleat(1.241+.106*Math.sin(q+.956),.042)*(.451+.523*front);
    const rib=.0032*Math.cos(q*4+1.013*st)+.00191*Math.sin(q*9+5*st)+.00174*Math.cos(q*13+st*7.34);
    const waist=.033*smooth((.596-st)/.381);
    const cuff=.013*crease(1.414,.061)-.005*crease(1.333,.076);
    const slit=.0117*Math.exp(-((Math.sin(q+.152)*13.73)**2))*smooth((st-.535)/.616);
    const r=.151+waist+.016*crease(.664,.24)-.008*crease(1.178,.14)+cuff+rib+slit+.021*seam+.017*high;
    const tint=.916+.058*Math.sin(q*7+st*1.26)+.026*Math.sin(q*18+st*.34)+3.8*crinkle
          -.519*smooth((st-1.439)/.056)-.462*smooth((.459-st)/.275);
    const inset=st>1.494?.036:st>1.474?.012:0;
    props.push([-outside*(r-inset),front*(r-inset),st,-outside*crinkle,front*crinkle,.034*Math.sin(q+.4)*smooth((st-1.13)/.277)]);
    return [Math.sin(q),st,Math.cos(q),u,t,[tint,tint,tint]]
  });
  const pants=mesh(a,geo,material);pants.frustumCulled=false;
  const UP=v(0,1,0),X=v(1,0,0),center=v(),tangent=v(),side=v(),front=v(),entry=v(),exit=v();
  function fit(hip,knee,ankle){
   const pos=geo.attributes.position;
   const flex=.489+.94*(1-hip.clone().sub(knee).angleTo(ankle.clone().sub(knee))/PI);
   entry.copy(knee).lerp(hip,.306);exit.copy(knee).lerp(ankle,.289);
   for(let j=0;j<=along;j++){
    const t=j/along*1.52;
    if(t<=.694){center.copy(hip).lerp(knee,t);tangent.copy(knee).sub(hip)}
    else if(t<1.289){
      const u=(t-.694)/.595;
      center.copy(entry).multiplyScalar((1-u)*(1-u)).addScaledVector(knee,2*u*(1-u)).addScaledVector(exit,u*u);
      tangent.copy(knee).sub(entry).multiplyScalar(1-u).addScaledVector(exit,u).addScaledVector(knee,-u)
    }else{center.copy(knee).lerp(ankle,t-1);tangent.copy(ankle).sub(knee)}
    tangent.normalize();side.copy(X).addScaledVector(tangent,-X.dot(tangent)).normalize();front.crossVectors(tangent,side);
    for(let i=0;i<=sides;i++){
      const n=j*(sides+1)+i,[x0,z0,s,x1,z1,hem]=props[n],dx=x0+x1*flex,dz=z0+z1*flex;
      pos.setXYZ(n,center.x+dx*side.x+dz*front.x+hem*tangent.x,center.y+dx*side.y+dz*front.y+hem*tangent.y,center.z+dx*side.z+dz*front.z+hem*tangent.z)
    }
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
   const d=ankle.clone().sub(knee);b.scale.y=d.length();b.position.copy(knee);b.quaternion.setFromUnitVectors(UP,d.normalize());
  }
  const sole=[];
  for(const child of c.children){
   const pos=child.geometry.attributes.position;
   for(let j=0;j<pos.count;j++)if(pos.getY(j)<-.068)sole.push(pos.getX(j),pos.getY(j),pos.getZ(j))
  }
  return {fit,c,sole:new Float32Array(sole)}
}
export function prefect(parent){
 const g=group(parent),{body,finTail,breathe}=grassCarp(g);
 const legs=[fishLeg(g),fishLeg(g)];
 const pads=legs.map(()=>{const pad=contact(g,0,0,.71,.902,.83,.009);pad.material=pad.material.clone();return pad});
 contact(g,0,0,2.227,1.772,.61,.005);
 const pitchAt=u=>spline([[0,-.115,.632],[.121,.014,.17],[.203,.148,3.91],[.342,.933,4.151],[.515,1.273,.089],[.699,.528,-5.743],[.857,-1.10,-.467],[.948,-.306,6.544],[1,-.115,.632]],u);
 function pose(t,d=distance(t)){
   const f=d/3.37+.852,angle=TAU*f;
   const h=1.076-.052*Math.cos(angle*2-1.585)-.009*Math.sin(angle);
   body.position.set(0,h+.51,.093*Math.sin(angle+.415));
   body.scale.set(1.071,1.043,1.183);body.rotation.order='YXZ';body.rotation.set( .029*Math.sin(angle*2)+.014,-1.116+.047*Math.sin(angle+.162),.074*Math.sin(angle-1.036));
   finTail.scale.set(1,1.012,.946);finTail.rotation.x=.175+.033*Math.cos(.91*angle-.57);finTail.rotation.y=.226*Math.sin(1.07*angle+1.345);breathe(angle);
   for(let j=0;j<2;j++){
     const {fit,c,sole}=legs[j],s=j*2-1;
     const u=mod(f+j*.5,1),v1=clamp((u-.306)/.694);
     const z=spline([[0,.507,-3.37],[.277,.507-.277*3.37,-3.37],[.422,-.813,-.188],[.538,-.703,2.589],[.783,.683,4.015],[.873,.882,-.28],[1,.507,-3.37]],u);
     const pitch=pitchAt(u);
     const kick=Math.sin(PI*v1)**2,late=smooth((u-.663)/.186)*smooth((1-u)/.118);
     c.rotation.set(pitch,s*(.145+.09*kick+.093*late),-s*(.106*kick+.217*late),'ZXY');
     const [sx,sz]=rollingSupport(sole,s,u,x=>{
       const a=Math.sin(PI*clamp((x-.306)/.694))**2;
       return new T.Quaternion().setFromEuler(new T.Euler(pitchAt(x),s*(.145+.09*a),-s*.106*a,'ZXY'))
     });
     const mat=new T.Matrix4().makeRotationFromQuaternion(c.quaternion).elements;
     let heel=0;
     for(let k=0;k<sole.length;k+=3){
       heel=Math.max(heel,-mat[1]*sole[k]-mat[5]*sole[k+1]-mat[9]*sole[k+2])
     }
     const floor=heel+spline([[0,0,0],[.245,0,0],[.294,.008,.37],[.402,.078,.982],[.572,.273,.07],[.706,.211,-.42],[.862,.146,-.793],[.967,.021,-.604],[1,0,0]],u);
     const hip=v(s*.336,h+.164,-.023),ankle=v(s*.461+(.161*s-.21)*kick+(.149*s-.166)*late+sx,floor,z+sz),knee=bend(hip,ankle,.667,.68,v(.147*s,0,1));
     fit(hip,knee,ankle);c.position.copy(ankle);legs[j].trace={u,floor,heel,knee: knee.clone()};
     pads[j].position.set(ankle.x,.009,z+.104);pads[j].material.opacity=.87*Math.exp(-5.42*(floor-heel))
   }
 }
 return {g,body,pose,legs}
}
