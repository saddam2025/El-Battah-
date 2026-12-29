import importlib.util,json,time
from pathlib import Path
import numpy as np
from PIL import Image
spec=importlib.util.spec_from_file_location('extract','analysis/phase4c/extract.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
base=Path('D:/winter-birefnet-test/output/temporal')
out=Path('D:/winter-birefnet-test/output/temporal-v2')
for name in ['anchors','alpha','refined']:(out/name).mkdir(parents=True,exist_ok=True)
metrics=json.loads(Path('analysis/phase4c/temporal-metrics.json').read_text())
worst=[r['frame'] for r in metrics['worst_pairs']]
anchors=set(int(p.stem) for p in (base/'anchors').glob('*.png'))
anchors.update(worst);anchors.update(n-1 for n in worst)
anchors=sorted(anchors)
def rgb(n):return np.asarray(Image.open(base/'source'/f'{n:03}.png').convert('RGB'))
def anchor_path(n):
 p=out/'anchors'/f'{n:03}.png'
 return p if p.exists() else base/'anchors'/f'{n:03}.png'
def alpha(n):return np.asarray(Image.open(anchor_path(n)).convert('L')).astype('float32')/255
start=time.time();model=m.session()
for n in anchors:
 if anchor_path(n).exists():continue
 model.predict(Image.fromarray(rgb(n)))[0].save(out/'anchors'/f'{n:03}.png')
 print('extra anchor',n,round(time.time()-start,1),flush=True)
del model
for n in range(1,159):
 cur=rgb(n)
 if n in anchors:a=alpha(n)
 else:
  lo=max(k for k in anchors if k<n);hi=min(k for k in anchors if k>n)
  left,lc=m.motion_warp(alpha(lo),rgb(lo),cur)
  right,rc=m.motion_warp(alpha(hi),rgb(hi),cur)
  t=(n-lo)/(hi-lo)
  wl=(1-t)*np.maximum(lc,.01);wr=t*np.maximum(rc,.01)
  a=m.clean_mask((left*wl+right*wr)/(wl+wr))
 Image.fromarray(np.uint8(np.clip(a*255,0,255))).save(out/'alpha'/f'{n:03}.png')
 m.cutout(cur,a).save(out/'refined'/f'{n:03}.png')
 if n%25==0:print('refined',n,round(time.time()-start,1),flush=True)
print('DONE',len(anchors),flush=True)
