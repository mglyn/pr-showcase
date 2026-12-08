---
name: public-showcase-publish
description: >-
  Publish standalone, zero-server public showcase pages (PR visual comparisons,
  GPU Perfetto profiling reports, video/image A/B comparisons, paper or ablation
  demos) to mglyn/public-showcase at opaque /s/<12-hex-token>/ URLs using the
  canonical light engineering profile style. Use whenever asked to publish or
  share a visual comparison, profile report, or demo webpage instead of uploading
  heavy media to mgl_tencent.
---

# Public Showcase Publisher (`mglyn/public-showcase`)

Use this skill whenever the user asks to create, update, or share a visual comparison page, GPU Perfetto profile report, PR demo, or ablation gallery. **Never upload heavy MP4s or PNG galleries to `mgl_tencent` (4 Mbps pipe / 11 GB free disk).**

## Mandatory Rules

1. **Opaque Standalone Single Page (`/s/<12-hex-token>/`)**:
   - Every showcase gets a random 12-hex directory: `TOKEN=$(python3 -c "import secrets; print(secrets.token_hex(6))")` (unless updating an existing token explicitly requested by the user).
   - Store EVERYTHING self-contained inside `s/<token>/index.html` and `s/<token>/assets/...`.
   - Use **100% relative `./assets/...` paths** (works identically on GitHub Pages and Cloudflare Pages Private Repo with zero code changes).
   - Include `<meta name="robots" content="noindex, nofollow" />`.
   - **Zero overview / zero backlinks**: Never link to root `/`, GitHub repo, or other showcases. Never modify root `index.html` / `404.html` / `robots.txt` to list showcases.
2. **Canonical Visual Style & Minimalist UX**:
   - Match the crisp light engineering profile style (`#ffffff` background, `#111827` text, `#e5e7eb` borders, `#f9fafb` table headers, `#047857` `.pass` highlights, `max-width: 1520px`, `font-size: 13px`, `tabular-nums`).
   - **Minimalist controls & smart defaults**: Keep descriptions terse and buttons minimal — NO filter bars on small tables, NO playback speed buttons, NO zoom/view-switch/height/reload/popout/download toolbar clutter, NO decorative architecture diagrams unless explicitly asked.
   - **Unified Video Compare**: Display comparison videos in identical synchronized `<video preload="none" poster="...">` cards controlled by ONE minimal bar (`▶ 播放` + `<input type="range">` frame scrubber + `-1 帧` / `+1 帧`).
   - **A/B Photo Sliders**: Default directly to `main (GT)` vs `Ours` with a single case dropdown. Always set `draggable="false"`, `pointer-events: none; user-select: none; -webkit-user-drag: none;` on slider `<img>` elements AND `e.preventDefault()` on `pointerdown` / `pointermove` / `dragstart` so dragging never grabs the underlying image.
   - **On-Demand Perfetto (Never Auto-Load)**: Keep the Perfetto `<iframe>` hidden (`display: none; src="about:blank"`) on initial page load. Mount `https://ui.perfetto.dev/#!/?mode=embedded` and push the trace via `PING`/`PONG`/`postMessage` ONLY when the user clicks a trace row/button, with a single `收起` button.
   - **Discrete Dev Sync Indicator + Asset Cache-Busting (Always Include)**:
     - Write a tiny `s/<token>/build.json` (`{"ver": "<YYYYMMDD-HHMM>", "ts": "<ISO-UTC>"}`) and embed the same `PAGE_VER` in `index.html`, appending `?v=${PAGE_VER}` to every `./assets/...` URL via `url(rel)` so updated WebP/MP4/trace files never stall behind GitHub Pages' 600s CDN/browser cache.
     - Render an unobtrusive 11px muted inline indicator (`#9ca3af` + 6px dot, blends into `.meta` without disturbing viewers) that compares `PAGE_VER` vs `./build.json?t=...` (Pages live) vs `https://raw.githubusercontent.com/mglyn/public-showcase/main/s/<token>/build.json?t=...` (Git `main`, zero API rate-limit, scoped strictly to that single `<token>`): shows muted `synced` when matched, `deploying…` (10s poll) while Pages builds, or clickable `new build · refresh` if the browser tab is stale; fails silently when offline.
3. **Media Optimization (Mandatory Before Commit)**:
   - Run `scripts/optimize_media.py --out-dir s/<token>/assets [--videos-dir ...] [--photos-dir ...] [--diag-dir ...]`:
     - Videos: **mod-16 dimensions** (`pad=ceil(iw/16)*16:ceil(ih/16)*16`), `libx264 -profile:v main -pix_fmt yuv420p -bf 0 -g 6 -keyint_min 6 -sc_threshold 0 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -an` (prevents browser HW-decoder green frames on rapid scrubbing / `±1f` seeking) + WebP `poster` (`~50 KB`) + `<video preload="none">`.
     - A/B Photos: two-tier WebP (`*_fast.webp` `q=88` for fit-to-screen; `*_lossless.webp` 100% bit-exact lossless auto-loaded on `1:1`/`2×` zoom).
   - Perfetto traces: compress as `.json.gz` / `.pftrace.gz` under `s/<token>/assets/traces/` and load into `<iframe src="https://ui.perfetto.dev/#!/?mode=embedded">` via `PING` → `PONG` → `postMessage` `ArrayBuffer`.
4. **Multi-Machine Safe Git Push (`mglyn` Identity)**:
   - Reuse local repo (`/home/wangfuyin/experiments/public-showcase` or `$HOME/public-showcase`), cloning `https://github.com/mglyn/public-showcase.git` if absent.
   - Always `git pull --rebase origin main` before committing (unique `s/<token>/` folders never conflict across machines).
   - Always commit with Author & Committer `mglyn <1203789601@qq.com>` and `-s` (DCO), verify `git log -n 2 --format="%h %an <%ae> | %cn <%ce> | %s"`, push to `origin main`, and verify the live URL `https://mglyn.github.io/public-showcase/s/<token>/` returns `HTTP 200` before replying.
   - Record the mapping in local gitignored `LOCAL_LINKS.md` (never commit secret link lists to the public repo).
