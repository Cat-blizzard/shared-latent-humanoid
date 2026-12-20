(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const canvas = byId("scene");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const viewport = byId("specimenViewport");
  const playBtn = byId("heroPlay");
  const slider = byId("heroScrub");
  const counterEl = byId("heroCounter");
  const zoomBtn = byId("heroZoom");
  const langBtn = byId("heroLang");
  const aboutBtn = byId("heroAboutBtn");
  const aboutPanel = byId("heroAboutPanel");
  const aboutClose = byId("heroAboutClose");
  const badgeEl = byId("heroPhaseBadge");
  const descEl = byId("heroPhaseDesc");
  const regimeBtns = Array.from(document.querySelectorAll("#heroRegimes button"));
  const anchors = regimeBtns.map((b) => Number(b.dataset.frame));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const totalFrames = Number(slider.max); // 119
  const fps = 24;
  const durationMs = (totalFrames * 1000) / fps;

  const phases = [
    {
      from: 0,
      badgeEn: "01 · FLAT CRUISE",
      badgeZh: "01 · 平地巡航",
      descEn: "Nominal flat walk at 0.45 m/s · Frozen P0 + S¹⁵ adapter (−18.81% paired unloaded CoT).",
      descZh: "平地 0.45 m/s 节能巡航 · 冻结底座 P0 + S¹⁵ 适配器（配对空载 CoT −18.81%）。",
    },
    {
      from: 30,
      badgeEn: "02 · STAIR ASCENT",
      badgeZh: "02 · 高抬脚登阶",
      descEn: "6×16 cm upright stair ascent · High swing-foot clearance with 0 mid-stride flips.",
      descZh: "6×16 cm 直立高抬脚登阶 · 步态平滑切换，全实验 0 次步中跳变。",
    },
    {
      from: 60,
      badgeEn: "03 · 5.0 KG LOAD",
      badgeZh: "03 · 5.0 KG 负重",
      descEn: "Loaded 5.0 kg torso balance · +17.12 pp loaded success over Always-ROBUST A9.",
      descZh: "5.0 kg 躯干负载稳态平衡 · 负重任务成功率较 Always-ROBUST A9 提升 +17.12 pp。",
    },
    {
      from: 90,
      badgeEn: "04 · 7.0 KG OOD",
      badgeZh: "04 · 7.0 KG 超分布重载",
      descEn: "Beyond 6 kg training ceiling · 93.23% OOD Heavy payload completion across 3 seeds.",
      descZh: "超越 6 kg 训练上限 · 三随机种子 OOD 重载套件成功率 93.23%。",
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
    for (const a of anchors) loadFrame(a);
    loadFrame(frame);
    for (let k = 1; k <= 14; k++) {
      loadFrame((frame + k) % (totalFrames + 1));
    }
    if (cache.size > 48) {
      for (const idx of cache.keys()) {
        if (anchors.includes(idx)) continue;
        const dist = (idx - frame + totalFrames + 1) % (totalFrames + 1);
        if (dist > 18 && dist < totalFrames - 4) cache.delete(idx);
      }
    }
  }

  function syncPlayBtn() {
    playBtn.setAttribute("aria-label", playing ? "Pause specimen loop" : "Play specimen loop");
    playBtn.querySelector("use").setAttribute("href", playing ? "#ic-pause" : "#ic-play");
  }

  function syncReadout(force = false) {
    if (!force && lastReadout === frame) return;
    lastReadout = frame;

    slider.value = String(frame);
    counterEl.textContent = `${String(frame + 1).padStart(3, "0")} / 120`;

    const activeIdx = Math.min(regimeBtns.length - 1, Math.floor(frame / 30));
    regimeBtns.forEach((btn, i) => {
      btn.setAttribute("aria-pressed", String(i === activeIdx));
    });

    const p = phases[activeIdx] || phases[0];
    badgeEl.textContent = zh ? p.badgeZh : p.badgeEn;
    descEl.textContent = zh ? p.descZh : p.descEn;
    descEl.lang = zh ? "zh-Hans" : "en";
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

    const scaleBase = Math.min(cw / iw, ch / ih) * 1.03;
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

  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlayBtn();
    if (playing) kick();
  });

  slider.addEventListener("input", () => {
    playing = false;
    syncPlayBtn();
    frame = Number(slider.value);
    clockMs = (frame / totalFrames) * durationMs;
    syncReadout(true);
    renderCanvas();
  });

  regimeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      frame = Number(btn.dataset.frame);
      clockMs = (frame / totalFrames) * durationMs;
      syncReadout(true);
      renderCanvas();
      if (playing) kick();
    });
  });

  zoomBtn.addEventListener("click", () => {
    const active = zoomBtn.getAttribute("aria-pressed") === "true";
    zoomBtn.setAttribute("aria-pressed", String(!active));
    zoomTarget = active ? 0 : 1;
    zoomBtn.textContent = active ? "Close-up" : "Full view";
    kick();
  });

  langBtn.addEventListener("click", () => {
    zh = !zh;
    syncReadout(true);
  });

  function setAbout(open) {
    aboutPanel.hidden = !open;
    aboutBtn.setAttribute("aria-expanded", String(open));
  }
  aboutBtn.addEventListener("click", () => setAbout(aboutPanel.hidden));
  aboutClose.addEventListener("click", () => setAbout(false));

  // Direct horizontal drag-to-scrub on specimen canvas
  let dragging = false;
  let dragStartX = 0;
  let dragStartFrame = 0;
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    dragStartX = e.clientX;
    dragStartFrame = frame;
    playing = false;
    syncPlayBtn();
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const deltaFrames = Math.round((dx / Math.max(160, viewport.clientWidth)) * totalFrames);
    frame = ((dragStartFrame + deltaFrames) % (totalFrames + 1) + (totalFrames + 1)) % (totalFrames + 1);
    clockMs = (frame / totalFrames) * durationMs;
    syncReadout(true);
    renderCanvas();
  });
  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });
  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && playing) kick();
    },
    { threshold: 0.1 },
  ).observe(viewport);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && visible && playing) kick();
  });

  syncPlayBtn();
  syncReadout(true);
  renderCanvas();
  if (playing) kick();
})();
