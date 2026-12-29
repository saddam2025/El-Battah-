from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
root=Path('public/character/preview')
out=Path('analysis/phase4c/look-review');out.mkdir(parents=True,exist_ok=True)
font=ImageFont.truetype("arial.ttf",16)
for name,a,b in [('first',130,158),('second',197,218)]:
    frames=[Image.open(root/f'{n:03}.webp').convert('RGBA') for n in range(a,b+1)]
    for mode in ['full','head']:
        tw,th,cols=(240,155,5) if mode=='full' else (230,165,5)
        sheet=Image.new('RGB',(tw*cols,th*((len(frames)+cols-1)//cols)),(42,59,78))
        draw=ImageDraw.Draw(sheet)
        for i,source in enumerate(frames):
            im=source.copy()
            if mode=='head':
                im=im.crop((410,55,850,340))
            im.thumbnail((tw-8,th-24),Image.Resampling.LANCZOS)
            x=(i%cols)*tw+(tw-im.width)//2;y=(i//cols)*th+3
            sheet.paste(im,(x,y),im)
            draw.text(((i%cols)*tw+8,(i//cols)*th+th-21),str(a+i),font=font,fill='white')
        sheet.save(out/f'{name}-{mode}.jpg',quality=92)
