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

  const totalFrames = Number(slider.max); // 119
  const fps = 24;
  const durationMs = (totalFrames * 1000) / fps;

  const phases = [
    {
      from: 0,
      kind: "cruise",
      reqEn: "Flat nominal · <strong>0.45 m/s</strong>",
      reqZh: "平地节能巡航 · <strong>0.45 m/s</strong>",
      stEn: "Frozen P0 + S¹⁵ adapter · −18.81% paired unloaded CoT.",
      stZh: "冻结 P0 + S¹⁵ 适配器 · 配对空载能耗降低 18.81%。",
    },
    {
      from: 30,
      kind: "stair",
      reqEn: "Stair ascent · <strong>6×16 cm</strong>",
      reqZh: "高抬脚登阶 · <strong>6×16 cm</strong>",
      stEn: "Upright high-clearance steps · 0 mid-stride flips.",
      stZh: "直立高抬脚攀爬 · 全实验 0 次步中模式跳变。",
    },
    {
      from: 60,
      kind: "alert",
      reqEn: "Loaded gait · <strong>5.0 kg</strong>",
      reqZh: "负重稳态行走 · <strong>5.0 kg</strong>",
      stEn: "Stable balance under torso load · +17.12 pp vs A9.",
      stZh: "5.0 kg 躯干负载稳态平衡 · 负重成功率 +17.12 pp。",
    },
    {
      from: 90,
      kind: "done",
      reqEn: "OOD heavy · <strong>7.0 kg</strong>",
      reqZh: "超分布重载 · <strong>7.0 kg</strong>",
      stEn: "Beyond 6 kg training ceiling · 93.23% OOD Heavy.",
      stZh: "超越 6 kg 训练上限 · OOD 重载成功率 93.23%。",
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

  function currentPhase(f) {
    let p = phases[0];
    for (const item of phases) {
      if (f >= item.from) p = item;
    }
    return p;
  }

  function syncPlayButton() {
    playBtn.setAttribute("aria-label", playing ? "Pause motion" : "Play motion");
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

    const activeStop = Math.min(stops.length - 1, Math.floor(frame / 30));
    stops.forEach((btn, i) => {
      if (i === activeStop) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
      btn.classList.toggle("past", anchors[i] <= frame);
    });

    const p = currentPhase(frame);
    const reqEl = byId("request");
    reqEl.innerHTML = zh ? p.reqZh : p.reqEn;
    reqEl.lang = zh ? "zh-Hans" : "en";
    const statusEl = byId("status");
    statusEl.textContent = zh ? p.stZh : p.stEn;
    const dec = statusEl.parentElement;
    dec.classList.toggle("alert", p.kind === "alert");
    dec.classList.toggle("done", p.kind === "done");

    byId("languageTitle").textContent = zh ? "闭环运动状态" : "Locomotion state";
    translateBtn.textContent = zh ? "EN" : "中文";
    slider.setAttribute("aria-valuetext", `${elapsedSec} seconds. ${statusEl.textContent}`);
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

    // Fit cleanly on pure white canvas + smooth 1.42x optical loupe zoom on torso/stride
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
