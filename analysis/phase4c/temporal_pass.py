import importlib.util, subprocess,time
from pathlib import Path
import numpy as np
from PIL import Image
spec=importlib.util.spec_from_file_location('extract','analysis/phase4c/extract.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
out=Path('D:/winter-birefnet-test/output/temporal')
for sub in ['source','anchors','alpha','refined']:(out/sub).mkdir(parents=True,exist_ok=True)
start=time.time()
proc=subprocess.Popen(['ffmpeg','-v','error','-i','source/character.mp4','-frames:v','158','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
for n in range(1,159):
 data=proc.stdout.read(1280*720*3)
 if len(data)!=1280*720*3:raise RuntimeError('Incomplete source')
 path=out/'source'/f'{n:03}.png'
 if not path.exists():Image.frombytes('RGB',(1280,720),data).save(path)
if proc.wait():raise RuntimeError('Decode failed')
anchors=sorted(set(range(1,159,4))|set(m.SAMPLES)|{158})
model=m.session()
for n in anchors:
 path=out/'anchors'/f'{n:03}.png'
 if path.exists():continue
 cached=m.ROOT/'sample/masks'/f'{n:03}.png'
 if cached.exists():
  Image.open(cached).convert('L').save(path)
 else:
  model.predict(Image.open(out/'source'/f'{n:03}.png').convert('RGB'))[0].save(path)
 print('anchor',n,'elapsed',round(time.time()-start,1),flush=True)
del model
def rgb(n):return np.asarray(Image.open(out/'source'/f'{n:03}.png').convert('RGB'))
def alpha(n):return np.asarray(Image.open(out/'anchors'/f'{n:03}.png').convert('L')).astype('float32')/255
for n in range(1,159):
 cur=rgb(n)
 if n in anchors:
  a=alpha(n)
 else:
  lo=max(k for k in anchors if k<n);hi=min(k for k in anchors if k>n)
  left,lc=m.motion_warp(alpha(lo),rgb(lo),cur)
  right,rc=m.motion_warp(alpha(hi),rgb(hi),cur)
  t=(n-lo)/(hi-lo)
  wl=(1-t)*np.maximum(lc,.01);wr=t*np.maximum(rc,.01)
  a=(left*wl+right*wr)/(wl+wr)
 a=m.clean_mask(a)
 Image.fromarray(np.uint8(np.clip(a*255,0,255))).save(out/'alpha'/f'{n:03}.png')
 m.cutout(cur,a).save(out/'refined'/f'{n:03}.png')
 if n%10==0 or n==158:print('refined',n,'elapsed',round(time.time()-start,1),flush=True)
print('DONE',len(anchors),'anchors',flush=True)
