"""Encode approved RGBA frames as color (top) and alpha (bottom)."""
import bisect
import argparse
import json
import shutil
import subprocess
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--mobile", action="store_true")
mobile = parser.parse_args().mobile
times = json.loads((root / "src/character/sourceTiming.json").read_text())
manifest = json.loads((root / "public/character/manifest.json").read_text())
assert manifest["status"] == "approved" and len(times) == 238
frames = [f"/character/v1/{n:03d}.webp" for n in range(1, 239)]
out = root / "public/character/video-v1"
out.mkdir(exist_ok=True)
fps = 30
width, height = (360, 390) if mobile else (552, 598)
output = out / ("cat-mobile.mp4" if mobile else "cat.mp4")
end = round(times[-1] * fps) + 1
starts = [1, 34, 41, 57, 86, 118, 130, 159, 171, 197, 202, 203, 219]
keytimes = ",".join(str(round(times[n - 1] * fps) / fps) for n in starts)
cmd = [
    "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
    "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{width}x{height * 2}",
    "-framerate", str(fps), "-i", "pipe:0", "-an", "-c:v", "libx264",
    "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-g", "12", "-keyint_min", "1", "-sc_threshold", "0",
    "-force_key_frames", keytimes, "-movflags", "+faststart", str(output),
]
proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
previous = None
try:
    for tick in range(end):
        index = bisect.bisect_right([round(t * fps) for t in times], tick) - 1
        if index != previous:
            with Image.open(root / "public" / frames[index].lstrip("/")) as source:
                rgba = source.convert("RGBA").resize((width, height), Image.Resampling.LANCZOS)
            stacked = Image.new("RGB", (width, height * 2))
            stacked.paste(rgba.convert("RGB"), (0, 0))
            stacked.paste(rgba.getchannel("A").convert("RGB"), (0, height))
            pixels = stacked.tobytes()
            previous = index
        proc.stdin.write(pixels)
    proc.stdin.close()
    if proc.wait():
        raise RuntimeError("FFmpeg encoding failed")
except BaseException:
    proc.kill()
    raise
shutil.copyfile(root / "public" / frames[0].lstrip("/"), out / "idle.webp")
print("Video bytes:", output.stat().st_size)
