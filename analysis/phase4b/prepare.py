import subprocess
from PIL import Image,ImageDraw
from pathlib import Path
p=Path('analysis/phase4b')
ids=[1,2,46,47,64,65,101,102,146,147]
expr='+'.join(f'eq(n\\,{i-1})' for i in ids)
raw=subprocess.check_output(['ffmpeg','-v','error','-i','source/character.mp4','-vf',f'select={expr},crop=720:720:280:0','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
for j,n in enumerate(ids):
 im=Image.frombytes('RGB',(720,720),raw[j*720*720*3:(j+1)*720*720*3])
 im.save(p/f'source-{n:03}.png')
 if j%2==0:
  d=ImageDraw.Draw(im,'RGBA')
  for k in range(0,720,50):
   d.line((k,0,k,720),fill=(30,80,120,65));d.line((0,k,720,k),fill=(30,80,120,65))
   d.text((k+2,2),str(k),fill=(0,40,80,255));d.text((2,k+2),str(k),fill=(0,40,80,255))
  im.save(p/f'grid-{n:03}.png')
