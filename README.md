# `mglyn/pr-showcase` — AI Agent Publishing Guide

Pure-static, zero-server PR visual comparison & Perfetto profiling showcase hosted on GitHub Pages (`https://mglyn.github.io/pr-showcase/`) with jsDelivr Multi-CDN (`https://cdn.jsdelivr.net/gh/mglyn/pr-showcase@main/...`).

## Design Rules (Mandatory for AI Agents)

1. **One PR = One Standalone Single Page (Zero Cross-PR Jumps)**
   - Every PR lives in its own isolated directory: `<pr-slug>/index.html` → public URL `https://mglyn.github.io/pr-showcase/<pr-slug>/`.
   - **Never** add navigation bars, breadcrumbs, "All PRs" hub links, or links to other PRs inside a PR page. Root `index.html` stays a non-indexed blank placeholder.
2. **Visual Style (Light Engineering Profile Aesthetic)**
   - Follow `vllm-omni-pr10/index.html` as the canonical template: white `#ffffff` background, `#111827` text, `#e5e7eb` hairline borders, `#f9fafb` table headers, `#047857` `.pass` highlights, `max-width: 1520px`, `font-size: 13px`, `font-variant-numeric: tabular-nums`.
   - Number sections cleanly (`0.` Architecture SVG → `1.` Video Comparison → `2.` Pixel A/B Slider → `3.` Benchmark Table → `4.` Embedded Perfetto Timeline).
3. **Zero-Lag Media Pipeline (Never Push Raw High-Bitrate Files)**
   - **Videos (`.mp4`)**: Transcode with `ffmpeg -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -movflags +faststart -an` (keep every file `< 20 MB` for jsDelivr CDN; use GitHub Releases / Cloudflare R2 if `> 20 MB`). Always extract a WebP poster (`<= 960px`, `q=84`, `~40–100 KB`) and set `<video preload="none" poster="...">`.
   - **A/B Pixel Photos**: Generate two WebP tiers via `scripts/optimize_media.py`:
     - `*_fast.webp` (`q=88`, `~80–150 KB`) for default fit-to-screen view;
     - `*_lossless.webp` (`lossless=True`, 100% bit-exact RGB) automatically loaded on `1:1` / `2×` zoom.
   - **CDN Delivery**: Load all media & traces from `https://cdn.jsdelivr.net/gh/mglyn/pr-showcase@main/assets/<pr-slug>/...` with an inline dropdown fallback to GitHub Pages direct (`../assets/<pr-slug>/...`).
4. **Zero-Server Perfetto Embedding**
   - Store `.json.gz` / `.pftrace.gz` traces under `assets/<pr-slug>/traces/` (`< 20 MB` each so jsDelivr serves them with `Access-Control-Allow-Origin: *`).
   - Embed `<iframe id="pf-frame" src="https://ui.perfetto.dev/#!/?mode=embedded" allow="clipboard-read; clipboard-write"></iframe>` and push the fetched `ArrayBuffer` via the official `PING` → `PONG` → `postMessage({ perfetto: { buffer, title, fileName, keepApiOpen: true } }, "https://ui.perfetto.dev", [buf])` handshake.

## Step-by-Step Workflow to Publish a New PR

```bash
# 1. Create asset & page directories
SLUG="repo-pr99"
mkdir -p assets/$SLUG/{videos,posters,photos,diag,traces} $SLUG

# 2. Optimize media (adapt paths in scripts/optimize_media.py or run ffmpeg/Pillow directly)
#    Videos: libx264 -crf 19 -pix_fmt yuv420p -movflags +faststart + WebP poster
#    Photos: *_fast.webp (q=88) + *_lossless.webp (lossless=True)

# 3. Copy vllm-omni-pr10/index.html -> $SLUG/index.html and replace the embedded `DATA` JSON & copy

# 4. Commit with mglyn identity + DCO and push
git config user.name "mglyn"
git config user.email "1203789601@qq.com"
git add -A
GIT_AUTHOR_NAME="mglyn" GIT_AUTHOR_EMAIL="1203789601@qq.com" \
GIT_COMMITTER_NAME="mglyn" GIT_COMMITTER_EMAIL="1203789601@qq.com" \
git commit -s -m "Add standalone showcase page for $SLUG"
GH_CONFIG_DIR=/home/wangfuyin/.config/gh \
  git -c 'credential.helper=!GH_CONFIG_DIR=/home/wangfuyin/.config/gh gh auth git-credential' \
  push origin main

# 5. Verify live (~30s after push)
curl -sI "https://mglyn.github.io/pr-showcase/$SLUG/" | head -n 5
```

## Published Pages (Internal Index for AI Reference Only)
- `vllm-omni-pr10/` → `https://mglyn.github.io/pr-showcase/vllm-omni-pr10/` (MiniMax-H3 Video VAE Window-Register + 16px Deblocking, SM80, commit `4019e35`)
