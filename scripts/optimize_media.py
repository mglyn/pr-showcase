#!/usr/bin/env python3
"""Reusable media optimizer for mglyn/public-showcase:
1. Transcode MP4s with H.264 CRF 19 + -movflags +faststart + WebP posters (~50 KB).
2. Convert diagnostic PNGs to crisp WebP (q=92).
3. Convert A/B comparison PNGs into two tiers:
   - *_fast.webp (q=88, ~100 KB) for instant default view
   - *_lossless.webp (100% bit-exact RGB) for 1:1 / 2x pixel inspection
"""
from __future__ import annotations

import argparse
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image


def encode_video(mp4: Path, out_videos: Path, out_posters: Path, crf: int = 19, poster_sec: str = "2.5") -> str:
    out_mp4 = out_videos / mp4.name
    poster = out_posters / (mp4.stem + ".webp")
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(mp4),
            "-c:v", "libx264", "-crf", str(crf), "-preset", "medium",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            "-an", str(out_mp4),
        ],
        check=True,
    )
    tmp_png = out_posters / (mp4.stem + "_tmp_poster.png")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", poster_sec, "-i", str(mp4), "-frames:v", "1", str(tmp_png)],
        check=True,
    )
    if not tmp_png.exists():
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(mp4), "-frames:v", "1", str(tmp_png)],
            check=True,
        )
    im = Image.open(tmp_png).convert("RGB")
    im.thumbnail((960, 960), Image.Resampling.LANCZOS)
    im.save(poster, format="WEBP", quality=84, method=4)
    tmp_png.unlink(missing_ok=True)
    return f"  [video] {mp4.name}: {mp4.stat().st_size/1e6:.2f}MB -> {out_mp4.stat().st_size/1e6:.2f}MB (poster {poster.stat().st_size/1e3:.0f}KB)"


def convert_diag(png: Path, out_diag: Path) -> str:
    out_w = out_diag / (png.stem + ".webp")
    Image.open(png).convert("RGB").save(out_w, format="WEBP", quality=92, method=4)
    return f"  [diag]  {png.name}: {png.stat().st_size/1e3:.0f}KB -> {out_w.stat().st_size/1e3:.0f}KB"


def convert_photo(png: Path, out_photos: Path) -> str:
    out_fast = out_photos / (png.stem + "_fast.webp")
    out_ll = out_photos / (png.stem + "_lossless.webp")
    im = Image.open(png).convert("RGB")
    im.save(out_fast, format="WEBP", quality=88, method=4)
    im.save(out_ll, format="WEBP", lossless=True, method=4)
    return f"  [photo] {png.name}: {png.stat().st_size/1e3:.0f}KB -> fast {out_fast.stat().st_size/1e3:.0f}KB / lossless {out_ll.stat().st_size/1e3:.0f}KB"


def main() -> None:
    ap = argparse.ArgumentParser(description="Optimize videos, posters, and A/B photos for public-showcase")
    ap.add_argument("--out-dir", type=Path, required=True, help="Target assets directory (e.g. s/<token>/assets)")
    ap.add_argument("--videos-dir", type=Path, default=None, help="Directory of source .mp4 files")
    ap.add_argument("--diag-dir", type=Path, default=None, help="Directory of diagnostic .png files")
    ap.add_argument("--photos-dir", type=Path, default=None, help="Directory of A/B comparison .png files")
    ap.add_argument("--crf", type=int, default=19, help="H.264 CRF quality (default 19)")
    ap.add_argument("--poster-sec", type=str, default="2.5", help="Timestamp for poster frame extraction")
    args = ap.parse_args()

    if args.videos_dir and args.videos_dir.exists():
        ov, op = args.out_dir / "videos", args.out_dir / "posters"
        ov.mkdir(parents=True, exist_ok=True)
        op.mkdir(parents=True, exist_ok=True)
        mp4s = sorted(args.videos_dir.glob("*.mp4"))
        with ThreadPoolExecutor(max_workers=4) as ex:
            for msg in ex.map(lambda p: encode_video(p, ov, op, args.crf, args.poster_sec), mp4s):
                print(msg, flush=True)

    if args.diag_dir and args.diag_dir.exists():
        od = args.out_dir / "diag"
        od.mkdir(parents=True, exist_ok=True)
        pngs = sorted(args.diag_dir.glob("*.png"))
        with ThreadPoolExecutor(max_workers=8) as ex:
            for msg in ex.map(lambda p: convert_diag(p, od), pngs):
                print(msg, flush=True)

    if args.photos_dir and args.photos_dir.exists():
        oph = args.out_dir / "photos"
        oph.mkdir(parents=True, exist_ok=True)
        pngs = sorted(p for p in args.photos_dir.glob("*.png") if not p.name.endswith("_main_diff.png"))
        with ThreadPoolExecutor(max_workers=8) as ex:
            for msg in ex.map(lambda p: convert_photo(p, oph), pngs):
                print(msg, flush=True)


if __name__ == "__main__":
    main()
