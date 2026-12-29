import importlib.util,subprocess,time
from pathlib import Path
import numpy as np
from PIL import Image
spec=importlib.util.spec_from_file_location('extract','analysis/phase4c/extract.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
base=Path('D:/winter-birefnet-test/output/temporal')
out=Path('D:/winter-birefnet-test/output/preview-extension')
for sub in ['source','anchors','alpha','refined']:(out/sub).mkdir(parents=True,exist_ok=True)
start=time.time()
proc=subprocess.Popen(['ffmpeg','-v','error','-i','source/character.mp4','-vf','select=gte(n\\,158)','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
for n in range(159,239):
 data=proc.stdout.read(1280*720*3)
 if len(data)!=1280*720*3:raise RuntimeError('Incomplete source '+str(n))
 p=out/'source'/f'{n:03}.png'
 if not p.exists():Image.frombytes('RGB',(1280,720),data).save(p)
if proc.wait():raise RuntimeError('Decode failed')
anchors=[158]+list(range(159,239,4))+[238]
anchors=sorted(set(anchors))
model=m.session()
for n in anchors:
 if n==158:continue
 p=out/'anchors'/f'{n:03}.png'
 if not p.exists():
  model.predict(Image.open(out/'source'/f'{n:03}.png').convert('RGB'))[0].save(p)
 print('anchor',n,'seconds',round(time.time()-start,1),flush=True)
del model
def rgb(n):
 p=(base if n==158 else out)/'source'/f'{n:03}.png'
 return np.asarray(Image.open(p).convert('RGB'))
def alpha(n):
 p=(base if n==158 else out)/'anchors'/f'{n:03}.png'
 return np.asarray(Image.open(p).convert('L')).astype('float32')/255
for n in range(159,239):
 cur=rgb(n)
 if n in anchors:a=alpha(n)
 else:
  lo=max(k for k in anchors if k<n);hi=min(k for k in anchors if k>n)
  left,lc=m.motion_warp(alpha(lo),rgb(lo),cur)
  right,rc=m.motion_warp(alpha(hi),rgb(hi),cur)
  t=(n-lo)/(hi-lo);wl=(1-t)*np.maximum(lc,.01);wr=t*np.maximum(rc,.01)
  a=m.clean_mask((left*wl+right*wr)/(wl+wr))
 Image.fromarray(np.uint8(np.clip(a*255,0,255))).save(out/'alpha'/f'{n:03}.png')
 m.cutout(cur,a).save(out/'refined'/f'{n:03}.png')
print('DONE',len(anchors)-1,'new anchors',round(time.time()-start,1),flush=True)
