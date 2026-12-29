from PIL import Image,ImageDraw,ImageFilter
import random,math
from pathlib import Path
R=random.Random(419)
S=2;W,H=1200,900
out=Path('public/assets/trees/silver-birch-preview')
def canvas():return Image.new('RGBA',(W*S,H*S))
def pts(p):return [(round(x*S),round(y*S)) for x,y in p]
def poly(d,p,c):d.polygon(pts(p),fill=c)
def line(d,p,c,w):d.line(pts(p),fill=c,width=max(1,round(w*S)),joint='curve')
def bez(a,b,c,e,n=36):
 return [tuple((1-t)**3*a[j]+3*(1-t)**2*t*b[j]+3*(1-t)*t*t*c[j]+t**3*e[j] for j in range(2)) for t in (i/n for i in range(n+1))]
def ribbon(d,p,base,tip,col):
 left=[];right=[]
 for i,(x,y) in enumerate(p):
  a=p[max(0,i-1)];b=p[min(len(p)-1,i+1)]
  dx,dy=b[0]-a[0],b[1]-a[1];l=max(.01,math.hypot(dx,dy))
  w=(base*(1-i/(len(p)-1))+tip*i/(len(p)-1))/2
  left.append((x-dy/l*w,y+dx/l*w));right.append((x+dy/l*w,y-dx/l*w))
 poly(d,left+right[::-1],col)
def save(im,name):
 im.resize((W,H),Image.Resampling.LANCZOS).save(out/(name+'.webp'),quality=94,method=4,exact=True)
# Branch endpoints describe an uneven, spreading crown.
branches=[
 ((586,620),(496,491),(309,407),(119,333),43),
 ((589,570),(496,440),(370,353),(243,228),38),
 ((605,542),(551,419),(482,284),(426,158),32),
 ((610,515),(622,402),(606,267),(632,126),30),
 ((622,554),(703,435),(773,289),(853,177),39),
 ((633,590),(757,476),(927,403),(1085,299),44),
 ((638,627),(769,501),(945,431),(1090,365),36)]
wood=canvas();d=ImageDraw.Draw(wood)
# Exposed root flares and substantial, irregular trunk.
for end,mid,w in [((438,812),(531,772),31),((496,826),(555,780),29),((727,819),(651,773),33),((778,803),(667,768),26)]:
 p=bez((606,736),(603,777),mid,end)
 ribbon(d,p,w,2,'#382b35')
 line(d,p[10:],'#57404a',3)
trunk=[(488,802),(536,780),(551,729),(555,667),(565,605),(554,555),(574,499),(594,468),(629,486),(650,537),(644,591),(637,651),(651,729),(667,777),(715,802),(659,813),(610,807),(568,820)]
poly(d,trunk,'#382a34')
poly(d,[(537,790),(561,734),(570,655),(576,602),(566,553),(594,492),(616,509),(605,605),(599,681),(608,758),(636,799),(581,806)],'#513642')
poly(d,[(559,787),(580,716),(582,643),(592,583),(583,541),(600,506),(609,550),(603,642),(597,722),(611,788)],'#68434a')
# Bark striations clipped to the trunk.
tex=canvas();td=ImageDraw.Draw(tex)
for i in range(390):
 x=R.uniform(540,657);y=R.uniform(490,805);length=R.uniform(5,57)
 p=bez((x,y),(x+R.uniform(-6,6),y+length*.3),(x+R.uniform(-9,9),y+length*.7),(x+R.uniform(-7,7),y+length),8)
 line(td,p,R.choice(['#251f2c','#77515a','#8a5960','#41313b','#59404b']),R.uniform(.5,2.5))
