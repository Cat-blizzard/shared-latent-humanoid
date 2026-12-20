(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const canvas = byId("scene");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const heroStage = byId("heroStage");
  const covePod = byId("covePod");
  const playBtn = byId("running");
  const slider = byId("scrub");
  const elapsedEl = byId("elapsed");
  const focusBtn = byId("focusBtn");
  const langBtn = byId("heroLangBtn");
  const aboutBtn = byId("aboutBtn");
  const aboutScene = byId("aboutScene");
  const explainClose = byId("explainClose");
  const titleEl = byId("heroStateTitle");
  const subEl = byId("heroStateSub");
  const thumbEl = byId("heroThumb");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const totalFrames = Number(slider.max); // 119
  const fps = 24;
  const durationMs = (totalFrames * 1000) / fps;

  const phases = [
    {
      thumb: "media/stops/0.webp",
      titleEn: "Flat nominal · 0.45 m/s",
      titleZh: "平地节能巡航 · 0.45 m/s",
      subEn: "Frozen P0 + S¹⁵ adapter · −18.81% paired unloaded CoT",
      subZh: "冻结底座 P0 + S¹⁵ 适配器 · 配对空载能耗 −18.81%",
    },
    {
      thumb: "media/stops/1.webp",
      titleEn: "Stair ascent · 6×16 cm",
      titleZh: "直立高抬脚登阶 · 6×16 cm",
      subEn: "Smooth clearance shaping · 0 mid-stride flips across 6,144 runs",
      subZh: "平滑步态抬脚控制 · 6,144 局实验 0 次步中跳变",
    },
    {
      thumb: "media/stops/2.webp",
      titleEn: "Loaded gait · 5.0 kg torso",
      titleZh: "5.0 kg 躯干负重稳态",
      subEn: "Balanced stair adaptation · +17.12 pp loaded success vs A9",
      subZh: "负重稳态爬阶 · 负重成功率较 A9 提升 +17.12 pp",
    },
    {
      thumb: "media/stops/3.webp",
      titleEn: "OOD heavy · 7.0 kg torso",
      titleZh: "7.0 kg 超分布重载",
      subEn: "Beyond 6 kg training ceiling · 93.23% OOD Heavy suite",
      subZh: "超越 6 kg 训练上限 · OOD 重载套件 93.23%",
    },
  ];

  let playing = !reducedMotion.matches;
  let visible = true;
  let zh = false;
  let zoomTarget = 0;
  let zoomVal = 0;
  let clockMs = playing ? 0 : durationMs * 0.35;
  let frame = Math.round((clockMs / durationMs) * totalFrames);
  let lastReadout = -1;
  let lastTs = 0;
  let rafId = 0;

  const cache = new Map();
  const keyAnchors = [12, 36, 62, 86, 108];

  function loadFrame(idx) {
    if (cache.has(idx)) return cache.get(idx);
    const img = new Image();
    img.decoding = "async";
    const entry = { img, ready: false };
    cache.set(idx, entry);
    img.onload = () => {
      entry.ready = true;
      if (idx === frame) renderCanvas();
    };
    img.src = `media/hero/${idx}.webp`;
    return entry;
  }

  function preloadWindow() {
    for (const a of keyAnchors) loadFrame(a);
    loadFrame(frame);
    for (let k = 1; k <= 14; k++) {
      loadFrame((frame + k) % (totalFrames + 1));
    }
    if (cache.size > 48) {
      for (const idx of cache.keys()) {
        if (keyAnchors.includes(idx)) continue;
        const dist = (idx - frame + totalFrames + 1) % (totalFrames + 1);
        if (dist > 18 && dist < totalFrames - 4) cache.delete(idx);
      }
    }
  }

  function syncPlayBtn() {
    playBtn.setAttribute("aria-label", playing ? "Pause motion" : "Play motion");
    playBtn.querySelector("use").setAttribute("href", playing ? "#pause" : "#play");
  }

  function syncReadout(force = false) {
    if (!force && lastReadout === frame) return;
    lastReadout = frame;

    const elapsedSec = (frame / fps).toFixed(2);
    elapsedEl.textContent = `${elapsedSec} s`;
    slider.value = String(frame);

    const pIdx = Math.min(phases.length - 1, Math.floor(frame / 30));
    const p = phases[pIdx];
    titleEl.textContent = zh ? p.titleZh : p.titleEn;
    subEl.textContent = zh ? p.subZh : p.subEn;
    if (thumbEl && thumbEl.getAttribute("src") !== p.thumb) {
      thumbEl.setAttribute("src", p.thumb);
    }
    langBtn.textContent = zh ? "EN" : "中文";
    preloadWindow();
  }

  function renderCanvas() {
    const entry = loadFrame(frame);
    let imgToDraw = entry.ready ? entry.img : null;
    if (!imgToDraw) {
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

    const scaleBase = Math.min(cw / iw, ch / ih) * 1.04;
    const scale = scaleBase * (1 + 0.42 * zoomVal);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5 - ch * 0.04 * zoomVal;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);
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

  function jumpToFrame(targetFrame, pauseAfter = false) {
    frame = ((targetFrame % (totalFrames + 1)) + (totalFrames + 1)) % (totalFrames + 1);
    clockMs = (frame / totalFrames) * durationMs;
    if (pauseAfter) {
      playing = false;
      syncPlayBtn();
    }
    syncReadout(true);
    renderCanvas();
    if (playing) kick();
  }

  // Expose frame jump so the geodesic phase ribbon can synchronize smoothly
  window.__jumpHeroFrame = jumpToFrame;

  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlayBtn();
    if (playing) kick();
  });

  slider.addEventListener("input", () => {
    jumpToFrame(Number(slider.value), true);
  });

  focusBtn.addEventListener("click", () => {
    const active = focusBtn.getAttribute("aria-pressed") === "true";
    focusBtn.setAttribute("aria-pressed", String(!active));
    zoomTarget = active ? 0 : 1;
    focusBtn.textContent = active ? "Close-up" : "Full view";
    kick();
  });

  langBtn.addEventListener("click", () => {
    zh = !zh;
    syncReadout(true);
  });

  function setAbout(open) {
    aboutScene.hidden = !open;
    aboutBtn.setAttribute("aria-expanded", String(open));
  }
  aboutBtn.addEventListener("click", () => setAbout(aboutScene.hidden));
  explainClose.addEventListener("click", () => setAbout(false));

  // Direct horizontal drag-to-scrub on cove canvas
  let dragging = false;
  let dragStartX = 0;
  let dragStartFrame = 0;
  covePod.addEventListener("pointerdown", (e) => {
    dragging = true;
    dragStartX = e.clientX;
    dragStartFrame = frame;
    playing = false;
    syncPlayBtn();
    covePod.setPointerCapture(e.pointerId);
  });
  covePod.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const delta = Math.round((dx / Math.max(160, covePod.clientWidth)) * totalFrames);
    jumpToFrame(dragStartFrame + delta, true);
  });
  covePod.addEventListener("pointerup", () => {
    dragging = false;
  });
  covePod.addEventListener("pointercancel", () => {
    dragging = false;
  });

  // Horizontal wheel or Shift+scroll scrubs frames
  covePod.addEventListener(
    "wheel",
    (e) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (Math.abs(horiz) > 2) {
        e.preventDefault();
        jumpToFrame(frame + (horiz > 0 ? 3 : -3), true);
      }
    },
    { passive: false },
  );

  // Keyboard arrows move one phase group
  heroStage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      jumpToFrame(frame + 15, true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      jumpToFrame(frame - 15, true);
    }
  });

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && playing) kick();
    },
    { threshold: 0.1 },
  ).observe(heroStage);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && visible && playing) kick();
  });

  syncPlayBtn();
  syncReadout(true);
  renderCanvas();
  if (playing) kick();
})();
