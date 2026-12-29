"""Crop and optimize the supplied transparent scooter artwork."""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
image = Image.open(root / "source/scooter.png").convert("RGBA")
alpha = np.asarray(image.getchannel("A"))
y, x = np.where(alpha > 8)
top, bottom = max(0, int(y.min()) - 10), min(image.height, int(y.max()) + 1)
out = root / "public/assets/environment/scooter.webp"
image.crop((0, top, image.width, bottom)).save(out, "WEBP", quality=90, method=6)
print(out, out.stat().st_size, "bytes", (image.width, bottom-top), "crop", top, bottom)
