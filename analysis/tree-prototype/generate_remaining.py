from PIL import Image,ImageDraw,ImageFilter
import random,math,sys
from pathlib import Path
variant=int(sys.argv[1]);assert variant in (2,3,4)
R=random.Random(419+variant*97)
S=2;W,H=1200,900
out=Path('public/assets/trees')/{2:'blue-pine-blossom',3:'frost-willow-blossom',4:'moonlight-blossom'}[variant]
out.mkdir(parents=True,exist_ok=True)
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
 im=im.resize((W,H),Image.Resampling.LANCZOS)
 # Bend the whole painting consistently, keeping the root fixed.
 def dx(y):
  t=max(0,1-y/H)
  return {2:-85*t*t,3:34*math.sin(t*math.pi),4:48*t*t}[variant]
 mesh=[]
 for y0 in range(0,H,30):
  y1=min(H,y0+30)
  mesh.append(((0,y0,W,y1),(-dx(y0),y0,-dx(y1),y1,W-dx(y1),y1,W-dx(y0),y0)))
 im=im.transform((W,H),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
 im.save(out/(name+'.webp'),quality=94,method=4,exact=True)
# Branch endpoints describe an uneven, spreading crown.
branches=[
 ((586,620),(496,491),(309,407),(119,333),43),
 ((589,570),(496,440),(370,353),(243,228),38),
 ((605,542),(551,419),(482,284),(426,158),32),
 ((610,515),(622,402),(606,267),(632,126),30),
 ((622,554),(703,435),(773,289),(853,177),39),
 ((633,590),(757,476),(927,403),(1085,299),44),
 ((638,627),(769,501),(945,431),(1090,365),36)]
if variant==2:
 branches=[
 ((578,622),(494,515),(272,438),(88,354),42),
 ((586,576),(497,414),(320,295),(180,221),36),
 ((596,539),(547,402),(438,238),(387,141),30),
 ((612,521),(629,386),(610,240),(628,125),28),
 ((624,553),(717,431),(835,277),(904,178),39),
 ((634,590),(768,478),(941,371),(1096,280),42),
 ((636,627),(789,516),(986,439),(1130,360),35)]
elif variant==3:
 branches=[
 ((581,625),(488,513),(254,366),(98,310),42),
 ((590,572),(508,418),(369,260),(262,191),36),
 ((600,543),(550,389),(497,216),(465,136),30),
 ((610,516),(616,367),(648,196),(660,115),30),
 ((622,556),(714,406),(805,247),(844,153),39),
 ((632,590),(751,427),(964,321),(1095,244),42),
 ((639,626),(794,497),(1019,410),(1141,336),35)]
else:
 branches=[
 ((581,625),(483,514),(282,411),(107,326),47),
 ((588,575),(480,433),(343,298),(223,192),41),
 ((600,539),(542,392),(470,222),(415,122),34),
 ((610,516),(622,366),(600,210),(603,102),34),
 ((623,554),(718,404),(791,233),(846,141),42),
 ((634,590),(757,446),(946,341),(1098,275),46),
 ((639,626),(786,511),(980,433),(1140,355),39)]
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
rows={
 2:[(146,377,706,12),(187,243,832,20),(235,146,953,25),(280,82,1050,30),(329,64,1125,33),(376,135,1135,31),(414,262,1030,24),(446,400,897,16)],
 3:[(140,431,778,12),(184,280,930,21),(230,179,1038,27),(277,111,1110,31),(325,75,1140,34),(372,99,1118,32),(420,169,1050,29),(460,258,949,23),(491,340,843,17)],
 4:[(118,472,730,11),(163,317,855,18),(213,199,988,25),(265,111,1080,29),(318,65,1140,34),(369,88,1120,32),(413,178,1050,28),(452,320,913,21),(477,443,785,12)]
}[variant]
for row,(y,x0,x1,count) in enumerate(rows):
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
 if variant==3 and layer>0:
  # Drooping sprays at the sides of the willow.
  for j in range(55):
   x=R.uniform(130,1080);y=R.uniform(390,450)
   length=R.uniform(25,95)*(0.6+abs(x-600)/850)
   for k in range(35):
    t=k/35
    xx=x+math.sin(t*3+j)*7+R.uniform(-5,5)*(1-t)
    yy=y+t*length
    leaf(d,xx,yy,R.uniform(3,7),R.uniform(1.5,3.4),1.4+R.uniform(-.5,.5),R.choice(palettes[layer]))
 save(im,['canopy-back','canopy-middle','canopy-front'][layer])
ground=canvas();d=ImageDraw.Draw(ground)
for _ in range(95):
 x=R.gauss(606,165);y=R.gauss(811,14)
 if not 766<y<846:continue
 leaf(d,x,y,R.uniform(2,5),R.uniform(1.5,3.2),R.random()*math.tau,R.choice(['#cc4973','#e76891','#f28eaa','#b73d65']))
save(ground,'petals')

scene=Image.new('RGBA',(W,H),'#304965')
for name in ['canopy-back','wood','canopy-middle','canopy-front','petals']:
 scene.alpha_composite(Image.open(out/(name+'.webp')).convert('RGBA'))
scene.convert('RGB').resize((900,675),Image.Resampling.LANCZOS).save(f'analysis/tree-prototype/tree-{variant}-review.jpg',quality=95)
for name in ['canopy-back','canopy-middle','canopy-front','wood','petals']:
 im=Image.open(out/(name+'.webp')).convert('RGBA')
 im.resize((600,450),Image.Resampling.LANCZOS).save(out/(name+'-mobile.webp'),quality=90,method=4)
