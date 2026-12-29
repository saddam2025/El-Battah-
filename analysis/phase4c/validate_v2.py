import importlib.util,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
spec=importlib.util.spec_from_file_location('extraction','analysis/phase4c/extract.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
root=Path('D:/winter-birefnet-test/output/temporal-v2')
base=Path('D:/winter-birefnet-test/output/temporal')
out=Path('analysis/phase4c')
def im(sub,n):return Image.open((base if sub=='source' else root)/sub/f'{n:03}.png')
def small_alpha(n):
 return np.asarray(im('refined',n).getchannel('A').resize((320,180),Image.Resampling.BILINEAR)).astype('float32')/255
def small_rgb(n):return np.asarray(im('source',n).convert('RGB').resize((320,180),Image.Resampling.BILINEAR))
rows=[]
prev=small_alpha(1);prgb=small_rgb(1)
for n in range(2,159):
 cur=small_alpha(n);rgb=small_rgb(n)
 warped,conf=m.motion_warp(prev,prgb,rgb)
 edge=ndi.binary_dilation(((cur>.03)&(cur<.97))|((warped>.03)&(warped<.97)),iterations=2)
 err=np.abs(cur-warped)
 vals=err[edge]
 rows.append({'frame':n,'edge_mae':float(vals.mean()) if vals.size else 0,'edge_p95':float(np.quantile(vals,.95)) if vals.size else 0,'low_confidence_fraction':float((conf[edge]<.3).mean()) if vals.size else 0})
 prev=cur;prgb=rgb
summary={'frames':158,'pairs':157,'mean_edge_mae':float(np.mean([r['edge_mae'] for r in rows])),
 'worst_pairs':sorted(rows,key=lambda x:x['edge_mae'],reverse=True)[:10],
 'note':'Block-motion-compensated alpha differences at 320x180. Includes motion estimation error and real occlusions; not a ground-truth flicker score.',
 'pairs_detail':rows}
(out/'temporal-metrics-v2.json').write_text(json.dumps(summary,indent=2))
print('mean edge MAE',summary['mean_edge_mae'],'worst',summary['worst_pairs'][:3],flush=True)
# Consecutive frames, fixed crop, equal scale. Each row is one action.
groups=[('Idle',[1,2,3,4]),('Invitation',[40,41,42,43]),('Turn',[63,64,65,66]),('Walk',[94,95,96,97]),('Look back',[134,135,136,137])]
sheet=Image.new('RGB',(1600,1060),'#253650');d=ImageDraw.Draw(sheet)
for row,(label,nums) in enumerate(groups):
 d.text((5,row*212+4),label,fill='white')
 for col,n in enumerate(nums):
  rgba=im('refined',n).convert('RGBA')
  for k,color in enumerate(['#253650','#dbe6f1']):
   bg=Image.new('RGBA',rgba.size,color);bg.alpha_composite(rgba)
   crop=bg.crop((280,0,1000,720)).resize((180,180),Image.Resampling.LANCZOS)
   x=col*400+k*190+5;y=row*212+24
   sheet.paste(crop.convert('RGB'),(x,y));d.text((x+2,y+2),f'{n:03}',fill='white' if k==0 else '#14243a')
sheet.save(out/'consecutive-review-v2.jpg',quality=94)
# Native detail crops, raw model mask vs refined composite.
details=[(1,(420,25,850,180),'Ears'),(46,(370,260,870,460),'Face'),(46,(760,440,910,620),'Paw'),(101,(550,510,770,690),'Feet'),(146,(650,500,900,640),'Tail')]
detail=Image.new('RGB',(1500,1100),'#253650');d=ImageDraw.Draw(detail)
y=0
for n,box,label in details:
 src=im('source',n).convert('RGB').crop(box)
 alpha=im('alpha',n).convert('L')
 raw=im('source',n).convert('RGBA');raw.putalpha(alpha)
 ref=im('refined',n).convert('RGBA')
 for col,(name,rgba,color) in enumerate([('Source',None,None),('Raw alpha',raw,'#253650'),('Refined dark',ref,'#253650'),('Refined light',ref,'#dbe6f1')]):
  if rgba is None:crop=src
  else:
   bg=Image.new('RGBA',rgba.size,color);bg.alpha_composite(rgba);crop=bg.convert('RGB').crop(box)
  x=col*375
  d.text((x+5,y+2),f'{n:03} {label} {name}',fill='white')
  crop.thumbnail((370,185),Image.Resampling.LANCZOS)
  detail.paste(crop,(x+5,y+18))
 y+=215
detail.save(out/'edge-details-v2.jpg',quality=95)
