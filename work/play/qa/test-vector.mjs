import fs from 'node:fs';
import assert from 'node:assert/strict';
import {T} from '../../art.js';
import {animate} from '../motion.js';
import {runner} from '../actor.js';
globalThis.MEDIA={lead:'mesh,'+fs.readFileSync('../review/assets/lead.mesh','base64')};
// The six smoothing passes below are the original neighbour averages. This
// optional 323-byte SIMD loop sums X/Y together in double precision and Z in
// scalar double precision, with an identical float32 store per pass.
// The original JS remains in use on devices without SIMD or WebAssembly.
let kernel;
export function surfaceKernel(n,links){
 try{
   if(kernel===undefined)kernel=new WebAssembly.Module(Uint8Array.from(atob('AGFzbQEAAAABCgFgBn9/f398fwACDwEDZW52Bm1lbW9yeQIAAQMCAQAHCQEFYmxlbmQAAAqMAgGJAgUEfwJ8AXsBfAJ/IAMgBUECdGohDiACKAIAIQYDQCACKAIEIQcgBCADKgIAu6IhCiAKIAcgBmtBAna4oyELRAAAAAAAAPA/IAqhIQr9DAAAAAAAAAAAAAAAAAAAAAAhDEQAAAAAAAAAACENA0AgACAGKAIAaiEJIAwgCf1dAgD9X/3wASEMIA0gCSoCCLugIQ0gBkEEaiEGIAYgB0kNAAsgACAPaiEIIAj9XQIA/V8gCv0U/fIBIAwgC/0U/fIB/fABIQwgASAM/V79WwIAACABIAgqAgi7IAqiIA0gC6KgtjgCCCAPQQxqIQ8gAUEMaiEBIANBBGohAyACQQRqIQIgAyAOSQ0ACws='),c=>c.charCodeAt(0)));
   if(kernel===null)return;
   const bytes=(12*n+links+1)*4;
   const memory=new WebAssembly.Memory({initial:Math.ceil(bytes/65536)});
   const {blend}=new WebAssembly.Instance(kernel,{env:{memory}}).exports;
   const pool=memory.buffer;
   const positions=new Float32Array(pool,0,3*n),normals=new Float32Array(pool,12*n,3*n),temp=new Float32Array(pool,24*n,3*n);
   const shape=new Float32Array(pool,36*n,n),light=new Float32Array(pool,40*n,n);
   const rows=new Uint32Array(pool,44*n,n+1),entries=new Uint32Array(pool,48*n+4,links);
   return {positions,normals,temp,bind(edges,term,skin,surface,js){
     // Disconnected vertices or different topology use the general solver.
     if(term[n]!==links)return js;
     for(let i=0;i<n;i++)if(term[i+1]<=term[i])return js;
     for(let k=0;k<=n;k++)rows[k]=term[k]*4+entries.byteOffset;
     for(let k=0;k<links;k++)entries[k]=edges[k]*4;
     shape.set(skin);light.set(surface);
     return (a,b,t,gain=skin)=>{
       if(a.buffer!==pool||b.buffer!==pool)return js(a,b,t,gain);
       blend(a.byteOffset,b.byteOffset,rows.byteOffset,gain===skin?shape.byteOffset:light.byteOffset,t,n)
     }
   }}
 }catch{kernel=null}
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
const plain=fs.readFileSync('../review/deform.js','utf8').replace("import {T} from '../art.js';","").replace("export function deform","return function deform");
const old=Function("T",plain)(T),fast=Function("T","surfaceKernel",accelerate(plain))(T,surfaceKernel);
const obj=runner(undefined,false,false),u=fs.readFileSync('../review/assets/lead.mesh'),n=u.readUInt32LE();
const o=obj.body.geometry;const g=o.clone();
const binary=Uint8Array.from(u).buffer;
g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(binary,8,3*n),x=>x/16500),3));
g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(binary,8+6*n,4*n),4));
g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(binary,8+10*n,4*n),4,true));
const a=old(g,obj.bones),b=fast(g,obj.bones);
let diff=0,ms=0,ms2=0;
for(let i=0;i<177;i++){
 animate(obj,i*.022,{slide:i<40?.977:0,air:i>90?.78:0});
 const now=performance.now();a.update(obj.trace);const end=performance.now();b.update(obj.trace);const done=performance.now();
 if(i>16){ms+=end-now;ms2+=done-end}
 for(const attr of ['position','normal']){
    const x=a.g.attributes[attr].array,y=b.g.attributes[attr].array;
    for(let i=0;i<x.length;i++)if(x[i]!==y[i])diff++
 }
}
console.log(diff,'different, ms / frame',ms/160,ms2/160,'new memory',b.g.attributes.position.array.buffer.byteLength);assert(!diff)
