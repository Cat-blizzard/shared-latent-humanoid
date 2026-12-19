(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const canvas = byId("scene");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const focusBtn = byId("focus");
  const rail = document.querySelector(".rail");
  const stops = Array.from(document.querySelectorAll(".stops button"));
  const anchors = stops.map((b) => Number(b.dataset.frame));
  const slider = byId("scrub");
  const playBtn = byId("running");
  const aboutBtn = byId("aboutBtn");
  const aboutBox = byId("aboutScene");
  const explainClose = byId("explainClose");
  const translateBtn = byId("translate");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const totalFrames = Number(slider.max); // 119 (120 frames: 0..119)
  const fps = 24;
  const durationMs = (totalFrames * 1000) / fps;

  const phases = [
    {
      from: 0,
      kind: "cruise",
      reqEn: "Nominal unloaded segment · <strong>CRUISE (g = 0)</strong>",
      reqZh: "空载平地巡航阶段 · <strong>CRUISE 节能模式 (g = 0)</strong>",
      stEn: "Low-CoT flat walking on B1-proc apron (−18.81% paired unloaded CoT).",
      stZh: "在 B1-proc 平地高效巡航（配对空载运输能耗降低 18.81%）。",
    },
    {
      from: 30,
      kind: "stair",
      reqEn: "4×10 cm stair shortcut · <strong>ROBUST (g = 1)</strong>",
      reqZh: "4×10 cm 台阶捷径 · <strong>ROBUST 稳健模式 (g = 1)</strong>",
      stEn: "Stance-gated S¹⁵ shift raises swing-foot clearance to 9.76 cm (0 mid-stride flips).",
      stZh: "支撑脚切换时刻完成 S¹⁵ 潜空间换挡，抬脚高度升至 9.76 cm（0 次步中跳变）。",
    },
    {
      from: 60,
      kind: "alert",
      reqEn: "Unexpected <strong>5.0 kg torso payload</strong> detected",
      reqZh: "检测到突发 <strong>5.0 kg 躯干负重</strong>",
      stEn: "D1 residual exceeds τ_hold → HOLD & L2 Pareto-RCSP reroutes to 10.08° ramp.",
      stZh: "D1 动力学残差持续越界 → 稳停并触发 L2 Pareto-RCSP 改道 10.08° 斜坡。",
    },
    {
      from: 90,
      kind: "done",
      reqEn: "Loaded ramp arrival · <strong>GOAL reached</strong>",
      reqZh: "负重斜坡登顶 · <strong>任务稳定完成</strong>",
      stEn: "Cresting upper landing within budget (+17.12 pp loaded success vs A9).",
      stZh: "预算时间内平稳抵达高台（负重成功率较 A9 提升 +17.12 个百分点）。",
    },
  ];

  let playing = !reducedMotion.matches;
  let visible = true;
  let zh = false;
  let zoomTarget = 0;
  let zoomVal = 0;
  let clockMs = playing ? 0 : durationMs * 0.37;
  let frame = Math.round((clockMs / durationMs) * totalFrames);
  let lastReadout = -1;
  let lastTs = 0;
  let rafId = 0;

  const cache = new Map();

  function loadFrame(idx) {
    if (cache.has(idx)) return cache.get(idx);
    const img = new Image();
    img.decoding = "async";
    const entry = { img, ready: false, failed: false };
    cache.set(idx, entry);
    img.onload = () => {
      entry.ready = true;
      if (idx === frame) renderCanvas();
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = `media/hero/${idx}.webp`;
    return entry;
  }

  function preloadWindow() {
    for (const a of anchors) loadFrame(a);
    loadFrame(frame);
    for (let k = 1; k <= 12; k++) {
      loadFrame((frame + k) % (totalFrames + 1));
    }
    if (cache.size > 44) {
      for (const idx of cache.keys()) {
        if (anchors.includes(idx)) continue;
        const dist = (idx - frame + totalFrames + 1) % (totalFrames + 1);
        if (dist > 16 && dist < totalFrames - 4) cache.delete(idx);
      }
    }
  }

  function currentPhase(f) {
    let p = phases[0];
    for (const item of phases) {
      if (f >= item.from) p = item;
    }
    return p;
  }

  function syncPlayButton() {
    playBtn.setAttribute("aria-label", playing ? "Pause studio motion" : "Play studio motion");
    playBtn.querySelector("use").setAttribute("href", playing ? "#pause" : "#play");
  }

  function syncReadout(force = false) {
    if (!force && lastReadout === frame) return;
    lastReadout = frame;

    const ratio = frame / totalFrames;
    const elapsedSec = (frame / fps).toFixed(2);
    byId("elapsed").textContent = elapsedSec;
    slider.value = String(frame);
    rail.style.setProperty("--ratio", `${(ratio * 100).toFixed(2)}%`);

    const arc = byId("arc");
    const needle = byId("needle");
    if (arc) arc.setAttribute("stroke-dasharray", `${ratio.toFixed(4)} 1`);
    if (needle) needle.setAttribute("transform", `rotate(${(ratio * 360).toFixed(2)} 300 300)`);

    let activeStop = 0;
    for (let i = 0; i < anchors.length; i++) {
      if (frame >= anchors[i]) activeStop = i;
    }
    stops.forEach((btn, i) => {
      if (i === activeStop) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });

    const p = currentPhase(frame);
    byId("request").innerHTML = zh ? p.reqZh : p.reqEn;
    const statusEl = byId("status");
    statusEl.textContent = zh ? p.stZh : p.stEn;
    const dec = statusEl.parentElement;
    dec.classList.toggle("alert", p.kind === "alert");
    dec.classList.toggle("done", p.kind === "done");

    byId("languageTitle").textContent = zh ? "闭环协调状态" : "Coordination state";
    translateBtn.textContent = zh ? "EN" : "中文";
    slider.setAttribute("aria-valuetext", `${elapsedSec} seconds. ${statusEl.textContent}`);
    preloadWindow();
  }

  function renderCanvas() {
    const entry = loadFrame(frame);
    let imgToDraw = entry.ready ? entry.img : null;
    if (!imgToDraw) {
      // Fallback to nearest loaded frame to prevent white flash during scrubbing
      let bestDist = Infinity;
      for (const [k, v] of cache.entries()) {
        if (!v.ready) continue;
        const d = Math.abs(k - frame);
        if (d < bestDist) {
          bestDist = d;
          imgToDraw = v.img;
        }
      }
    }
    if (!imgToDraw) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = imgToDraw.naturalWidth || 960;
    const ih = imgToDraw.naturalHeight || 720;

    // Cover-crop centered on Unitree G1 + smooth close-up zoom
    const scaleBase = Math.max(cw / iw, ch / ih);
    const scale = scaleBase * (1 + 0.34 * zoomVal);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5 - ch * 0.03 * zoomVal;

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(imgToDraw, dx, dy, dw, dh);
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(80, ts - lastTs);
    lastTs = ts;

    let needsDraw = false;
    if (Math.abs(zoomTarget - zoomVal) > 0.002) {
      zoomVal += (zoomTarget - zoomVal) * Math.min(1, dt * 0.012);
      needsDraw = true;
    } else if (zoomVal !== zoomTarget) {
      zoomVal = zoomTarget;
      needsDraw = true;
    }

    if (playing && visible && !document.hidden) {
      clockMs = (clockMs + dt) % durationMs;
      const nextFrame = Math.min(totalFrames, Math.floor((clockMs / durationMs) * (totalFrames + 1)));
      if (nextFrame !== frame) {
        frame = nextFrame;
        syncReadout();
        needsDraw = true;
      }
    }

    if (needsDraw) renderCanvas();

    if ((playing && visible && !document.hidden) || Math.abs(zoomTarget - zoomVal) > 0.002) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      lastTs = 0;
    }
  }

  function kick() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlayButton();
    if (playing) kick();
  });

  slider.addEventListener("input", () => {
    playing = false;
    syncPlayButton();
    frame = Number(slider.value);
    clockMs = (frame / totalFrames) * durationMs;
    syncReadout(true);
    renderCanvas();
  });

  stops.forEach((btn) => {
    btn.addEventListener("click", () => {
      frame = Number(btn.dataset.frame);
      clockMs = (frame / totalFrames) * durationMs;
      syncReadout(true);
      renderCanvas();
      if (playing) kick();
    });
  });

  focusBtn.addEventListener("click", () => {
    const active = focusBtn.getAttribute("aria-pressed") === "true";
    focusBtn.setAttribute("aria-pressed", String(!active));
    zoomTarget = active ? 0 : 1;
    focusBtn.querySelector(".lens span").textContent = active ? "Close-up" : "Full view";
    kick();
  });

  translateBtn.addEventListener("click", () => {
    zh = !zh;
    syncReadout(true);
  });

  if (aboutBtn && aboutBox && explainClose) {
    aboutBtn.addEventListener("click", () => {
      const open = !aboutBox.hidden;
      aboutBox.hidden = open;
      aboutBtn.setAttribute("aria-expanded", String(!open));
    });
    explainClose.addEventListener("click", () => {
      aboutBox.hidden = true;
      aboutBtn.setAttribute("aria-expanded", "false");
    });
  }

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && playing) kick();
    },
    { threshold: 0.15 },
  ).observe(canvas);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && playing && visible) kick();
  });

  syncPlayButton();
  syncReadout(true);
  renderCanvas();
  if (playing) kick();
})();