mask=Image.new('L',wood.size);ImageDraw.Draw(mask).polygon(pts(trunk),fill=255)
wood.alpha_composite(Image.composite(tex,Image.new('RGBA',wood.size),mask))
for a,b,c,e,w in branches:
 p=bez(a,b,c,e)
 ribbon(d,p,w,4,'#382a31')
 ribbon(d,[(x-1,y-3) for x,y in p],w*.55,1,'#60404a')
 line(d,[(x,y-3) for x,y in p[5:]],'#78515a',1.5)
 bark=random.Random(int(e[0]))
 for j in range(35):
  start=bark.randint(1,29);stop=min(36,start+bark.randint(3,9))
  offset=bark.uniform(-.36,.36)
  marks=[(x,y+offset*(w*(1-k/36)+4*k/36)) for k,(x,y) in enumerate(p) if start<=k<=stop]
  line(d,marks,bark.choice(['#2d242d','#80545a','#4b333d','#69434a']),bark.uniform(.5,1.5))
 # Snow follows the upper surface in broken patches.
 for j in range(3):
  st=R.randint(8,29);seg=p[st:min(st+R.randint(3,8),36)]
  line(d,[(x,y-w*(1-k/36)*.24-2) for k,(x,y) in enumerate(p) if k>=st and k<st+len(seg)],'#b9c9d7',R.uniform(1.7,3.5))
 for k in [13,20,27]:
  x,y=p[k];sgn=-1 if e[0]<600 else 1
  end=(x+sgn*R.uniform(35,75),y-R.uniform(45,95))
  q=bez((x,y),(x+sgn*15,y-20),(end[0]-sgn*15,end[1]+12),end,18)
  ribbon(d,q,9,1,'#49313d')
# Patches on roots and trunk, leaving bark visible.
for p in [[(544,778),(555,767),(566,770),(578,779),(565,784)],[(630,792),(645,784),(661,791),(678,797),(654,800)],[(563,650),(568,634),(571,644),(568,661)],[(579,562),(586,548),(592,550),(588,559)]]:
 poly(d,p,'#bac9d7')
save(wood,'wood')
# Cluster centres define an irregular flattened canopy. Depth uses independent clusters.
centres=[]
for row,(y,x0,x1,count) in enumerate([(136,420,780,11),(180,290,905,18),(232,195,1010,23),(285,111,1080,27),(337,73,1130,30),(391,124,1095,28),(431,235,1000,23),(462,320,910,19),(482,430,795,11)]):
 for j in range(count):
  x=x0+(x1-x0)*(j+.5)/count+R.uniform(-20,20)
  centres.append((x,y+R.uniform(-20,20),R.uniform(25,52),R.uniform(16,32)))
def leaf(d,x,y,length,width,ang,col):
 ux,uy=math.cos(ang),math.sin(ang);vx,vy=-uy,ux
 p=[(x-ux*length*.52,y-uy*length*.52),(x+vx*width*.52,y+vy*width*.52),
    (x+ux*length*.54,y+uy*length*.54),(x-vx*width*.5,y-vy*width*.5)]
 poly(d,p,col)
palettes=[
 ['#84163d','#a01b48','#b21e51','#c32259','#d12b62'],
 ['#b51d51','#cf285f','#df356e','#eb467d','#f15b8c'],
 ['#d62c65','#e64077','#f25386','#fa719e','#ff93b2','#ffb0c8']]
