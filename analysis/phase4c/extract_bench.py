import os
os.environ['REMBG_HOME']='D:/winter-birefnet-test/models'
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from rembg import new_session,remove
import onnxruntime as ort
opt=ort.SessionOptions()
opt.intra_op_num_threads=4
model=Path(os.environ['REMBG_HOME'])/'models/birefnet-general/birefnet-general.onnx'
if not model.is_file(): raise RuntimeError('Local BiRefNet model missing')
session=new_session('birefnet-general',sess_opts=opt,providers=['CPUExecutionProvider'])
im=Image.open('public/assets/environment/bench.png').convert('RGB')
mask=np.asarray(remove(im,session=session,only_mask=True)).astype(float)/255
rgb=np.asarray(im).astype(float)
r,g,b=rgb.transpose(2,0,1)
# Suppress green-screen pixels, including gaps between slats.
green=np.maximum(0,g-np.maximum(r,b))
alpha=mask*(1-np.clip((green-8)/45,0,1))
alpha[alpha<.025]=0
# Despill only green-dominant pixels near the extracted edge.
rgb[:,:,1]=g-np.maximum(0,g-np.maximum(r,b)-5)*np.clip(1-alpha+.25,0,1)
rgba=np.dstack([np.clip(rgb,0,255).astype('uint8'),np.round(alpha*255).astype('uint8')])
out=Image.fromarray(rgba,'RGBA')
box=out.getchannel('A').getbbox()
if not box: raise RuntimeError('Empty extraction')
out=out.crop(box)
out.save('public/assets/environment/bench.webp',quality=94,method=6)
print('Extracted',out.size,box)
