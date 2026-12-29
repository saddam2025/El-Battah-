import importlib.util,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
spec=importlib.util.spec_from_file_location('extract','analysis/phase4c/extract.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
out=Path('analysis/phase4c/preview-review');out.mkdir(exist_ok=True)
base=Path('D:/winter-birefnet-test/output/temporal')
ext=Path('D:/winter-birefnet-test/output/preview-extension')
v2=Path('D:/winter-birefnet-test/output/temporal-v2/refined')
preview=Path('public/character/preview')
def src(n):return Image.open((base if n<=158 else ext)/'source'/f'{n:03}.png').convert('RGB')
def cut(n):return Image.open(preview/f'{n:03}.webp').convert('RGBA')
def comp(n,color):
 im=cut(n);bg=Image.new('RGBA',im.size,color);bg.alpha_composite(im)
 return bg.convert('RGB')
for page,start in enumerate(range(1,239,40),1):
 ids=list(range(start,min(239,start+40)))
 sheet=Image.new('RGB',(1500,1120),'#253650');d=ImageDraw.Draw(sheet)
 for j,n in enumerate(ids):
  x=j%5*300;y=j//5*140
  for k,color in enumerate(['#253650','#dbe6f1']):
   thumb=comp(n,color).crop((280,0,1000,720)).resize((120,120),Image.Resampling.LANCZOS)
   sheet.paste(thumb,(x+k*145+5,y+17))
   d.text((x+k*145+5,y+2),f'{n:03} '+('dark' if k==0 else 'light'),fill='white')
 sheet.save(out/f'contact-{page:02}.jpg',quality=93)
# Source and preview edge crops at native size, with dark and light composites.
details=[(1,(420,25,850,180),'Ears'),(46,(370,260,870,460),'Whiskers'),(46,(760,440,910,620),'Paw'),
 (101,(550,510,770,690),'Feet'),(146,(650,500,900,640),'Tail'),(203,(420,150,900,380),'Look back'),(238,(550,500,900,710),'Final feet and tail')]
sheet=Image.new('RGB',(1500,len(details)*220),'#253650');d=ImageDraw.Draw(sheet)
for row,(n,box,label) in enumerate(details):
 for col,im in enumerate([src(n),comp(n,'#253650'),comp(n,'#dbe6f1')]):
  crop=im.crop(box);crop.thumbnail((490,195),Image.Resampling.LANCZOS)
  x=col*500;y=row*220
  d.text((x+4,y+2),f'{n:03} {label} '+['source','dark','light'][col],fill='white')
  sheet.paste(crop,(x+4,y+20))
sheet.save(out/'edge-details.jpg',quality=95)
def a(n):
 return np.asarray(cut(n).getchannel('A').resize((320,180),Image.Resampling.BILINEAR)).astype('float32')/255
def rgb(n):return np.asarray(src(n).resize((320,180),Image.Resampling.BILINEAR))
prev=a(1);prgb=rgb(1);rows=[]
for n in range(2,239):
 cur=a(n);crgb=rgb(n)
 warped,conf=m.motion_warp(prev,prgb,crgb)
 edge=ndi.binary_dilation(((cur>.03)&(cur<.97))|((warped>.03)&(warped<.97)),iterations=2)
 vals=np.abs(cur-warped)[edge]
 rows.append({'frame':n,'edge_mae':float(vals.mean()) if vals.size else 0,'edge_p95':float(np.quantile(vals,.95)) if vals.size else 0})
 prev=cur;prgb=crgb
worst=sorted(rows,key=lambda r:r['edge_mae'],reverse=True)[:10]
summary={'frames':238,'pairs':237,'mean_edge_mae':float(np.mean([r['edge_mae'] for r in rows])),
 'note':'Motion-compensated alpha difference at 320x180. Includes real motion, occlusions and tracking error; not a pure flicker score.',
 'worst_pairs':worst,'pairs_detail':rows}
(out/'temporal-metrics.json').write_text(json.dumps(summary,indent=2))
s=Image.new('RGB',(1440,1200),'#253650');d=ImageDraw.Draw(s)
for row,r in enumerate(worst[:6]):
 n=r['frame']
 for col,(idx,color) in enumerate([(n-1,'#253650'),(n,'#253650'),(n-1,'#dbe6f1'),(n,'#dbe6f1')]):
  thumb=comp(idx,color).crop((280,0,1000,720)).resize((185,185),Image.Resampling.LANCZOS)
  x=col*360;y=row*200
  s.paste(thumb,(x+60,y+15));d.text((x+5,y+2),f'{idx:03} pair MAE {r["edge_mae"]:.3f}',fill='white')
s.save(out/'worst-pairs.jpg',quality=94)
print('mean',summary['mean_edge_mae'],'worst',worst[:5],flush=True)
