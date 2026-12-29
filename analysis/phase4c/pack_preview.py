from pathlib import Path
from PIL import Image
import json,time
first=Path('D:/winter-birefnet-test/output/temporal-v2/refined')
last=Path('D:/winter-birefnet-test/output/preview-extension/refined')
out=Path('public/character/preview')
if out.exists():raise RuntimeError('Preview directory already exists; refusing to overwrite')
out.mkdir(parents=True)
frames=[]
for n in range(1,239):
 src=(first if n<=158 else last)/f'{n:03}.png'
 with Image.open(src) as im:
  if im.size!=(1280,720) or im.mode!='RGBA':raise RuntimeError(f'Invalid frame {n}')
  name=f'{n:03}.webp'
  im.save(out/name,format='WEBP',lossless=True,quality=100,method=2,exact=True)
 frames.append('/character/preview/'+name)
 print('packed',n,flush=True) if n%50==0 else None
(out/'manifest.json').write_text(json.dumps({'status':'preview','width':1280,'height':720,'frames':frames},indent=2)+'\n',encoding='utf-8')
print('Packed',len(frames))
