#!/usr/bin/env python3
"""Optimize PR showcase media for instant zero-lag CDN playback:
1. Transcode MP4s with H.264 CRF 19 + -movflags +faststart (streaming-ready, 3x smaller).
2. Extract mid-frame WebP poster thumbnails (~30 KB) for preload="none" instant page loads.
3. Convert A/B comparison photos into two tiers:
   - fast WebP (q=90, ~120 KB) for instant default view
   - lossless WebP (100% bit-exact RGB, ~35% smaller than PNG) for 1:1 / 2x pixel inspection!
"""
from __future__ import annotations

import shutil
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HC_MEDIA = Path("/home/wangfuyin/experiments/h3_vae_probe/hardcase_50step/media")
FT_PHOTOS = Path("/home/wangfuyin/experiments/h3_vae_probe/hardcase_50step/fine_texture/photos")
OUT_BASE = Path("/home/wangfuyin/experiments/pr-showcase/assets/vllm-omni-pr10")


def encode_video(mp4: Path) -> str:
    out_mp4 = OUT_BASE / "videos" / mp4.name
    poster = OUT_BASE / "posters" / (mp4.stem + ".webp")
    # CRF 19 slow + faststart -> visually indistinguishable, 3x smaller, instant scrubbing
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(mp4),
            "-c:v", "libx264", "-crf", "19", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            "-an", str(out_mp4),
        ],
        check=True,
    )
    # Extract mid-frame poster (t=2.5s) as crisp WebP (~30-60 KB)
    tmp_png = Path("/tmp") / (mp4.stem + "_poster.png")
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-ss", "2.5", "-i", str(mp4),
            "-frames:v", "1", str(tmp_png),
        ],
        check=True,
    )
    im = Image.open(tmp_png).convert("RGB")
    im.thumbnail((960, 960), Image.Resampling.LANCZOS)
    im.save(poster, format="WEBP", quality=84, method=4)
    tmp_png.unlink(missing_ok=True)
    return f"  {mp4.name}: {mp4.stat().st_size/1e6:.2f}MB -> {out_mp4.stat().st_size/1e6:.2f}MB (poster {poster.stat().st_size/1e3:.0f}KB)"


def convert_diag(png: Path) -> str:
    out_w = OUT_BASE / "diag" / (png.stem + ".webp")
    Image.open(png).convert("RGB").save(out_w, format="WEBP", quality=92, method=4)
    return f"  {png.name}: {png.stat().st_size/1e3:.0f}KB -> {out_w.stat().st_size/1e3:.0f}KB"


def convert_photo(png: Path) -> str:
    # Skip main_diff (all black) — frontend can synthesize or use tiny 1KB webp
    out_fast = OUT_BASE / "photos" / (png.stem + "_fast.webp")
    out_lossless = OUT_BASE / "photos" / (png.stem + "_lossless.webp")
    im = Image.open(png).convert("RGB")
    im.save(out_fast, format="WEBP", quality=88, method=4)
    im.save(out_lossless, format="WEBP", lossless=True, method=4)
    return f"  {png.name}: {png.stat().st_size/1e3:.0f}KB -> fast {out_fast.stat().st_size/1e3:.0f}KB / lossless {out_lossless.stat().st_size/1e3:.0f}KB"


def main() -> None:
    mp4s = sorted(HC_MEDIA.glob("*.mp4"))
    diags = sorted(HC_MEDIA.glob("*_diag.png"))
    # Only include main, v2comp, v2raw, v2comp_diff, v2raw_diff (skip main_diff which is pure black)
    photos = sorted(p for p in FT_PHOTOS.glob("*.png") if not p.name.endswith("_main_diff.png"))

    print(f"Encoding {len(mp4s)} videos (CRF 19 + faststart) + posters...", flush=True)
    with ThreadPoolExecutor(max_workers=4) as ex:
        for msg in ex.map(encode_video, mp4s):
            print(msg, flush=True)

    print(f"\nConverting {len(diags)} diagnostic sheets...", flush=True)
    with ThreadPoolExecutor(max_workers=8) as ex:
        for msg in ex.map(convert_diag, diags):
            print(msg, flush=True)

    print(f"\nConverting {len(photos)} fine-texture A/B photos (fast + lossless WebP)...", flush=True)
    with ThreadPoolExecutor(max_workers=8) as ex:
        for msg in ex.map(convert_photo, photos):
            print(msg, flush=True)

    # Summary sizes
    for sub in ("videos", "posters", "diag", "photos", "traces_a100", "traces_h200"):
        d = OUT_BASE / sub
        tot = sum(f.stat().st_size for f in d.rglob("*") if f.is_file())
        print(f"TOTAL {sub:12s}: {tot/1e6:.2f} MB")


if __name__ == "__main__":
    main()
