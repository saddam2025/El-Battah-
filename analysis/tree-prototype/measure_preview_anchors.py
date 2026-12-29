"""Measure preview-only foot anchors without altering extracted frames."""
import json
from pathlib import Path
from PIL import Image
import numpy as np

root = Path(__file__).resolve().parents[2]
rows = []
for n in range(1, 239):
    with Image.open(root / "public/character/preview" / f"{n:03}.webp") as im:
        alpha = np.asarray(im.convert("RGBA"))[:, :, 3]
        supported = np.flatnonzero((alpha > 160).sum(axis=1) >= 20)
        rows.append(int(supported[-1]) if len(supported) else 680)
# Median over adjacent frames suppresses isolated extraction noise.
anchors = [int(np.median(rows[max(0,i-2):min(len(rows),i+3)])) for i in range(len(rows))]
(root / "src/character/previewFootAnchors.json").write_text(json.dumps(anchors) + "\n")
print("Measured", len(anchors), "preview foot anchors, range", min(anchors), max(anchors))
