from PIL import Image,ImageDraw
from pathlib import Path
p=Path('public/character/preview');base=Path('D:/winter-birefnet-test/output/temporal');ext=Path('D:/winter-birefnet-test/output/preview-extension')
items=[(161,160,(500,480,840,720),'Feet'),(202,201,(480,80,840,390),'Face'),(198,197,(500,450,860,710),'Feet'),(63,62,(420,80,850,440),'Whiskers'),(75,74,(540,440,940,710),'Tail')]
s=Image.new('RGB',(1800,1900),'#253650');d=ImageDraw.Draw(s)
for row,(n,prev,box,label) in enumerate(items):
 for col,(idx,color) in enumerate([(n,None),(n,'#253650'),(n,'#dbe6f1'),(prev,'#253650')]):
  if color is None:im=Image.open((base if idx<=158 else ext)/'source'/f'{idx:03}.png').convert('RGB')
  else:
   a=Image.open(p/f'{idx:03}.webp').convert('RGBA');b=Image.new('RGBA',a.size,color);b.alpha_composite(a);im=b.convert('RGB')
  crop=im.crop(box);crop.thumbnail((440,345),Image.Resampling.LANCZOS)
  x=col*450;y=row*375
  s.paste(crop,(x+5,y+20));d.text((x+5,y+2),f'{idx:03} {label} '+('source' if color is None else 'dark' if color=='#253650' else 'light'),fill='white')
s.save('analysis/phase4c/preview-review/worst-edge-details.jpg',quality=95)
