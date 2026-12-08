# `mglyn/public-showcase` — AI Agent Publishing Guide

Pure-static, zero-server **Public Showcase** platform for standalone visual comparisons, GPU Perfetto profiling reports, PR demos, ablation galleries, and paper/benchmark showcases (PRs are one category among many).

## Core Architecture & Privacy Rules

1. **One Showcase = One Opaque Self-Contained Folder (`s/<12-hex-token>/`)**
   - Generate a random 12-hex token per showcase: `python3 -c "import secrets; print(secrets.token_hex(6))"`
   - Put the standalone page at `s/<token>/index.html` and all its media/traces inside `s/<token>/assets/{videos,posters,photos,diag,traces}/`.
   - Public URL: `https://mglyn.github.io/public-showcase/s/<token>/` (or `https://<cf-project>.pages.dev/s/<token>/` if deployed on Cloudflare Pages).
   - **No overview / no directory / no cross-page links**: root `index.html` and `404.html` stay silent `404` pages with `robots.txt` (`Disallow: /`) and `<meta name="robots" content="noindex, nofollow">`. Individual pages must NEVER link back to root `/` or other showcases, and must use **100% relative `./assets/...` URLs**.
   - **Important note on GitHub Pages vs Cloudflare Pages**: GitHub Pages free tier requires a public GitHub repo (so root domain `/` shows 404, though the repo tree is visible on GitHub.com). Because every page uses 100% relative `./assets/...` paths, connecting this repo to **Cloudflare Pages** and flipping the GitHub repo to **Private** makes every `/s/<token>/` URL truly unguessable with zero code changes.

2. **Visual Style (Canonical Light Engineering Profile Aesthetic)**
   - Reuse any existing `s/<token>/index.html` as the canonical template: `#ffffff` background, `#111827` text, `#e5e7eb` borders, `#f9fafb` table headers, `#047857` `.pass` highlights, `max-width: 1520px`, `font-size: 13px`, `font-variant-numeric: tabular-nums`.
   - Include only the sections relevant to the showcase (e.g., architecture SVG, video compare with slow-mo & frame-step, two-tier fast/lossless A/B pixel slider, benchmark tables, embedded Perfetto timeline).

3. **Zero-Lag Media Pipeline**
   - Run `scripts/optimize_media.py --out-dir s/<token>/assets [--videos-dir ...] [--photos-dir ...] [--diag-dir ...]` before committing:
     - **Videos**: `H.264 CRF 19 + -movflags +faststart`, `<video preload="none" poster="./assets/posters/...">`.
     - **A/B Photos**: two-tier WebP (`*_fast.webp` `q=88` ~100 KB for fit view; `*_lossless.webp` 100% bit-exact lossless auto-loaded on `1:1`/`2×` zoom).
   - **Perfetto Traces**: store compressed `.json.gz` / `.pftrace.gz` in `s/<token>/assets/traces/` and embed `<iframe src="https://ui.perfetto.dev/#!/?mode=embedded">` with `PING`/`PONG` + `postMessage` `ArrayBuffer` transfer (zero backend CPU).

## Multi-Machine Publishing Workflow

```bash
# 1. Clone once or sync before adding a new showcase (different tokens never conflict)
if [ ! -d "$HOME/public-showcase" ]; then
  git clone https://github.com/mglyn/public-showcase.git "$HOME/public-showcase"
fi
cd "$HOME/public-showcase"
git pull --rebase origin main

# 2. Generate opaque token & optimize media
TOKEN=$(python3 -c "import secrets; print(secrets.token_hex(6))")
mkdir -p "s/$TOKEN/assets"
python3 scripts/optimize_media.py --out-dir "s/$TOKEN/assets" --videos-dir /path/to/mp4s --photos-dir /path/to/pngs

# 3. Write standalone s/$TOKEN/index.html using relative ./assets/... URLs and noindex meta

# 4. Commit as mglyn + DCO and push
git config user.name "mglyn"
git config user.email "1203789601@qq.com"
git add "s/$TOKEN"
GIT_AUTHOR_NAME="mglyn" GIT_AUTHOR_EMAIL="1203789601@qq.com" \
GIT_COMMITTER_NAME="mglyn" GIT_COMMITTER_EMAIL="1203789601@qq.com" \
git commit -s -m "Publish showcase s/$TOKEN"
GH_CONFIG_DIR="${GH_CONFIG_DIR:-$HOME/.config/gh}" \
  git -c 'credential.helper=!GH_CONFIG_DIR="${GH_CONFIG_DIR:-$HOME/.config/gh}" gh auth git-credential' \
  push origin main

# 5. Verify HTTP 200 (~20-30s after push)
curl -sI "https://mglyn.github.io/public-showcase/s/$TOKEN/" | head -n 5
```

## Install Skill on Another Machine (1-Line Command)

```bash
mkdir -p ~/.agents/skills/public-showcase-publish && \
curl -fsSL https://raw.githubusercontent.com/mglyn/public-showcase/main/skills/public-showcase-publish/SKILL.md \
  -o ~/.agents/skills/public-showcase-publish/SKILL.md
```
