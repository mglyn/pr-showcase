# PR Visual & Profile Showcase (`mglyn/pr-showcase`)

Pure-static, zero-server engineering showcase platform for ML/systems PR visual comparisons, lossless A/B pixel inspection, and Perfetto GPU profiling timelines.

## Architecture (Zero Origin Bandwidth Bottleneck)
- **Hosting:** GitHub Pages (`https://mglyn.github.io/pr-showcase/`) or Cloudflare Pages — 100% static HTML/CSS/JS + JSON, zero backend compute.
- **Media Delivery:** Served via jsDelivr Multi-CDN (`cdn.jsdelivr.net/gh/mglyn/pr-showcase@main/...`) with `Accept-Ranges: bytes` + `Access-Control-Allow-Origin: *` (and 1-click toggle to GitHub Pages direct or Cloudflare R2).
- **Instant Playback Optimizations:**
  - Videos transcoded with `H.264 CRF 19 + -movflags +faststart`, loaded lazily via `preload="none"` + lightweight WebP `poster` thumbnails (`~50 KB`), with `0.25×/0.5×/1×` speed & `±1f` frame-step controls.
  - A/B comparison photos use two-tier WebP delivery: `~100 KB` fast WebP on fit-to-screen view, auto-upgrading to **100% bit-exact lossless WebP** on `1:1` / `2×` pixel zoom.
  - Perfetto `.json.gz` traces open directly in `https://ui.perfetto.dev` via official browser-side `postMessage` + WASM (zero server CPU).

## Adding a New PR
1. Run `scripts/optimize_media.py` (or place optimized MP4s, WebP posters/photos, and `.json.gz` traces under `assets/<pr-id>/`).
2. Append an entry to `data/prs.json`.
3. `git push origin main` — live globally in ~30 seconds.
