import json
from pathlib import Path
from PIL import Image
p=Path('public/character/manifest.json');m=json.loads(p.read_text())
out=Path('public/character/v1');out.mkdir(exist_ok=True)
for src in ['/character/frames/%03d.webp'%n for n in range(1,239)]:
 with Image.open('public'+src) as im:
  im=im.convert('RGBA');im.thumbnail((460,490),Image.Resampling.LANCZOS)
  im.save(out/Path(src).name,'WEBP',quality=58,method=2)
m['frames']=['/character/v1/'+Path(s).name for s in m['frames']]
p.write_text(json.dumps(m,indent=2)+'\n')
print('Frame bytes',sum(f.stat().st_size for f in out.glob('*.webp')),flush=True)
