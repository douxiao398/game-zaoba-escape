"""Trace static sky visibility, near contact and room-scale falloff onto quad charts."""
import sys,json,math,time,os
import numpy as np
from scipy.ndimage import gaussian_filter
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess
ID=sys.argv[1]
hall=ID in ('hall','aisle')
N=int(sys.argv[2])
density=float(sys.argv[3])
W=3072 if density>1 else 2048
rects=json.load(open('qa/'+ID+'-rect.json'))
src=np.fromfile('qa/'+ID+'-tri.bin',dtype='<f4').reshape(-1,3,3)
scene=EmbreeScene()
obj=TriangleMesh(scene,src)
pad=3
def make(k,q):
 p,d,a,b,ax,sgn=q
 za=(p[2]+d[2])/2
 ppm=(35 if hall else 26)*density
 if ax==1 and p[1]<.35: ppm=(50 if hall else 44)*density
 if ax==1 and p[1]>3: ppm*=.68
 if not hall and za< -17:ppm*=.78
 if not hall and abs(p[0]+d[0])*.5>9:ppm*=.65
 if hall and abs(za)>11:ppm*=.71
 x,y=abs(d[a]-p[a]),abs(d[b]-p[b])
 w=min(W-10,max(3,round(ppm*x)+1))
 h=min(W-10,max(3,round(ppm*y)+1))
 return w,h,k,p,d,a,b,ax,sgn
items=sorted([make(k,q) for k,q in rects.items()],key=lambda x:(-x[1],-x[0]))
shelves=[];manifest={};height=9
for w,h,k,*_ in items:
 for shelf in shelves:
  if shelf[0]+w+2*pad<=W and shelf[2]>=h+2*pad:break
 else:
  shelf=[0,height,h+2*pad];shelves.append(shelf);height+=shelf[2]
 manifest[k]=[shelf[0]+pad,shelf[1]+pad,w,h];shelf[0]+=w+2*pad
height=(height+3)//4*4
num=sum(w*h for w,h,*_ in items)
print(ID,'quads',len(items),'size',W,height,'M rays',int(num*N/1e6),flush=True)
if max(W,height)>6000:raise RuntimeError("Oversize")
out=np.full((height,W,3),255,dtype=np.uint8);out[:,:,2]=165
t0=time.time()
# Cosine-weighted hemisphere in the local frame. Each texel rotates the sequence
# independently; this avoids stripes from near-parallel walls and railings.
theta=np.arange(N,dtype='f')*2.399963
u=(np.arange(N,dtype='f')+.5)/N
cx=np.sqrt(u)*np.cos(theta)
cy=np.sqrt(u)*np.sin(theta)
nz=np.sqrt(1-u)
limit=max(1024,int(184320/N))
fake=np.ones((2,3),dtype='f')
scene.run(fake,fake,query='DISTANCE')
def trace(entry):
 w,h,k,p,d,a,b,ax,sgn=entry
 x,y,_,_=manifest[k]
 rng=np.random.default_rng(689+x*7+y*137)
 A=np.array(p,'f');A[ax]+=.0068*sgn
 D=np.array(d,'f')-A
 data=np.empty((w*h,3),dtype='f')
 for start in range(0,w*h,limit):
  end=min(start+limit,w*h)
  i=np.arange(start,end)
  f0=(i%w+.39)/(w-.22)
  f1=(i//w+.39)/(h-.22)
  pos=np.tile(A,(len(i),1))
  pos[:,a]+=D[a]*f0;pos[:,b]+=D[b]*f1
  at=rng.random((len(i),1),dtype='f')*6.283185
  cc,ss=np.cos(at),np.sin(at)
  direc=np.empty((len(i),N,3),dtype='f')
  direc[:,:,a]=cc*cx-ss*cy
  direc[:,:,b]=ss*cx+cc*cy
  direc[:,:,ax]=nz*sgn
  ray=np.repeat(pos,N,axis=0)
  hit=scene.run(ray,direc.reshape(-1,3),query='DISTANCE').reshape(-1,N)
  np.clip(hit,0,24,out=hit)
  near=np.exp(-hit*4.35).mean(axis=1)
  mid=np.exp(-hit*.81).mean(axis=1)
  far=np.exp(-hit*.214).mean(axis=1)
  data[i,0]=np.clip(1.-.39*near-.516*mid-.228*far,.114,1.)
  data[i,1]=1.-.703*near-.213*mid
  if hall:
   win=((hit>11.6)*(.5-.5*direc[:,:,0])).mean(axis=1)
   data[i,2]=np.minimum(1.,.70+.44*win-.518*far)
  else:data[i,2]=.908-.553*far
 data=data.reshape(h,w,3)
 if N<90:
  data=gaussian_filter(data,(.686,.686,0),mode='nearest')
 else:data=gaussian_filter(data,(.47,.47,0),mode='nearest')
 out[y-pad:y+h+pad,x-pad:x+w+pad,:]=np.pad((data*255+.5).astype('u1'),((pad,pad),(pad,pad),(0,0)),mode='edge')
 return w*h
with ThreadPoolExecutor(max_workers=4) as pool:
 done=0; checkpoint=0
 for n in pool.map(trace,items):
  done+=n
  if done/num>checkpoint:
   print(round(done/num*100,2),'%',round(time.time()-t0,1),'sec',flush=True);checkpoint=done/num+.149
out.tofile('qa/'+ID+'-probe.rgb')
js="const sharp=require('sharp'),fs=require('fs');sharp(fs.readFileSync('qa/"+ID+"-probe.rgb'),{raw:{width:"+str(W)+",height:"+str(height)+",channels:3}}).webp({quality:93,effort:5}).toFile('assets/"+ID+".webp').then(r=>console.log(r.size,'bytes'));"
subprocess.run(['node','-e',js],check=True)
Path('assets/'+ID+'.json').write_text(json.dumps(manifest,separators=(',',':')),encoding='ascii')
print('baked',ID,round(time.time()-t0,1),'sec')
