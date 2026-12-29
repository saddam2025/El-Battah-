import importlib.util,time
from pathlib import Path
import numpy as np
from PIL import Image
spec=importlib.util.spec_from_file_location('extract','analysis/phase4c/extract.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
base=Path('D:/winter-birefnet-test/output/preview-extension')
out=Path('D:/winter-birefnet-test/output/preview-corrections')
for name in ['anchors','refined']:(out/name).mkdir(parents=True,exist_ok=True)
extra=[160,161,162,197,198,201,202]
anchors=sorted(set([158]+list(range(159,239,4))+[238]+extra))
def rgb(n):
 p=(Path('D:/winter-birefnet-test/output/temporal') if n==158 else base)/'source'/f'{n:03}.png'
 return np.asarray(Image.open(p).convert('RGB'))
def ap(n):
 if n==158:return Path('D:/winter-birefnet-test/output/temporal/anchors/158.png')
 if n in extra:return out/'anchors'/f'{n:03}.png'
 return base/'anchors'/f'{n:03}.png'
def alpha(n):return np.asarray(Image.open(ap(n)).convert('L')).astype('float32')/255
model=m.session()
for n in extra:
 if not ap(n).exists():model.predict(Image.fromarray(rgb(n)))[0].save(ap(n))
 print('anchor',n,flush=True)
del model
# Recompute only intervals affected by the added anchors.
affected=set(extra)
original=sorted(set([158]+list(range(159,239,4))+[238]))
for n in extra:
 lo=max(k for k in original if k<n);hi=min(k for k in original if k>n)
 affected.update(range(lo+1,hi))
for n in sorted(affected):
 cur=rgb(n)
 if n in anchors:a=alpha(n)
 else:
  lo=max(k for k in anchors if k<n);hi=min(k for k in anchors if k>n)
  left,lc=m.motion_warp(alpha(lo),rgb(lo),cur)
  right,rc=m.motion_warp(alpha(hi),rgb(hi),cur)
  t=(n-lo)/(hi-lo);wl=(1-t)*np.maximum(lc,.01);wr=t*np.maximum(rc,.01)
  a=m.clean_mask((left*wl+right*wr)/(wl+wr))
 m.cutout(cur,a).save(out/'refined'/f'{n:03}.png')
print('DONE corrected',len(affected),flush=True)
