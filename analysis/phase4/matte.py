import subprocess, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
out=Path('analysis/phase4')
# Fixed crop encloses all observed character positions. Coordinates retained in manifest.
BOX=(280,0,1000,720)
def blur(a,r):
 return np.asarray(Image.fromarray(np.uint8(np.clip(a,0,255))).filter(ImageFilter.GaussianBlur(r))).astype('float32')
def warp_previous(prev, current, previous):
 # Block matching on reduced RGB images, followed by bilinear flow interpolation.
 h,w=90,90
 def small(a): return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BILINEAR)).astype('float32')
 c,p=small(current),small(previous)
 pad=np.pad(p,((5,5),(5,5),(0,0)),mode='edge')
 flow=np.zeros((15,15,2),np.float32)
 for iy in range(15):
  for ix in range(15):
   y,x=iy*6,ix*6
   block=c[y:y+6,x:x+6]
   best=1e20
   for dy in range(-4,5):
    for dx in range(-4,5):
     candidate=pad[y+5+dy:y+11+dy,x+5+dx:x+11+dx]
     cost=np.mean(np.abs(block-candidate))+.10*(abs(dx)+abs(dy))
     if cost<best: best=cost; flow[iy,ix]=[dx,dy]
 H,W=prev.shape
 def expand(a):
  return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BILINEAR))
 dx,dy=expand(flow[:,:,0])*W/w,expand(flow[:,:,1])*H/h
 yy,xx=np.indices((H,W),dtype='float32')
 xx=np.clip(xx+dx,0,W-1); yy=np.clip(yy+dy,0,H-1)
 x0=xx.astype(int);y0=yy.astype(int);x1=np.minimum(x0+1,W-1);y1=np.minimum(y0+1,H-1)
 fx=xx-x0;fy=yy-y0
 return (prev[y0,x0]*(1-fx)*(1-fy)+prev[y0,x1]*fx*(1-fy)+prev[y1,x0]*(1-fx)*fy+prev[y1,x1]*fx*fy).astype('float32')
def matte(rgb):
 a=rgb.astype('float32'); r,g,b=a.transpose(2,0,1)
 chroma=a.max(2)-a.min(2)
 seed=((chroma>32)&(r>b+12)&(r>g+3)).astype('uint8')*255
 mask=Image.fromarray(seed).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
 ImageDraw.floodfill(mask,(0,0),128)
 m=np.asarray(mask)
 m=Image.fromarray(np.where(m==128,0,255).astype('uint8'))
 # Interior is opaque. Estimate foreground color in a narrow boundary band.
 core=np.asarray(m.filter(ImageFilter.MinFilter(9))).astype('float32')/255
 support=np.asarray(m.filter(ImageFilter.MaxFilter(7))).astype('float32')/255
 weight=blur(core*255,4)/255
 fg=np.stack([blur(a[:,:,i]*core,4)/np.maximum(weight,.015) for i in range(3)],2)
 # Background estimate from the clean studio area along the same scanline.
 bg=np.broadcast_to(np.median(a[:,:12,:],axis=1)[:,None,:],a.shape)
 v=fg-bg
 alpha=np.clip(((a-bg)*v).sum(2)/np.maximum((v*v).sum(2),20),0,1)
 alpha=np.maximum(core,alpha*support)
 return alpha.astype('float32'),bg
def main():
 if '--test' not in sys.argv:
  raise SystemExit('This script produces review samples only. Pass --test.')
 indices=list(range(32,48))+list(range(72,84))+list(range(132,144)) if '--test' in sys.argv else list(range(238))
 expr='+'.join(f'eq(n\\,{i})' for i in indices)
 cmd=['ffmpeg','-v','error','-i','source/character.mp4','-vf',f'select={expr},crop=720:720:280:0','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-']
 proc=subprocess.Popen(cmd,stdout=subprocess.PIPE)
 prev=None;prev_rgb=None;last=-2;sheet=Image.new('RGB',(1000,((len(indices)+4)//5)*160),'#253650');draw=ImageDraw.Draw(sheet)
 dest=out/'test'
 dest.mkdir(parents=True,exist_ok=True)
 for j,i in enumerate(indices):
  raw=proc.stdout.read(720*720*3)
  if len(raw)!=720*720*3: raise RuntimeError('Incomplete decoded frame')
  rgb=np.frombuffer(raw,np.uint8).reshape(720,720,3).copy()
  alpha,bg=matte(rgb)
  if prev is not None and i==last+1:
   warped=warp_previous(prev,rgb,prev_rgb)
   # Blend only in the uncertain boundary band.
   uncertainty=4*alpha*(1-alpha)
   alpha=alpha*(1-.35*uncertainty)+warped*(.35*uncertainty)
  prev=alpha;prev_rgb=rgb;last=i
  a=alpha[:,:,None]
  clean=np.clip((rgb.astype('float32')-bg*(1-a))/np.maximum(a,.08),0,255)
  rgba=np.concatenate([clean,np.clip(a*255,0,255)],2).astype('uint8')
  im=Image.fromarray(rgba)
  im.save(dest/f'{i+1:03}.webp',quality=93,method=4)
  if '--test' in sys.argv:
   dark=Image.new('RGBA',im.size,'#253650');dark.alpha_composite(im)
   light=Image.new('RGBA',im.size,'#dbe6f1');light.alpha_composite(im)
   pair=Image.new('RGB',(400,140))
   for k,comp in enumerate([dark,light]):
    crop=comp.crop((30,0,700,720));crop.thumbnail((195,140));pair.paste(crop.convert('RGB'),(k*200,0))
   x=j%5*200;y=j//5*160
   sheet.paste(pair.resize((200,140)),(x,y));draw.text((x+3,y+140),str(i+1),fill='white')
 if proc.wait()!=0: raise RuntimeError('ffmpeg failed')
 if '--test' in sys.argv: sheet.save(out/'matting-test.jpg',quality=92)
if __name__=='__main__': main()
