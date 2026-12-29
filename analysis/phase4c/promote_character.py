"""Promote the approved preview using one aligned crop for all source frames."""
import json
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[2]
source=root/'public/character/preview'
out=root/'public/character/frames'
anchors=json.loads((root/'src/character/previewFootAnchors.json').read_text())
bounds=[]
for n,anchor in enumerate(anchors,1):
    with Image.open(source/f'{n:03}.webp') as im:
        box=im.convert('RGBA').getchannel('A').getbbox()
        if box:
            shift=680-anchor
            bounds.append((box[0],box[1]+shift,box[2],box[3]+shift))
left=max(0,min(b[0] for b in bounds)-4)
top=max(0,min(b[1] for b in bounds)-4)
right=min(1280,max(b[2] for b in bounds)+4)
bottom=min(720,max(b[3] for b in bounds)+4)
out.mkdir(parents=True,exist_ok=True)
for n,anchor in enumerate(anchors,1):
    shift=680-anchor
    with Image.open(source/f'{n:03}.webp') as im:
        # Crop in aligned coordinates. Pillow pads areas outside the source.
        frame=im.convert('RGBA').crop((left,top-shift,right,bottom-shift))
        frame.save(out/f'{n:03}.webp',format='WEBP',lossless=True,method=6,exact=False)
manifest={
    'status':'approved','width':1280,'height':720,
    'crop':{'x':left,'y':top,'width':right-left,'height':bottom-top},
    'footAnchor':{'x':640,'y':680},
    'frames':[f'/character/frames/{n:03}.webp' for n in range(1,239)]
}
(root/'public/character/manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Aligned crop',manifest['crop'])
print('Frames',len(list(out.glob('*.webp'))),'bytes',sum(p.stat().st_size for p in out.glob('*.webp')))