for layer in range(3):
 im=canvas();d=ImageDraw.Draw(im)
 if layer==0:
  glow=canvas();gd=ImageDraw.Draw(glow)
  for radius in range(155,0,-2):
   a=int(34*(1-radius/155)**1.7)
   gd.ellipse((int((590-radius)*S),int((276-radius*.62)*S),int((590+radius)*S),int((276+radius*.62)*S)),fill=(231,241,249,a))
  im.alpha_composite(glow);d=ImageDraw.Draw(im)
 for cx,cy,rx,ry in centres:
  if layer==2 and R.random()<.17:continue
  ox=R.uniform(-10,10);oy=R.uniform(-9,9)+(layer-1)*5
  number=[120,110,85][layer]
  for _ in range(number):
   theta=R.random()*math.tau;rad=math.sqrt(R.random())
   x=cx+ox+math.cos(theta)*rx*rad
   y=cy+oy+math.sin(theta)*ry*rad
   col=R.choice(palettes[layer])
   leaf(d,x,y,R.uniform(3.5,8.5),R.uniform(2,4.5),R.uniform(0,math.tau),col)
  # A few tiny five-petal blossoms catch the moonlight.
  if layer==2:
   for _ in range(3):
    x=cx+R.uniform(-rx*.6,rx*.6);y=cy+R.uniform(-ry*.6,ry*.6)
    angle=R.random()*math.tau
    for k in range(5):
     t=angle+k*math.tau/5
     leaf(d,x+math.cos(t)*2.8,y+math.sin(t)*2.8,4.5,2.8,t,R.choice(['#ff9fba','#ffc0d1','#f783a8']))
    d.ellipse(tuple(round(v*S) for v in (x-1,y-1,x+1,y+1)),fill='#f9d6dc')
 save(im,['canopy-back','canopy-middle','canopy-front'][layer])
ground=canvas();d=ImageDraw.Draw(ground)
for _ in range(95):
 x=R.gauss(606,165);y=R.gauss(811,14)
 if not 766<y<846:continue
 leaf(d,x,y,R.uniform(2,5),R.uniform(1.5,3.2),R.random()*math.tau,R.choice(['#cc4973','#e76891','#f28eaa','#b73d65']))
save(ground,'petals')
# Review image on a winter backdrop.
scene=Image.new('RGBA',(W,H),'#304965')
for name in ['canopy-back','wood','canopy-middle','canopy-front','petals']:
 scene.alpha_composite(Image.open(out/(name+'.webp')).convert('RGBA'))
scene.convert('RGB').resize((900,675),Image.Resampling.LANCZOS).save('analysis/tree-prototype/silver-birch-review.jpg',quality=95)

# Small, subdued woodland trees for the distant layer.
for variant in range(3):
 im=Image.new('RGBA',(800,720));d=ImageDraw.Draw(im)
 trunk=bez((198,328),(185,285),(209,231),(200,172))
 ribbon(d,trunk,23,8,'#40536a')
 for ex,ey in [(78,143),(122,89),(198,64),(272,91),(325,147)]:
  branch=bez((198,254),(190+(ex-198)*.35,208),(ex,170),(ex,ey))
  ribbon(d,branch,10,2,'#4b6076')
 centers=[]
 for y,x0,x1,count in [(72,145,255,8),(102,92,300,12),(135,62,337,17),(168,78,322,15),(195,115,280,10)]:
  for j in range(count):
   centers.append((x0+(x1-x0)*(j+.5)/count+R.uniform(-6,6),y+R.uniform(-7,7)))
 palette=[['#566b82','#65778e','#746f85','#7b7b91'],['#6a7c91','#787e95','#887e92','#907f93'],['#77889b','#85899e','#95899c','#9c8d9f']][variant]
 for cx,cy in centers:
  for _ in range(95):
   t=R.random()*math.tau;r=math.sqrt(R.random())
   x=cx+math.cos(t)*r*R.uniform(12,25);y=cy+math.sin(t)*r*R.uniform(9,18)
   leaf(d,x,y,R.uniform(2.2,5),R.uniform(1.6,3),R.random()*math.tau,R.choice(palette))
 for x,y in [(181,306),(208,319),(195,279)]:
  line(d,[(x,y),(x+5,y-2),(x+9,y-1)],'#a2b2c3',1.6)
 im.resize((400,360),Image.Resampling.LANCZOS).save(out.parent/f'muted-grove-{variant+1}.webp',quality=90,method=4)

for name in ['canopy-back','canopy-middle','canopy-front','wood','petals']:
 im=Image.open(out/(name+'.webp')).convert('RGBA')
 im.resize((600,450),Image.Resampling.LANCZOS).save(out/(name+'-mobile.webp'),quality=90,method=4)
