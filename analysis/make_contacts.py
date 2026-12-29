import subprocess,json
from PIL import Image,ImageDraw
from pathlib import Path
p=Path('analysis')
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json','source/character.mp4']))
ts=[float(x['best_effort_timestamp_time']) for x in meta['frames']]
raw=subprocess.check_output(['ffmpeg','-v','error','-i','source/character.mp4','-vf','scale=256:144','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
n=256*144*3
print(len(ts),len(raw)//n)
for start in range(0,len(ts),40):
 sheet=Image.new('RGB',(5*256,8*166),'#20242b')
 d=ImageDraw.Draw(sheet)
 for j,i in enumerate(range(start,min(start+40,len(ts)))):
  im=Image.frombytes('RGB',(256,144),raw[i*n:(i+1)*n])
  x=j%5*256;y=j//5*166
  sheet.paste(im,(x,y));d.text((x+4,y+146),f'{i+1:03d}  {ts[i]:.3f}s',fill='white')
 sheet.save(p/f'contact-{start+1:03d}.jpg',quality=90)
