import subprocess,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from PIL import ImageOps, ImageDraw
out=Path('analysis/phase2')
indices=[0,20,35,45,55,62,75,90,110,128,135,145,155,165,185,198,210,220,237]
expr='+'.join(f'eq(n\\,{i})' for i in indices)
raw=subprocess.check_output(['ffmpeg','-v','error','-i','source/character.mp4','-vf',f"select={expr}",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
size=1280*720*3
def extract(rgb):
 r,g,b=rgb.astype(float).transpose(2,0,1)
 chroma=np.maximum.reduce([r,g,b])-np.minimum.reduce([r,g,b])
 # Warm color seed with conservative saturation threshold, connected component.
 seed=(chroma>24)&(r>b+12)&(r>g+3)
 mask=Image.fromarray((seed*255).astype('uint8'))
 mask=mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
 flooded=mask.copy()
 ImageDraw.floodfill(flooded,(0,0),128)
 arr=np.asarray(flooded)
 filled=Image.fromarray(np.where(arr==128,0,255).astype('uint8'))
 alpha=filled.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.1))
 return alpha
sheet=Image.new('RGB',(1000,((len(indices)+3)//4)*180),'#202631')
d=ImageDraw.Draw(sheet)
for j,i in enumerate(indices):
 rgb=np.frombuffer(raw[j*size:(j+1)*size],dtype='uint8').reshape(720,1280,3)
 im=Image.fromarray(rgb); a=extract(rgb); rgba=im.copy();rgba.putalpha(a)
 rgba.save(out/f'test-{i+1:03}.png')
 # Crop to character region for legibility in review only
 bbox=a.getbbox()
 if bbox:
  l,t,r,b=bbox; box=(max(0,l-20),max(0,t-20),min(1280,r+20),min(720,b+20))
 else: box=(0,0,1280,720)
 bg=Image.new('RGBA',im.size,(25,43,68,255)); bg.alpha_composite(rgba)
 crop=bg.crop(box);crop.thumbnail((240,150))
 x=j%4*250;y=j//4*180
 sheet.paste(crop.convert('RGB'),(x+(250-crop.width)//2,y));d.text((x+6,y+155),f'Frame {i+1}  bbox {bbox}',fill='white')
sheet.save(out/'extraction-review.jpg',quality=92)
