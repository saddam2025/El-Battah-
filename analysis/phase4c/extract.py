import os,sys,subprocess,time
from pathlib import Path
os.environ['REMBG_HOME']='D:/winter-birefnet-test/models'
os.environ.pop('U2NET_HOME',None)
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy import ndimage as ndi
import onnxruntime as ort
from rembg import new_session

ROOT=Path('analysis/phase4c')
MODEL=Path(os.environ['REMBG_HOME'])/'models/birefnet-general/birefnet-general.onnx'
SAMPLES=[1,2,20,33,34,40,41,46,50,56,57,65,66,80,85,86,95,96,101,115,129,130,135,136,146,150,158]
def session():
 if not MODEL.is_file() or MODEL.stat().st_size!=972666916: raise RuntimeError('Verified local model missing')
 opt=ort.SessionOptions()
 opt.intra_op_num_threads=4;opt.inter_op_num_threads=1
 opt.enable_cpu_mem_arena=False;opt.enable_mem_pattern=False
 return new_session('birefnet-general',sess_opts=opt,providers=['CPUExecutionProvider'])

def motion_warp(mask,prev,cur):
 # Backward block matching on low-resolution luminance, interpolated to source size.
 w,h=160,90
 def gray(rgb):
  return np.asarray(Image.fromarray(rgb).convert('L').resize((w,h),Image.Resampling.BILINEAR)).astype('float32')
 a,b=gray(prev),gray(cur)
 pad=np.pad(a,4,mode='edge')
 flow=np.zeros((15,20,2),np.float32); conf=np.zeros((15,20),np.float32)
 for iy in range(15):
  for ix in range(20):
   y,x=iy*6,ix*8
   block=b[y:y+6,x:x+8]
   best=1e20;bestd=(0,0);err=0
   for dy in range(-4,5):
    for dx in range(-4,5):
     e=float(np.abs(block-pad[y+4+dy:y+10+dy,x+4+dx:x+12+dx]).mean())
     cost=e+.35*(abs(dx)+abs(dy))
     if cost<best: best=cost;bestd=(dx,dy);err=e
   flow[iy,ix]=bestd;conf[iy,ix]=np.exp(-err/15)
 H,W=mask.shape
 def expand(x):
  return np.asarray(Image.fromarray(x.astype('float32')).resize((W,H),Image.Resampling.BILINEAR))
 dx,dy=expand(flow[:,:,0])*W/w,expand(flow[:,:,1])*H/h
 yy,xx=np.indices((H,W),dtype='float32')
 warped=ndi.map_coordinates(mask,[yy+dy,xx+dx],order=1,mode='nearest')
 return warped,expand(conf)

def clean_mask(raw):
 # Remove isolated regions while keeping the original soft boundary.
 core=raw>.5
 labels,n=ndi.label(core)
 if not n:return raw
 counts=np.bincount(labels.ravel());counts[0]=0
 main=labels==counts.argmax()
 support=ndi.binary_dilation(main,iterations=4)
 return raw*support

def stabilize(raw,previous,prev_rgb,rgb):
 if previous is None:return raw
 warped,confidence=motion_warp(previous,prev_rgb,rgb)
 # Limit blending to uncertain edges and plausible motion matches.
 uncertainty=4*raw*(1-raw)
 weight=.35*uncertainty*confidence
 return np.clip(raw*(1-weight)+warped*weight,0,1)

def cutout(rgb,alpha):
 # Estimate local foreground and studio background for fractional edge pixels.
 a=rgb.astype('float32')
 bg=np.broadcast_to(np.median(a[:,:24,:],axis=1)[:,None,:],a.shape)
 core=alpha>.96
 weight=ndi.gaussian_filter(core.astype('float32'),3)
 fg=np.stack([ndi.gaussian_filter(a[:,:,c]*core,3)/np.maximum(weight,.015) for c in range(3)],2)
 v=fg-bg
 estimate=np.clip(((a-bg)*v).sum(2)/np.maximum((v*v).sum(2),40),0,1)
 # Restrict decontamination to the model's existing soft edge.
 edge=(alpha>.02)&(alpha<.98)&(weight>.015)
 refined=np.where(edge,np.minimum(alpha,estimate),alpha)
 aa=refined[:,:,None]
 clean=np.where((aa>.02)&(aa<.98),np.clip((a-bg*(1-aa))/np.maximum(aa,.08),0,255),a)
 rgba=np.concatenate([clean,aa*255],2).astype('uint8')
 rgba[refined<.01,3]=0
 return Image.fromarray(rgba)

def main():
 full='--full' in sys.argv
 ids=list(range(1,159)) if full else SAMPLES
 dest=Path('D:/winter-birefnet-test/output/full') if full else ROOT/'sample'
 (dest/'raw').mkdir(parents=True,exist_ok=True)
 (dest/'refined').mkdir(exist_ok=True)
 (dest/'masks').mkdir(exist_ok=True)
 start=time.time()
 model=session()
 print('CPU session ready',round(time.time()-start,1),flush=True)
 expr='lt(n\\,158)' if full else '+'.join(f'eq(n\\,{n-1})' for n in ids)
 cmd=['ffmpeg','-v','error','-i','source/character.mp4','-vf',f'select={expr}','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-']
 proc=subprocess.Popen(cmd,stdout=subprocess.PIPE)
 prev=None;prev_rgb=None;last=0
 for n in ids:
  data=proc.stdout.read(1280*720*3)
  if len(data)!=1280*720*3: raise RuntimeError('Incomplete source frame')
  rgb=np.frombuffer(data,np.uint8).reshape(720,1280,3).copy()
  im=Image.fromarray(rgb)
  maskpath=dest/'masks'/f'{n:03}.png'
  samplemask=ROOT/'sample/masks'/f'{n:03}.png'
  if maskpath.exists(): mask=Image.open(maskpath).convert('L')
  elif full and samplemask.exists():
   mask=Image.open(samplemask).convert('L');mask.save(maskpath)
  else:
   mask=model.predict(im)[0].convert('L');mask.save(maskpath)
  raw=np.asarray(mask).astype('float32')/255
  naive=im.convert('RGBA');naive.putalpha(mask);naive.save(dest/'raw'/f'{n:03}.png')
  raw=clean_mask(raw)
  alpha=stabilize(raw,prev if n==last+1 else None,prev_rgb,rgb)
  cutout(rgb,alpha).save(dest/'refined'/f'{n:03}.png')
  prev=alpha;prev_rgb=rgb;last=n
  print('frame',n,'elapsed',round(time.time()-start,1),flush=True)
 if proc.wait():raise RuntimeError('FFmpeg failed')
if __name__=='__main__':main()
