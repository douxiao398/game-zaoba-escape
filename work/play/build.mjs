import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import sharp from 'sharp';
import {spawnSync} from 'node:child_process';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const prod=process.argv.includes('--release'),high=prod||process.argv.includes('--high');
const read=p=>fs.readFileSync(p,'utf8'),data=(mime,buf)=>'data:'+mime+';base64,'+buf.toString('base64');
const html=read('index.html'),assets={},credits=[];
for(const name of ['lead','extra','seat'])assets[name]=data('application/octet-stream',fs.readFileSync('../review/assets/'+name+'.mesh'));
const fileList={
  asphalt:['asphalt_04',1536],terrazzo:['terrazzo_tiles',1024],bark:['bark_platanus',1024],
  walk:['concrete_pavement_02',1024],plaster:['rough_concrete',1024],
};
for(const [name,[original,size]] of Object.entries(fileList)){
  if(!fs.existsSync('../review/assets/'+original+'_n.jpg'))continue;
  for(const k of [0,1]){
    const orig=k?'../review/assets/'+original+'_n.jpg':'../references/'+original+'.jpg';
    const width=high?size:512;
    const f='../review/qa/'+name+'_'+width+'_'+k+'.webp';
    const cached=fs.existsSync(f)?f:'qa/'+name+'_'+width+'_'+k+'.webp';if(!fs.existsSync(cached))await sharp(orig).resize({width,withoutEnlargement:true}).webp({quality:k?83:88,effort:5}).toFile(cached);
    assets[name+(k?'N':'')]=data('image/webp',fs.readFileSync(cached));
  }
  credits.push('https://polyhaven.com/a/'+original);
}
for(const id of ['yard','hall','walkway','aisle']){
 const dir=fs.existsSync('assets/'+id+'.webp')?'assets/':'../review/assets/';
 if(fs.existsSync(dir+id+'.webp')&&fs.existsSync(dir+id+'.json')){
   assets[id+'AO']=data('image/webp',fs.readFileSync(dir+id+'.webp'));
   assets[id+'Layout']=data('application/octet-stream',fs.readFileSync(dir+id+'.json'))
 }
}
for(const id of ['bell','laugh','yard','hall','shoe','heel'])assets[id]=data('audio/mpeg',fs.readFileSync('../assets/'+id+'.mp3'));
const contents=html+read('../review/assets/charset.txt')+fs.readdirSync('.').filter(s=>s.endsWith('.js')).map(p=>read(p)).join('');
const chars=[...new Set([...contents].filter(c=>/[\u3000-\u9fff\uff00-\uffef]/.test(c)))].sort().join('');
if(!fs.existsSync('assets/types.woff2')||!fs.existsSync('assets/charset.txt')||read('assets/charset.txt')!==chars){
  fs.writeFileSync('qa/type.txt',chars);
  function go(exe,args){let py=spawnSync('../.venv/Scripts/'+exe+'.exe',args,{encoding:'utf8'});if(py.status!==0)throw new Error(py.stderr||py.error)}
  go('pyftsubset',['C:/Windows/Fonts/NotoSansSC-VF.ttf','--text-file=qa/type.txt','--unicodes=U+0020-007E,U+00A0-00FF,U+2013-2014,U+2026,U+2190-2193,U+00B7,U+2212,U+FF01-FF5E','--flavor=woff2','--layout-features=kern','--no-hinting','--output-file=qa/base.woff2']);
  go('fonttools',['varLib.instancer','--no-recalc-timestamp','-q','qa/base.woff2','wght=400:800:900','-o','assets/types.woff2']);
  fs.writeFileSync('assets/charset.txt',chars);
}
function accelerate(input){
 const replace=(from,to)=>{
   if(!input.includes(from))throw Error('Review mesh solver changed. Recheck packed neighbourhoods.');
   input=input.replace(from,to)
 };
 replace('const pos=new Float32Array(total),nor=new Float32Array(total);',
    'const fast=lightweight?null:surfaceKernel(n,idx.length); const pos=fast?.positions??new Float32Array(total),nor=fast?.normals??new Float32Array(total);');
 replace('copy=new Float32Array(total);','copy=fast?.temp??new Float32Array(total);');
 replace('const smooth=(a,b,t,gain=relax)=>','const original=(a,b,t,gain=relax)=>');
 replace('// Relax pigment coordinates','const smooth=fast?fast.bind(neighbors,adjacency,relax,shading,original):original;\n // Relax pigment coordinates');
 return input
}
// Adapt only the bundled copy of the approved solver. Keep the original
// article pose and unaccelerated test implementation independently runnable.
const skinJobs={name:'parallel-surface',setup(builder){
  builder.onLoad({filter:/[/\\]review[/\\]deform\.js$/},args=>{
    const code=read(args.path);
    const kernel="import {surfaceKernel} from '../play/motion.js';\n";
    return {contents:kernel+accelerate(code),loader:'js',resolveDir:path.dirname(args.path)}
  })
}};
const bundle=await build({plugins:process.env.SCALAR?[]:[skinJobs],entryPoints:['game.js'],write:false,platform:'browser',format:'iife',minify:prod,bundle:true,target:'es2020',legalComments:'none',define:{__DEMO__:String(!prod),__PREVIEW__:String(!prod)}});
const script='const MEDIA='+JSON.stringify(assets)+';\n'+bundle.outputFiles[0].text;
const dest=prod?'../../outputs/12-早八逃亡-完整版.html':(process.env.STUDY?'qa/wip.html':'qa/demo.html');
const licence='Three.js\n'+read('../node_modules/three/LICENSE')+'\nNoto Sans SC subset\n'+read('../assets/Noto-OFL.txt')+'\nTexture scans from Poly Haven contributors (CC0)\n'+credits.join('\n');
const output=html.replace('__SOURCE__',()=>script.replace(/<\/script/gi,'<\\/script')).replace('__FONT__',()=>data('font/woff2',fs.readFileSync('assets/types.woff2'))).replace('__CREDITS__',()=>licence);
fs.writeFileSync(dest,output);console.log(dest,(Buffer.byteLength(output)/1048576).toFixed(2)+' MiB');
