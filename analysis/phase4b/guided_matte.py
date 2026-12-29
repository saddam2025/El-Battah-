import sys,importlib.util
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
p=Path('analysis/phase4b')
spec=importlib.util.spec_from_file_location('previous','analysis/phase4/matte.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
# Manually traced silhouettes in the fixed 720x720 source crop.
polys={
1:[(170,47),(211,64),(275,96),(300,77),(345,63),(400,62),(455,77),(487,108),(596,87),(592,133),(583,182),(566,226),(580,263),(577,312),(568,332),(582,350),(566,380),(541,405),(507,426),(490,444),(503,468),(522,507),(540,551),(543,569),(534,593),(541,608),(531,632),(514,644),(491,644),(479,634),(462,649),(462,678),(454,693),(435,700),(406,699),(391,688),(386,663),(337,660),(323,680),(307,695),(274,700),(254,692),(246,678),(250,649),(238,629),(222,632),(202,626),(185,611),(175,582),(173,555),(185,527),(204,487),(222,453),(214,430),(184,403),(165,377),(149,349),(146,320),(158,295),(156,268),(164,223),(172,196),(164,161),(165,102)],
46:[(42,151),(146,153),(164,126),(204,96),(256,74),(306,70),(346,81),(445,16),(466,59),(482,112),(485,155),(508,191),(521,235),(517,258),(539,258),(530,293),(517,329),(497,358),(466,389),(483,411),(488,450),(520,466),(544,462),(565,470),(584,491),(594,510),(589,534),(573,550),(549,563),(520,564),(488,550),(483,595),(465,627),(453,649),(466,670),(468,687),(455,699),(420,701),(395,692),(389,663),(333,660),(326,683),(309,696),(276,700),(252,690),(244,668),(251,639),(238,618),(223,639),(199,642),(185,627),(183,598),(184,568),(196,530),(212,499),(223,478),(192,461),(164,438),(128,408),(127,393),(110,367),(101,332),(102,294),(108,264),(87,228),(64,193)],
64:[(181,44),(244,68),(280,53),(322,43),(373,46),(414,68),(449,118),(469,174),(478,231),(488,247),(480,298),(461,316),(444,354),(437,376),(450,397),(448,420),(470,456),(493,493),(514,463),(517,423),(509,395),(517,370),(537,362),(560,378),(580,412),(591,454),(581,497),(558,532),(510,552),(497,580),(491,618),(479,651),(480,705),(467,719),(418,719),(405,705),(405,677),(387,649),(362,654),(333,651),(309,636),(299,618),(270,602),(255,574),(249,526),(232,519),(232,483),(219,461),(220,438),(230,415),(199,404),(176,387),(160,364),(151,336),(151,294),(146,257),(146,222),(129,211),(131,181),(141,144),(160,134),(182,99),(207,86)],
101:[(238,112),(300,129),(323,116),(353,109),(385,111),(421,128),(488,115),(486,202),(490,245),(498,263),(486,288),(461,311),(437,324),(448,340),(446,361),(465,392),(480,421),(486,447),(477,466),(456,474),(457,514),(445,525),(445,550),(450,576),(445,604),(425,620),(423,650),(414,663),(383,666),(366,657),(365,635),(345,628),(332,632),(304,627),(293,605),(282,578),(279,543),(281,515),(277,480),(267,491),(260,512),(247,522),(229,517),(221,500),(222,478),(227,454),(241,428),(262,394),(280,370),(280,344),(287,325),(263,312),(242,289),(230,267),(237,244),(239,206)],
146:[(239,120),(295,137),(321,125),(358,120),(393,124),(454,121),(462,165),(458,213),(466,244),(457,281),(439,310),(426,337),(430,373),(420,391),(431,427),(448,466),(457,511),(446,524),(480,544),(507,549),(530,538),(553,531),(569,539),(578,555),(569,574),(546,593),(519,602),(480,600),(443,583),(433,615),(430,643),(417,657),(391,660),(371,651),(367,632),(356,653),(340,662),(319,659),(310,644),(311,623),(294,605),(282,580),(281,551),(283,533),(268,535),(258,522),(263,499),(273,478),(270,450),(273,421),(269,402),(268,381),(279,364),(250,349),(233,330),(222,305),(220,274),(223,245),(219,230),(224,195),(239,166)]
}
def smooth_mask(points):
 scale=3
 im=Image.new('L',(720*scale,720*scale))
 ImageDraw.Draw(im).polygon([(x*scale,y*scale) for x,y in points],fill=255)
 return np.asarray(im.resize((720,720),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.1))).astype('float32')/255
def refine(rgb,alpha):
 # Keep the traced interior intact. Suppress background-like pixels only near the contour.
 a=rgb.astype('float32')
 bg=np.broadcast_to(np.median(a[:,:12,:],axis=1)[:,None,:],a.shape)
 mask=Image.fromarray(np.uint8(np.clip(alpha*255,0,255)))
 inner=np.asarray(mask.filter(ImageFilter.MinFilter(7))).astype('float32')/255
 outer=np.asarray(mask.filter(ImageFilter.MaxFilter(7))).astype('float32')/255
 weight=np.asarray(Image.fromarray(np.uint8(inner*255)).filter(ImageFilter.GaussianBlur(3))).astype('float32')/255
 fg=np.stack([mod.blur(a[:,:,c]*inner,3)/np.maximum(weight,.02) for c in range(3)],2)
 v=fg-bg
 estimate=np.clip(((a-bg)*v).sum(2)/np.maximum((v*v).sum(2),30),0,1)
 edge=(outer-inner)
 result=np.maximum(inner,alpha*(1-edge)+np.minimum(alpha,estimate)*edge)
 # Decontaminate partially transparent boundary pixels only.
 aa=result[:,:,None]
 clean=np.where((aa>.02)&(aa<.99),np.clip((a-bg*(1-aa))/np.maximum(aa,.08),0,255),a)
 return Image.fromarray(np.concatenate([clean,aa*255],2).astype('uint8'))
def run():
 out=p/'guided';out.mkdir(exist_ok=True)
 sheet=Image.new('RGB',(960,1200),'#26364b');d=ImageDraw.Draw(sheet)
 for row,(n,points) in enumerate(polys.items()):
  im=np.asarray(Image.open(p/f'source-{n:03}.png').convert('RGB'))
  nxt=np.asarray(Image.open(p/f'source-{n+1:03}.png').convert('RGB'))
  alpha=smooth_mask(points)
  warped=mod.warp_previous(alpha, nxt, im)
  for col,(num,rgb,mask) in enumerate([(n,im,alpha),(n+1,nxt,warped)]):
   rgba=refine(rgb,mask)
   rgba.save(out/f'{num:03}.png')
   for k,color in enumerate(['#253650','#dbe6f1']):
    bg=Image.new('RGBA',rgba.size,color);bg.alpha_composite(rgba)
    thumb=bg.convert('RGB').resize((240,240),Image.Resampling.LANCZOS)
    x=(col*2+k)*240;y=row*240
    sheet.paste(thumb,(x,y));d.text((x+5,y+5),f'{num:03} '+('dark' if k==0 else 'light'),fill=('#fff' if k==0 else '#14243a'))
 sheet.save(p/'guided-comparison.jpg',quality=94)
if __name__=='__main__':run()
