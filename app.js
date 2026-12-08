(() => {
  const appEl = document.getElementById("app");
  const cdnSelect = document.getElementById("cdnSelect");

  let SITE_DATA = null;
  let cdnMode = localStorage.getItem("pr_showcase_cdn") || "jsdelivr";
  if (cdnSelect) {
    cdnSelect.value = cdnMode;
    cdnSelect.addEventListener("change", () => {
      cdnMode = cdnSelect.value;
      localStorage.setItem("pr_showcase_cdn", cdnMode);
      renderRoute();
    });
  }

  function mediaUrl(relPath) {
    if (!relPath) return "";
    if (/^https?:\/\//.test(relPath)) return relPath;
    if (cdnMode === "jsdelivr" && SITE_DATA?.site?.cdn_base && location.protocol.startsWith("http")) {
      return `${SITE_DATA.site.cdn_base}/${relPath.replace(/^\/+/, "")}`;
    }
    return relPath;
  }

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  async function init() {
    try {
      const resp = await fetch("data/prs.json?v=1");
      SITE_DATA = await resp.json();
      window.addEventListener("hashchange", renderRoute);
      renderRoute();
    } catch (err) {
      appEl.innerHTML = `<div class="card"><h2>Failed to load data/prs.json</h2><p class="hint">${esc(err)}</p></div>`;
    }
  }

  function parseHash() {
    const raw = (location.hash || "#/").replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    if (parts[0] === "pr" && parts[1]) {
      return { view: "pr", prId: parts[1], tab: parts[2] || "overview" };
    }
    return { view: "hub" };
  }

  function renderRoute() {
    const route = parseHash();
    if (route.view === "pr") {
      const pr = SITE_DATA.prs.find((p) => p.id === route.prId);
      if (pr) {
        renderPR(pr, route.tab);
        return;
      }
    }
    renderHub();
  }

  function renderHub(filterText = "") {
    const q = filterText.trim().toLowerCase();
    const items = SITE_DATA.prs.filter((pr) => {
      if (!q) return true;
      return (
        pr.title.toLowerCase().includes(q) ||
        pr.repo.toLowerCase().includes(q) ||
        pr.short_desc.toLowerCase().includes(q) ||
        (pr.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });

    appEl.innerHTML = `
      <section class="hero">
        <h1>${esc(SITE_DATA.site.title)}</h1>
        <p>${esc(SITE_DATA.site.subtitle)} · 零源站带宽压力 · 支持千人并发秒开</p>
        <div class="search-row">
          <input id="hubSearch" class="search-input" type="search" placeholder="搜索 PR 标题、仓库、硬件 (A100 / H200 / VAE)..." value="${esc(filterText)}" />
        </div>
      </section>
      <section class="pr-grid">
        ${items
          .map(
            (pr) => `
          <article class="pr-card">
            <div class="pr-card-top">
              <span class="repo-badge">${esc(pr.repo)} #${pr.pr_number}</span>
              <span class="commit-badge">commit ${esc(pr.commit)} · ${esc(pr.date)}</span>
            </div>
            <h2><a href="#/pr/${esc(pr.id)}">${esc(pr.title)}</a></h2>
            <p class="pr-desc">${esc(pr.short_desc)}</p>
            <div class="kpi-grid">
              ${pr.highlights
                .slice(0, 2)
                .map(
                  (h) => `
                <div class="kpi">
                  <div class="kpi-lbl">${esc(h.label)}</div>
                  <div class="kpi-val">${esc(h.value)}</div>
                  <div class="kpi-sub">${esc(h.sub)}</div>
                </div>`
                )
                .join("")}
            </div>
            <div class="tag-row">${(pr.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
            <div class="btn-row">
              <a class="btn primary" href="#/pr/${esc(pr.id)}/overview">进入总览</a>
              <a class="btn" href="#/pr/${esc(pr.id)}/videos">视频对比 (${pr.videos.length})</a>
              <a class="btn" href="#/pr/${esc(pr.id)}/photos">像素滑块 (${pr.photos.length})</a>
              <a class="btn" href="#/pr/${esc(pr.id)}/profiles">Perfetto (${pr.profiles.reduce((a, b) => a + b.traces.length, 0)})</a>
              <a class="btn" href="${esc(pr.pr_url)}" target="_blank" rel="noopener">GitHub PR ↗</a>
            </div>
          </article>`
          )
          .join("")}
      </section>
    `;

    const inp = document.getElementById("hubSearch");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.addEventListener("input", (e) => renderHub(e.target.value));
    }
  }

  function renderPR(pr, activeTab) {
    const tabs = [
      { id: "overview", label: "总览与基准" },
      { id: "videos", label: `124f 视频对比 (${pr.videos.length})` },
      { id: "photos", label: `高清像素滑块 (${pr.photos.length})` },
      { id: "profiles", label: `Perfetto Profile (${pr.profiles.length} 平台)` },
    ];
    if (!tabs.some((t) => t.id === activeTab)) activeTab = "overview";

    appEl.innerHTML = `
      <div class="crumb">
        <a href="#/">← 全部 PR</a>
        <span>/</span>
        <span class="repo-badge">${esc(pr.repo)} #${pr.pr_number}</span>
        <span class="commit-badge">commit ${esc(pr.commit)} · ${esc(pr.date)}</span>
        <a class="btn sm" href="${esc(pr.pr_url)}" target="_blank" rel="noopener">GitHub PR ↗</a>
      </div>
      <div class="pr-header">
        <h1>${esc(pr.title)}</h1>
        <p class="pr-desc">${esc(pr.short_desc)}</p>
      </div>
      <div class="kpi-grid">
        ${pr.highlights
          .map(
            (h) => `
          <div class="kpi">
            <div class="kpi-lbl">${esc(h.label)}</div>
            <div class="kpi-val">${esc(h.value)}</div>
            <div class="kpi-sub">${esc(h.sub)}</div>
          </div>`
          )
          .join("")}
      </div>
      <nav class="tabs">
        ${tabs
          .map(
            (t) =>
              `<button class="tab-btn ${t.id === activeTab ? "active" : ""}" data-tab="${t.id}">${esc(t.label)}</button>`
          )
          .join("")}
      </nav>
      <div id="tabBody"></div>
    `;

    appEl.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        location.hash = `#/pr/${pr.id}/${btn.dataset.tab}`;
      });
    });

    const body = document.getElementById("tabBody");
    if (activeTab === "overview") renderOverviewTab(pr, body);
    else if (activeTab === "videos") renderVideosTab(pr, body);
    else if (activeTab === "photos") renderPhotosTab(pr, body);
    else if (activeTab === "profiles") renderProfilesTab(pr, body);
  }

  function renderOverviewTab(pr, root) {
    root.innerHTML = `
      ${
        pr.method_svg
          ? `<div class="card">
              <h2>方法架构对比 <a class="btn sm" href="${esc(mediaUrl(pr.method_svg))}" target="_blank" rel="noopener">原尺寸 SVG ↗</a></h2>
              <div class="svg-wrap"><img src="${esc(mediaUrl(pr.method_svg))}" alt="Method diagram" loading="lazy" /></div>
            </div>`
          : ""
      }
      <div class="card">
        <h2>1. 官方 Recipe 耗时与显存（1×A100-SXM4-80GB · commit ${esc(pr.commit)} · Pure Eager）</h2>
        <table>
          <thead><tr><th class="left">Official Recipe</th><th>main (tiled)</th><th>Window-Register</th><th>Speedup</th><th>Peak VRAM</th></tr></thead>
          <tbody>
            ${pr.recipe_table
              .map(
                (r) =>
                  `<tr><td class="left"><strong>${esc(r.case)}</strong></td><td class="mono">${esc(r.main_ms)}</td><td class="mono good">${esc(r.pr_ms)}</td><td class="mono good">${esc(r.speedup)}</td><td class="mono">${esc(r.vram)}</td></tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>2. 50-Step 原版配方 124 帧 Hard-Case 画质与加速汇总</h2>
        <table>
          <thead><tr><th class="left">Hard Case (124f @ 24 FPS)</th><th>分辨率</th><th>A100 耗时</th><th>Full PSNR / SSIM</th><th>Global Jelly</th><th>Worst 320² ROI</th></tr></thead>
          <tbody>
            ${pr.videos
              .map(
                (v) =>
                  `<tr>
                    <td class="left"><strong>${esc(v.title)}</strong></td>
                    <td class="mono">${esc(v.resolution)}</td>
                    <td class="mono">${v.sec_main}s → <span class="good">${v.sec_ours}s (${v.speedup}×)</span></td>
                    <td class="mono"><span class="good">${v.psnr.toFixed(2)} dB</span> / ${v.ssim.toFixed(4)}</td>
                    <td class="mono">${v.global_jelly.toFixed(3)}</td>
                    <td class="mono">${v.worst_roi_psnr.toFixed(2)} dB</td>
                  </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>3. 端到端 DiT + VAE 实测（A100 Turbo &amp; H200 原版 49-Forward T2VA）</h2>
        <table>
          <thead><tr><th class="left">场景</th><th>DiT</th><th>Video VAE (main → Ours)</th><th>E2E Wall</th><th>VAE 占比</th></tr></thead>
          <tbody>
            ${pr.e2e_table
              .map(
                (r) =>
                  `<tr><td class="left"><strong>${esc(r.case)}</strong></td><td class="mono">${esc(r.dit)}</td><td class="mono good">${esc(r.vae)}</td><td class="mono">${esc(r.e2e)}</td><td class="mono">${esc(r.share)}</td></tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderVideosTab(pr, root) {
    root.innerHTML = `
      <div class="card" style="padding:12px 16px;">
        <span class="hint">⚡ 已启用 <code>preload="none"</code> + WebP 首帧封面 + <code>H.264 CRF19 + faststart</code>：首屏流量 &lt; 0.7 MB，点击才按需流式拉取，支持 <code>0.25×/0.5×</code> 慢放与 <code>±1 帧</code> 逐帧步进检查边缘。</span>
      </div>
      ${pr.videos
        .map(
          (v, i) => `
        <div class="card" data-vcard="${i}">
          <h2>
            <span>${esc(v.title)}</span>
            <span class="repo-badge">${esc(v.resolution)} · 124f · 50-Step</span>
          </h2>
          <p class="pr-desc" style="margin-bottom:10px;"><strong>Stress Target:</strong> ${esc(v.stress)}</p>
          <div class="meta-bar">
            A100 Decode: ${v.sec_main}s → ${v.sec_ours}s (${v.speedup}×) &nbsp;|&nbsp;
            Full 124f: ${v.psnr.toFixed(2)} dB · SSIM ${v.ssim.toFixed(4)} · Jelly ${v.global_jelly.toFixed(3)} &nbsp;|&nbsp;
            Worst 320×320 ROI (${v.worst_roi_xy[0]},${v.worst_roi_xy[1]}): ${v.worst_roi_psnr.toFixed(2)} dB · Jelly ${v.worst_roi_jelly.toFixed(3)}
          </div>
          <div class="video-controls">
            <div class="btn-row">
              <button class="btn sm active" data-vmode="roi" data-idx="${i}">2× 最坏 ROI 放大 (左 main | 右 Ours)</button>
              <button class="btn sm" data-vmode="full" data-idx="${i}">完整画幅对比</button>
              <button class="btn sm" data-vmode="diag" data-idx="${i}">4 格静态诊断图 (8× Diff / 12× Jelly)</button>
            </div>
            <div class="btn-row">
              <button class="btn sm" data-rate="0.25" data-idx="${i}">0.25×</button>
              <button class="btn sm" data-rate="0.5" data-idx="${i}">0.5×</button>
              <button class="btn sm active" data-rate="1" data-idx="${i}">1×</button>
              <button class="btn sm" data-step="-1" data-idx="${i}">-1 帧</button>
              <button class="btn sm" data-step="1" data-idx="${i}">+1 帧</button>
            </div>
          </div>
          <div class="video-stage" id="vstage-${i}">
            <video id="vid-${i}" controls loop muted playsinline preload="none" poster="${esc(mediaUrl(v.roi_poster))}">
              <source src="${esc(mediaUrl(v.roi_mp4))}" type="video/mp4" />
            </video>
          </div>
        </div>`
        )
        .join("")}
    `;

    root.querySelectorAll("[data-vmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const mode = btn.dataset.vmode;
        const v = pr.videos[idx];
        const card = root.querySelector(`[data-vcard="${idx}"]`);
        card.querySelectorAll("[data-vmode]").forEach((b) => b.classList.toggle("active", b === btn));
        const stage = document.getElementById(`vstage-${idx}`);
        if (mode === "diag") {
          stage.innerHTML = `<img src="${esc(mediaUrl(v.diag_img))}" alt="${esc(v.id)} diagnostic" />`;
        } else {
          const mp4 = mode === "roi" ? v.roi_mp4 : v.full_mp4;
          const poster = mode === "roi" ? v.roi_poster : v.full_poster;
          stage.innerHTML = `
            <video id="vid-${idx}" controls loop muted playsinline preload="none" poster="${esc(mediaUrl(poster))}">
              <source src="${esc(mediaUrl(mp4))}" type="video/mp4" />
            </video>`;
        }
      });
    });

    root.querySelectorAll("[data-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const vid = document.getElementById(`vid-${idx}`);
        if (!vid) return;
        vid.playbackRate = Number(btn.dataset.rate);
        const card = root.querySelector(`[data-vcard="${idx}"]`);
        card.querySelectorAll("[data-rate]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    root.querySelectorAll("[data-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const vid = document.getElementById(`vid-${idx}`);
        if (!vid) return;
        vid.pause();
        vid.currentTime = Math.max(0, vid.currentTime + Number(btn.dataset.step) / 24.0);
      });
    });
  }

  function renderPhotosTab(pr, root) {
    let curIdx = 0;
    let modeA = "main";
    let modeB = "v2comp";
    let zoomMode = "fit"; // fit -> fast WebP; native/zoom2 -> 100% lossless WebP
    let forceLossless = false;
    let pct = 50;

    const LABELS = {
      main: "main (GT)",
      v2comp: "V2 + 16px 相干补偿",
      v2raw: "V2 原始无补偿",
    };

    root.innerHTML = `
      <div class="ab-toolbar">
        <div class="ab-row">
          <label>场景：</label>
          <select id="abCase" class="ab-select">
            ${pr.photos.map((p, i) => `<option value="${i}">${esc(p.title)} (${p.width}×${p.height})</option>`).join("")}
          </select>
          <label>左侧 A：</label>
          <select id="abSelA" class="ab-select">
            <option value="main" selected>main (GT)</option>
            <option value="v2raw">V2 原始无补偿</option>
            <option value="v2comp">V2 + 16px 相干补偿</option>
          </select>
          <label>右侧 B：</label>
          <select id="abSelB" class="ab-select">
            <option value="v2comp" selected>V2 + 16px 相干补偿</option>
            <option value="v2raw">V2 原始无补偿</option>
            <option value="main">main (GT)</option>
          </select>
        </div>
        <div class="ab-row">
          <button class="btn sm active" id="zFit">适应屏幕 (极速 WebP)</button>
          <button class="btn sm" id="zNative">1:1 原图 (无损)</button>
          <button class="btn sm" id="z2x">2× 像素放大 (无损)</button>
          <button class="btn sm" id="btnToggleLossless">强制无损开关</button>
          <span id="abQualBadge" class="quality-pill fast">⚡ WebP Fast (~100 KB)</span>
          <span class="hint">按住拖滑块对比，左右双图与 10× 误差图实时联动</span>
        </div>
      </div>
      <div class="meta-bar" id="abMeta"></div>
      <div class="ab-grid">
        <div class="ab-panel">
          <div class="ab-panel-hdr"><strong>RGB 原画对比</strong><span class="mono" id="abPct1">50%</span></div>
          <div class="scroll-box" id="sbRgb">
            <div class="ab-box fit" id="boxRgb">
              <img id="rgbB" alt="B" />
              <div class="ab-top" id="topRgb"><img id="rgbA" alt="A" /></div>
              <div class="ab-line" id="lineRgb"></div>
              <div class="ab-handle" id="hdlRgb">⇄</div>
              <div class="ab-tag left" id="tagRgbA"></div>
              <div class="ab-tag right" id="tagRgbB"></div>
            </div>
          </div>
        </div>
        <div class="ab-panel">
          <div class="ab-panel-hdr"><strong>10× 绝对误差 (vs main GT · 越黑越接近)</strong><span class="mono" id="abPct2">50%</span></div>
          <div class="scroll-box" id="sbDiff">
            <div class="ab-box fit" id="boxDiff">
              <img id="diffB" alt="Diff B" />
              <div class="ab-top" id="topDiff"><img id="diffA" alt="Diff A" /></div>
              <div class="ab-line" id="lineDiff"></div>
              <div class="ab-handle" id="hdlDiff">⇄</div>
              <div class="ab-tag left" id="tagDiffA"></div>
              <div class="ab-tag right" id="tagDiffB"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Pure-black 1x1 data URI for main_diff (0 bytes network!)
    const BLACK_IMG = "data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=";

    function tierSuffix() {
      return forceLossless || zoomMode !== "fit" ? "_lossless.webp" : "_fast.webp";
    }

    function applySlider(p) {
      pct = Math.max(0, Math.min(100, p));
      const clip = `inset(0 ${100 - pct}% 0 0)`;
      ["Rgb", "Diff"].forEach((k) => {
        document.getElementById(`top${k}`).style.clipPath = clip;
        document.getElementById(`line${k}`).style.left = `${pct}%`;
        document.getElementById(`hdl${k}`).style.left = `${pct}%`;
      });
      document.getElementById("abPct1").textContent = `${pct.toFixed(0)}%`;
      document.getElementById("abPct2").textContent = `${pct.toFixed(0)}%`;
    }

    function applyZoom() {
      const c = pr.photos[curIdx];
      ["boxRgb", "boxDiff"].forEach((id) => {
        const box = document.getElementById(id);
        box.classList.remove("fit", "native", "zoom2");
        box.classList.add(zoomMode);
        const imgs = box.querySelectorAll("img");
        if (zoomMode === "fit") {
          box.style.width = "";
          imgs.forEach((im) => { im.style.width = ""; im.style.height = ""; });
        } else {
          const scale = zoomMode === "zoom2" ? 2 : 1;
          box.style.width = `${c.width * scale}px`;
          imgs.forEach((im) => {
            im.style.width = `${c.width * scale}px`;
            im.style.height = `${c.height * scale}px`;
          });
        }
      });
      document.getElementById("zFit").classList.toggle("active", zoomMode === "fit");
      document.getElementById("zNative").classList.toggle("active", zoomMode === "native");
      document.getElementById("z2x").classList.toggle("active", zoomMode === "zoom2");
      document.getElementById("btnToggleLossless").classList.toggle("active", forceLossless);
    }

    function refresh() {
      const c = pr.photos[curIdx];
      const suf = tierSuffix();
      const isLL = suf.includes("lossless");
      const badge = document.getElementById("abQualBadge");
      badge.className = `quality-pill ${isLL ? "lossless" : "fast"}`;
      badge.textContent = isLL ? "💎 100% Bit-Exact Lossless WebP" : "⚡ WebP Fast (~100 KB 秒开)";

      document.getElementById("rgbA").src = mediaUrl(`${c.prefix}_${modeA}${suf}`);
      document.getElementById("rgbB").src = mediaUrl(`${c.prefix}_${modeB}${suf}`);
      document.getElementById("diffA").src = modeA === "main" ? BLACK_IMG : mediaUrl(`${c.prefix}_${modeA}_diff${suf}`);
      document.getElementById("diffB").src = modeB === "main" ? BLACK_IMG : mediaUrl(`${c.prefix}_${modeB}_diff${suf}`);
      document.getElementById("tagRgbA").textContent = `A: ${LABELS[modeA]}`;
      document.getElementById("tagRgbB").textContent = `B: ${LABELS[modeB]}`;
      document.getElementById("tagDiffA").textContent = `A: ${LABELS[modeA]}`;
      document.getElementById("tagDiffB").textContent = `B: ${LABELS[modeB]}`;
      document.getElementById("abMeta").innerHTML =
        `<strong>${esc(c.title)}</strong> (${c.width}×${c.height}) &nbsp;|&nbsp; ` +
        `V2 原始: ${c.psnr_raw.toFixed(2)} dB / SSIM ${c.ssim_raw.toFixed(4)} / 16px=${c.r16_raw[0].toFixed(2)}/${c.r16_raw[1].toFixed(2)} &nbsp;|&nbsp; ` +
        `<strong>V2 + 16px补偿: ${c.psnr_comp.toFixed(2)} dB / SSIM ${c.ssim_comp.toFixed(4)} / 16px=${c.r16_comp[0].toFixed(2)}/${c.r16_comp[1].toFixed(2)}</strong>`;
      applyZoom();
    }

    function bindDrag(boxId) {
      const box = document.getElementById(boxId);
      let down = false;
      const update = (e) => {
        const r = box.getBoundingClientRect();
        applySlider(((e.clientX - r.left) / r.width) * 100);
      };
      box.addEventListener("pointerdown", (e) => { down = true; box.setPointerCapture(e.pointerId); update(e); });
      box.addEventListener("pointermove", (e) => { if (down) update(e); });
      box.addEventListener("pointerup", () => { down = false; });
      box.addEventListener("pointercancel", () => { down = false; });
    }
    bindDrag("boxRgb");
    bindDrag("boxDiff");

    // Sync scroll between RGB & Diff when zoomed
    let syncing = false;
    const sb1 = document.getElementById("sbRgb");
    const sb2 = document.getElementById("sbDiff");
    const syncScroll = (src, dst) => {
      if (syncing) return;
      syncing = true;
      dst.scrollLeft = src.scrollLeft;
      dst.scrollTop = src.scrollTop;
      requestAnimationFrame(() => { syncing = false; });
    };
    sb1.addEventListener("scroll", () => syncScroll(sb1, sb2));
    sb2.addEventListener("scroll", () => syncScroll(sb2, sb1));

    document.getElementById("abCase").addEventListener("change", (e) => { curIdx = Number(e.target.value); refresh(); });
    document.getElementById("abSelA").addEventListener("change", (e) => { modeA = e.target.value; refresh(); });
    document.getElementById("abSelB").addEventListener("change", (e) => { modeB = e.target.value; refresh(); });
    document.getElementById("zFit").addEventListener("click", () => { zoomMode = "fit"; refresh(); });
    document.getElementById("zNative").addEventListener("click", () => { zoomMode = "native"; refresh(); });
    document.getElementById("z2x").addEventListener("click", () => { zoomMode = "zoom2"; refresh(); });
    document.getElementById("btnToggleLossless").addEventListener("click", () => { forceLossless = !forceLossless; refresh(); });

    refresh();
    applySlider(50);
  }

  async function openInPerfetto(traceUrl, title, statusEl) {
    const PERFETTO_ORIGIN = "https://ui.perfetto.dev";
    statusEl.textContent = "正在从 CDN 拉取 trace (.json.gz)...";
    try {
      const resp = await fetch(traceUrl, { mode: "cors" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = await resp.arrayBuffer();
      statusEl.textContent = `已下载 ${(buf.byteLength / 1024).toFixed(0)} KB，正在唤起 ui.perfetto.dev ...`;

      const win = window.open(PERFETTO_ORIGIN);
      if (!win) {
        statusEl.textContent = "浏览器拦截了弹窗，请允许弹窗或直接点击「下载」后拖入 ui.perfetto.dev。";
        return;
      }

      const timer = setInterval(() => {
        try { win.postMessage("PING", PERFETTO_ORIGIN); } catch (_) {}
      }, 150);

      const onMsg = (evt) => {
        if (evt.origin !== PERFETTO_ORIGIN || evt.data !== "PONG") return;
        clearInterval(timer);
        window.removeEventListener("message", onMsg);
        win.postMessage(
          {
            perfetto: {
              buffer: buf,
              title,
              fileName: traceUrl.split("/").pop(),
            },
          },
          PERFETTO_ORIGIN,
          [buf]
        );
        statusEl.textContent = "已直接推送至 Perfetto UI（浏览器本地 WASM 解析，零服务器负载）";
      };
      window.addEventListener("message", onMsg);

      setTimeout(() => {
        clearInterval(timer);
        window.removeEventListener("message", onMsg);
      }, 20000);
    } catch (err) {
      statusEl.textContent = `拉取失败 (${err.message})，可切换顶部 CDN 源或点击下载后拖入 ui.perfetto.dev。`;
    }
  }

  function renderProfilesTab(pr, root) {
    root.innerHTML = `
      <div class="card" style="padding:12px 16px;">
        <span class="hint">🔥 <strong>零后端 Perfetto 方案</strong>：点击「在 Perfetto UI 中打开 ↗」，浏览器直接从 CDN 拉取 200–660 KB <code>.json.gz</code> 并通过官方 <code>postMessage</code> 协议推送至 <code>ui.perfetto.dev</code>（本地 WASM 解析，支持无限并发审稿）。</span>
      </div>
      ${pr.profiles
        .map((prof, pi) => {
          const maxVal = Math.max(...prof.kernel_breakdown.map((k) => Math.max(k.main_s, k.pr_s)), 1);
          return `
          <div class="card">
            <h2>${esc(prof.hardware)}</h2>
            <p class="pr-desc" style="margin-bottom:14px;">${esc(prof.summary)}</p>
            <h3>算子组耗时拆解对比（灰 = main · 蓝绿 = Window-Register）</h3>
            ${prof.kernel_breakdown
              .map(
                (k) => `
              <div class="bar-row">
                <div><strong>${esc(k.group)}</strong></div>
                <div class="bar-track">
                  <div class="bar-line"><div class="bar-fill main" style="width:${(k.main_s / maxVal) * 100}%"></div><span class="bar-val">main ${k.main_s.toFixed(2)}s</span></div>
                  <div class="bar-line"><div class="bar-fill pr" style="width:${(k.pr_s / maxVal) * 100}%"></div><span class="bar-val">Ours ${k.pr_s.toFixed(2)}s</span></div>
                </div>
                <div class="mono good" style="text-align:right">${esc(k.speedup)}</div>
              </div>`
              )
              .join("")}
            <h3 style="margin-top:20px;">Perfetto GPU Timeline Traces（点击 1 秒打开）</h3>
            <div class="trace-grid">
              ${prof.traces
                .map(
                  (tr, ti) => `
                <div class="trace-card">
                  <div class="trace-title">${esc(tr.name)} <span class="commit-badge">(${esc(tr.size)})</span></div>
                  <div class="hint">${esc(tr.note)}</div>
                  <div class="btn-row">
                    <button class="btn primary sm" data-pf="${pi}:${ti}">在 Perfetto UI 中打开 ↗</button>
                    <a class="btn sm" href="${esc(mediaUrl(tr.path))}" download>下载 .json.gz</a>
                  </div>
                  <div class="trace-status" id="pfst-${pi}-${ti}"></div>
                </div>`
                )
                .join("")}
            </div>
          </div>`;
        })
        .join("")}
    `;

    root.querySelectorAll("[data-pf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [pi, ti] = btn.dataset.pf.split(":").map(Number);
        const prof = pr.profiles[pi];
        const tr = prof.traces[ti];
        const st = document.getElementById(`pfst-${pi}-${ti}`);
        openInPerfetto(mediaUrl(tr.path), `${prof.hardware} · ${tr.name}`, st);
      });
    });
  }

  init();
})();
