(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const setPressed = (buttons, activeIdx) => {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === activeIdx)));
  };

  const fmtClock = (sec) => {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  /* ==================== 1. Sticky Nav & Mobile Drawer ==================== */
  const nav = $("#nav");
  const menuBtn = $("#menu");
  const navLinks = $$("#links a");

  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  }
  menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#nav")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  navLinks.forEach((a) => a.addEventListener("click", () => setMenu(false)));

  function updateScrollSpy() {
    nav.classList.toggle("scrolled", window.scrollY > 34);
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    let current = navLinks[0];
    if (atBottom) {
      current = navLinks[navLinks.length - 1];
    } else {
      for (const a of navLinks) {
        const target = $(a.getAttribute("href"));
        if (target && target.getBoundingClientRect().top < window.innerHeight * 0.36) {
          current = a;
        }
      }
    }
    navLinks.forEach((a) => a.classList.toggle("active", a === current));
  }
  window.addEventListener("scroll", updateScrollSpy, { passive: true });
  window.addEventListener("resize", updateScrollSpy);
  updateScrollSpy();

  /* ==================== 2. Chapter 01: Open-Air Simulation Cinema ==================== */
  const sim = $("#simulationFilm");
  const simSeek = $("#simSeek");
  const simNow = $("#simNow");
  const simDur = $("#simDur");
  const simPlayBtn = $("#simPlay");
  const cues = $$("#cues button");
  const simLangBtns = $$("#simLang button");
  const simHint = $("#simHint");
  const dialog = $("#cinema");
  const feature = $("#feature");

  let simVisible = false;
  let simWanted = !reduced.matches;
  let activeCue = -1;

  function syncSimButton() {
    const paused = sim.paused;
    simPlayBtn.setAttribute("aria-label", paused ? "Play simulation" : "Pause simulation");
    simPlayBtn.querySelector("use").setAttribute("href", paused ? "#play" : "#pause");
  }

  function syncSimPlayback() {
    if (simVisible && simWanted && !document.hidden && !dialog.open) {
      sim.play().catch(() => syncSimButton());
    } else {
      sim.pause();
    }
  }

  function updateSimProgress() {
    const t = sim.currentTime || 0;
    simSeek.value = String(t);
    simNow.textContent = fmtClock(t);
    let idx = 0;
    for (let i = 0; i < cues.length; i++) {
      if (t >= Number(cues[i].dataset.at) - 0.05) idx = i;
    }
    if (idx !== activeCue) {
      activeCue = idx;
      setPressed(cues, idx);
    }
  }

  sim.addEventListener("loadedmetadata", () => {
    simSeek.max = String(sim.duration || 42);
    simDur.textContent = fmtClock(sim.duration || 42);
    updateSimProgress();
  });
  sim.addEventListener("timeupdate", updateSimProgress);
  sim.addEventListener("seeked", updateSimProgress);
  sim.addEventListener("play", syncSimButton);
  sim.addEventListener("pause", syncSimButton);
  sim.addEventListener("ended", () => {
    sim.currentTime = 0;
    if (simWanted) sim.play().catch(() => {});
  });

  const toggleSimPlay = () => {
    simWanted = sim.paused;
    syncSimPlayback();
  };
  sim.addEventListener("click", toggleSimPlay);
  simPlayBtn.addEventListener("click", toggleSimPlay);

  simSeek.addEventListener("input", () => {
    sim.currentTime = Number(simSeek.value);
    updateSimProgress();
  });

  cues.forEach((btn) => {
    btn.addEventListener("click", () => {
      sim.currentTime = Number(btn.dataset.at);
      simWanted = true;
      updateSimProgress();
      syncSimPlayback();
    });
  });

  simLangBtns.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      setPressed(simLangBtns, i);
      const isZh = i === 1;
      cues.forEach((c) => {
        c.querySelector("span").textContent = isZh ? c.dataset.cn : c.dataset.en;
      });
      simHint.textContent = isZh
        ? "点击任意条目，跳转到对应 1.0× 实时 PhysX 回放片段。"
        : "Select a line to jump directly to that 1.0× real-time PhysX segment.";
    });
  });

  new IntersectionObserver(
    ([entry]) => {
      simVisible = entry.intersectionRatio >= 0.35;
      syncSimPlayback();
    },
    { threshold: 0.35 },
  ).observe(sim);

  const watchDemosBtn = $(".demos");
  if (watchDemosBtn) {
    watchDemosBtn.addEventListener("click", () => {
      simWanted = true;
      syncSimPlayback();
    });
  }

  $("#expand").addEventListener("click", () => {
    feature.src = sim.currentSrc || sim.src;
    feature.poster = sim.poster;
    feature.currentTime = sim.currentTime || 0;
    dialog.showModal();
    syncSimPlayback();
    feature.play().catch(() => {});
  });
  $("#close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (feature.readyState) {
      sim.currentTime = feature.currentTime;
      simWanted = !feature.paused;
    }
    feature.pause();
    feature.removeAttribute("src");
    feature.load();
    updateSimProgress();
    syncSimPlayback();
  });

  /* ==================== 3. Chapter 02: Dark Sculptural Theatre + Live D1 Sparkline ==================== */
  const scenarios = [
    {
      id: "a0_vs_a4",
      name: "A0 vs A4 (5 kg)",
      wide: true,
      rate: "81.5%",
      count: "vs 30.2% Always-CRUISE A0 (+51.3 pp · n = 384/arm)",
      sub: "Identical 5.0 kg mid-episode load at t = 0.8 s · A0 falls at t = 12.7 s while A4 adapts & detours",
      clip: "media/clips/a0_vs_a4_split.mp4",
      captionEn: "Side-by-side live PhysX comparison (4.0×): Left A0 (locked CRUISE) falls on 4×10 cm stairs; Right A4 (Proposed L1+L2) detects 5 kg via D1, shifts ROBUST, holds, and detours onto the 10.08° ramp.",
      captionZh: "同场真实 PhysX 对比（4.0×）：左 A0（锁定 CRUISE）忽视 5 kg 负重于台阶跌倒；右 A4（L1+L2）经 D1 感知切 ROBUST、稳停并改道 10.08° 斜坡通关。",
      lines: [
        [0.0, "t = 0.8 s · <strong>5.0 kg load injected</strong> on both A0 and A4", "t = 0.8 s · A0 与 A4 同时突发注入 <strong>5.0 kg 躯干负重</strong>", "0:00"],
        [1.1, "t = 1.7–3.7 s · A4 <strong>D1 → ROBUST → HOLD → L2 ramp detour</strong>", "t = 1.7–3.7 s · A4 触发 <strong>D1 切 ROBUST → 稳停 → L2 改道</strong>", "0:01"],
        [3.1, "t = 12.7 s · <strong>A0 falls on stairs</strong> while A4 climbs ramp upright", "t = 12.7 s · <strong>A0 于台阶跌倒</strong>，A4 稳健登上斜坡", "0:03"],
      ],
    },
    {
      id: "load_reversal",
      name: "Load Detour",
      wide: false,
      rate: "95.3%",
      count: "183 / 192 confirmatory trials (3 seeds)",
      sub: "A4 95.31±4.13% vs A9 71.35% · Paired unloaded CoT −19.98% vs A9_L2",
      clip: "media/clips/load_reversal.mp4",
      captionEn: "Live closed-loop Paper 2 A4 (s402) B1-proc overview (4.0×): 5 kg injection → D1 shift → HOLD → Pareto-RCSP ramp detour.",
      captionZh: "Paper 2 正式版 A4 (s402) B1-proc 闭环全景回放（4.0×）：5 kg 注入 → D1 切挡 → 稳停 → L2 改道 10.08° 斜坡。",
      lines: [
        [0.0, "t = 0.8 s · <strong>5.0 kg payload</strong> injected mid-approach", "t = 0.8 s · 行进中突发注入 <strong>5.0 kg 躯干负重</strong>", "0:00"],
        [1.0, "t = 1.6–4.3 s · <strong>D1 shifts to ROBUST → HOLD</strong> settles", "t = 1.6–4.3 s · <strong>D1 切换 ROBUST → HOLD</strong> 稳停", "0:01"],
        [3.5, "t = 4.3–26.8 s · <strong>L2 Pareto-RCSP</strong> detours onto ramp", "t = 4.3–26.8 s · <strong>L2 精确规划</strong>改道 10.08° 斜坡", "0:03"],
      ],
    },
    {
      id: "ood_heavy",
      name: "OOD Wrist (2.5 kg)",
      wide: false,
      rate: "93.2%",
      count: "179 / 192 OOD Heavy trials (+61.98 pp vs A9)",
      sub: "Asymmetric 2.5 kg left-wrist (88.54%) & unseen 7.0 kg torso (97.92%)",
      clip: "media/clips/ood_heavy.mp4",
      captionEn: "Live closed-loop A4 (3.0×, left-arm view): unseen 2.5 kg crimson counterweight clamped on left_wrist_yaw_link → D1 spikes → ROBUST (10.0 cm clearance) climbs stairs upright.",
      captionZh: "实时闭环 A4（3.0× 左侧视角）：未见过 2.5 kg 非对称配重加载于左腕 → D1 瞬间预警 → 切换 ROBUST 高抬脚稳健登阶。",
      lines: [
        [0.0, "t = 0.8 s · Asymmetric <strong>2.5 kg left-wrist load</strong> injected", "t = 0.8 s · 左腕突发加载 <strong>2.5 kg 非对称 OOD 配重</strong>", "0:00"],
        [1.2, "t = 1.6–3.8 s · <strong>D1 spikes (max 61.2)</strong> → ROBUST + HOLD", "t = 1.6–3.8 s · <strong>D1 残差骤升（峰值 61.2）</strong>→ 切 ROBUST 稳停", "0:01"],
        [4.0, "t = 10.1–14.3 s · High-clearance <strong>ROBUST climbs 4×10 cm stairs</strong>", "t = 10.1–14.3 s · <strong>ROBUST 高抬脚</strong>稳健跨越 4×10 cm 台阶", "0:04"],
      ],
    },
    {
      id: "closure_budget",
      name: "Ramp Closure",
      wide: false,
      rate: "70.3%",
      count: "135 / 192 Closure & Tight Budget trials (3 seeds)",
      sub: "A4 70.31±12.50% vs A9 56.25% · Ramp barricaded under 5.0 kg load",
      clip: "media/clips/closure_budget.mp4",
      captionEn: "Live closed-loop A4 (4.0×): red barricade blocks the ramp branch → L2 prunes closed edges → ROBUST climbs 4×10 cm stairs under 5.0 kg payload.",
      captionZh: "实时闭环 A4（4.0×）：斜坡入口设障封堵 → L2 实时剪枝不可行边 → 5.0 kg 负重以 ROBUST 模式攀登台阶捷径。",
      lines: [
        [0.0, "Ramp branch <strong>barricaded dynamically</strong> + 5.0 kg load", "斜坡分支<strong>动态封堵设障</strong> + 5.0 kg 躯干负载", "0:00"],
        [1.2, "t = 1.7–3.6 s · <strong>D1 → ROBUST</strong> · L2 prunes closed ramp edges", "t = 1.7–3.6 s · <strong>D1 切 ROBUST</strong> · L2 自动剪枝封闭斜坡", "0:01"],
        [3.2, "t = 10–14 s · Commits <strong>ROBUST stair shortcut</strong> cleanly", "t = 10–14 s · <strong>ROBUST 模式稳健登阶</strong>直达高台", "0:03"],
      ],
    },
    {
      id: "llm_constraints",
      name: "5-Constraint LLM",
      wide: false,
      rate: "85.8%",
      count: "Success & Comply (gpt-5.6-terra / gpt-6.2-sol, p < 10⁻⁶)",
      sub: "10 zero-shot LLMs swapped behind L2 interface with zero L0/L1 edits",
      clip: "media/clips/llm_constraints.mp4",
      captionEn: "Live closed-loop Paper 2 A4 (s402) B1-proc overview (4.0×): unloaded CRUISE stair shortcut with 0 false alarms.",
      captionZh: "Paper 2 A4 (s402) B1-proc 闭环全景回放（4.0×）：空载 CRUISE 节能捷径，0 误报。",
      lines: [
        [0.0, "Rules 1–2 · <strong>Fragile optics</strong> &amp; <strong>Slick incline</strong> routing", "规则 1–2 · <strong>精密光学件</strong>与<strong>湿滑斜坡</strong>禁行约束", "0:00"],
        [2.0, "Rules 3–4 · <strong>Urgent time</strong> vs <strong>Zero-fall safety</strong>", "规则 3–4 · <strong>加急时限</strong>与<strong>零跌倒安全</strong>权衡", "0:02"],
        [4.0, "Rule 5 · <strong>Blocked-ramp conflict</strong> → JSON validator + RCSP", "规则 5 · <strong>斜坡封堵冲突</strong> → 确定性校验器兜底", "0:04"],
      ],
    },
  ];

  const objBox = $("#objects");
  const cmdBox = $("#commands");
  const theatreFrame = $("#theatreFrame");
  const sample = $("#sample");
  const sampleSeek = $("#timeline");
  const sampleNow = $("#now");
  const sampleDur = $("#duration");
  const sampleBtn = $("#player");
  const langBtns = $$("#lang button");
  const rateEl = $("#rate");
  const countEl = $("#count");
  const subEl = $("#scoreSub");
  const capEl = $("#theatreCaption");

  const telBar = $("#telemetryBar");
  const telMode = $("#telMode");
  const telKg = $("#telKg");
  const telBranch = $("#telBranch");
  const telD1 = $("#telD1");
  const telPath = $("#telSparkPath");
  const telDot = $("#telSparkDot");

  let telemetryData = null;
  fetch("media/telemetry.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      telemetryData = data;
      initSparkline();
      updateTelemetry();
    })
    .catch(() => {});

  let scenIdx = 0;
  let scenZh = false;
  let scenVisible = false;
  let scenWanted = !reduced.matches;

  function sparkY(v, minV, maxV) {
    const clamped = Math.max(minV, Math.min(maxV, v));
    const norm = (clamped - minV) / Math.max(1e-6, maxV - minV);
    return 30 - norm * 26;
  }

  function initSparkline() {
    if (!telemetryData || !telBar) return;
    const scId = scenarios[scenIdx].id;
    const series = telemetryData[scId];
    if (!series) {
      telBar.hidden = true;
      return;
    }
    telBar.hidden = false;
    const vals = series.d1;
    const minV = Math.min(-1.5, ...vals);
    const maxV = Math.max(9.5, ...vals);
    const W = 170;
    const pts = vals.map((v, i) => {
      const x = ((i / Math.max(1, vals.length - 1)) * W).toFixed(1);
      const y = sparkY(v, minV, maxV).toFixed(1);
      return `${i === 0 ? "M" : "L"}${x},${y}`;
    });
    telPath.setAttribute("d", pts.join(" "));
  }

  function updateTelemetry() {
    if (!telemetryData || !telBar || telBar.hidden) return;
    const scId = scenarios[scenIdx].id;
    const series = telemetryData[scId];
    if (!series) return;
    const dur = sample.duration || series.duration_s || 6;
    const frac = Math.max(0, Math.min(1, (sample.currentTime || 0) / Math.max(dur, 0.01)));
    const idx = Math.min(series.d1.length - 1, Math.floor(frac * series.d1.length));

    const gear = series.gear[idx];
    const hold = series.hold[idx];
    const kg = series.kg[idx];
    const d1 = series.d1[idx];
    const br = series.branch[idx];

    if (hold) {
      telMode.textContent = "HOLD → L2";
      telMode.className = "tel-mode hold";
    } else if (gear === 1) {
      telMode.textContent = "ROBUST (g=1)";
      telMode.className = "tel-mode robust";
    } else {
      telMode.textContent = "CRUISE (g=0)";
      telMode.className = "tel-mode";
    }
    telKg.textContent = `${kg.toFixed(1)} kg`;
    telBranch.textContent = br === 1 ? "10.08° Ramp" : "4×10 cm Stair";
    telD1.textContent = d1.toFixed(2);

    const minV = Math.min(-1.5, ...series.d1);
    const maxV = Math.max(9.5, ...series.d1);
    const x = (idx / Math.max(1, series.d1.length - 1)) * 170;
    const y = sparkY(d1, minV, maxV);
    telDot.setAttribute("cx", x.toFixed(1));
    telDot.setAttribute("cy", y.toFixed(1));
  }

  function syncSampleBtn() {
    sampleBtn.setAttribute("aria-label", sample.paused ? "Play clip" : "Pause clip");
    sampleBtn.querySelector("use").setAttribute("href", sample.paused ? "#play" : "#pause");
  }

  function syncSamplePlayback() {
    if (scenVisible && scenWanted && !document.hidden && !dialog.open) {
      sample.play().catch(() => syncSampleBtn());
    } else {
      sample.pause();
    }
  }

  function renderScenario(idx, reloadVideo = true) {
    scenIdx = idx;
    const sc = scenarios[idx];
    setPressed($$("#objects button"), idx);
    if (theatreFrame) theatreFrame.classList.toggle("wide", Boolean(sc.wide));

    rateEl.textContent = sc.rate;
    countEl.textContent = sc.count;
    subEl.textContent = sc.sub;
    capEl.textContent = scenZh ? sc.captionZh : sc.captionEn;

    cmdBox.innerHTML = "";
    sc.lines.forEach(([sec, en, zh, stamp], i) => {
      const b = document.createElement("button");
      b.setAttribute("aria-pressed", String(i === 0));
      b.innerHTML = `<i aria-hidden="true"></i><span>${scenZh ? zh : en}</span><small>${stamp}</small>`;
      b.addEventListener("click", () => {
        sample.currentTime = sec;
        scenWanted = true;
        setPressed($$("#commands button"), i);
        syncSamplePlayback();
        updateTelemetry();
      });
      cmdBox.appendChild(b);
    });

    initSparkline();
    if (reloadVideo) {
      sample.src = sc.clip;
      sample.load();
      if (scenVisible && scenWanted) syncSamplePlayback();
    }
    updateTelemetry();
  }

  scenarios.forEach((sc, i) => {
    const b = document.createElement("button");
    b.textContent = sc.name;
    b.setAttribute("aria-pressed", String(i === 0));
    b.addEventListener("click", () => renderScenario(i, true));
    objBox.appendChild(b);
  });

  langBtns.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      setPressed(langBtns, i);
      scenZh = i === 1;
      $("#translation").textContent = scenZh
        ? "点击任意事件，跳转至对应阶段回放。"
        : "Select an event line to replay that segment.";
      renderScenario(scenIdx, false);
    });
  });

  sample.addEventListener("loadedmetadata", () => {
    sampleSeek.max = String(sample.duration || 6);
    sampleDur.textContent = fmtClock(sample.duration || 6);
    updateTelemetry();
  });
  sample.addEventListener("timeupdate", () => {
    const t = sample.currentTime || 0;
    sampleSeek.value = String(t);
    sampleNow.textContent = fmtClock(t);
    const lines = scenarios[scenIdx].lines;
    let active = 0;
    for (let i = 0; i < lines.length; i++) {
      if (t >= lines[i][0] - 0.05) active = i;
    }
    setPressed($$("#commands button"), active);
    updateTelemetry();
  });
  sample.addEventListener("play", syncSampleBtn);
  sample.addEventListener("pause", syncSampleBtn);

  const toggleSample = () => {
    scenWanted = sample.paused;
    syncSamplePlayback();
  };
  sample.addEventListener("click", toggleSample);
  sampleBtn.addEventListener("click", toggleSample);
  sampleSeek.addEventListener("input", () => {
    sample.currentTime = Number(sampleSeek.value);
    updateTelemetry();
  });

  new IntersectionObserver(
    ([entry]) => {
      scenVisible = entry.intersectionRatio >= 0.35;
      syncSamplePlayback();
    },
    { threshold: 0.35 },
  ).observe(sample);

  renderScenario(0, true);

  /* ==================== 3b. Chapter 03: Live S15 SLERP Triptych Auto-Play ==================== */
  const slerpVid = $("#slerpVideo");
  const slerpBtn = $("#slerpPlay");
  let slerpVisible = false;
  let slerpWanted = !reduced.matches;

  function syncSlerpBtn() {
    if (!slerpVid || !slerpBtn) return;
    slerpBtn.textContent = slerpVid.paused ? "Play" : "Pause";
    slerpBtn.setAttribute("aria-label", slerpVid.paused ? "Play SLERP demo" : "Pause SLERP demo");
  }
  function syncSlerpPlayback() {
    if (!slerpVid) return;
    if (slerpVisible && slerpWanted && !document.hidden && !dialog.open) {
      slerpVid.play().catch(() => syncSlerpBtn());
    } else {
      slerpVid.pause();
    }
  }
  if (slerpVid && slerpBtn) {
    const toggleSlerp = () => {
      slerpWanted = slerpVid.paused;
      syncSlerpPlayback();
    };
    slerpVid.addEventListener("click", toggleSlerp);
    slerpBtn.addEventListener("click", toggleSlerp);
    slerpVid.addEventListener("play", syncSlerpBtn);
    slerpVid.addEventListener("pause", syncSlerpBtn);
    new IntersectionObserver(
      ([entry]) => {
        slerpVisible = entry.intersectionRatio >= 0.3;
        syncSlerpPlayback();
      },
      { threshold: 0.3 },
    ).observe(slerpVid);
    syncSlerpBtn();
  }

  /* ==================== 4. Chapter 04: Jewel 12x4 Dot Matrix + Results Console ==================== */
  $$(".dots").forEach((el) => {
    el.setAttribute("aria-hidden", "true");
    const total = Number(el.dataset.total || 48);
    const okCount = Number(el.dataset.n || 0);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i++) {
      const dot = document.createElement("i");
      if (i < okCount) dot.className = "ok";
      frag.appendChild(dot);
    }
    el.appendChild(frag);
  });

  function barHtml(pct, label, style = "") {
    const w = Math.max(0, Math.min(100, pct)).toFixed(1);
    return `<div class="bar-cell"><div class="bar-track"><div class="bar-fill ${style}" style="width:${w}%"></div></div><span class="bar-val">${label}</span></div>`;
  }

  const tabs = [
    {
      title: "Confirmatory benchmark & ablations",
      lead: "Primary paired benchmark (n = 384 episodes/controller across 3 seeds, 6,144 confirmatory episodes total). A0, A1, and A3 lock the trained S¹⁵ adapter in Always-CRUISE; A6 uses a matched KP5 goal residual through frozen P0.",
      footnote: "All co-primary endpoints (A4 vs strongest baseline A9) hold at p = 0.00010 (10,000 paired sign-flips, conditional on 3 fixed checkpoints) with zero mid-stride flips across all 6,144 episodes. Secondary generalization (n = 192/suite): Load Reversal 95.31±4.13%, Closure & Tight Budget 70.31±12.50%, OOD Heavy Payload 93.23±7.71%.",
      headers: ["Controller", "Success (Mean ± SD)", "Fall %", "Timeout %", "CoT", "Replans/Ep"],
      rows: [
        { cls: "highlight", cells: ["A4 (Proposed · L1+L2)", barHtml(81.51, "81.51 ± 6.64%", "accent"), "17.2%", "1.0%", "0.724", "1.14"] },
        { cls: "ref", cells: ["A7 (Informed Ref., t=0 load)", barHtml(87.24, "87.24 ± 9.89%"), "11.5%", "1.3%", "0.722", "0.00"] },
        { cls: "", cells: ["A9 (Always-ROBUST)", barHtml(68.75, "68.75 ± 14.32%", "muted"), "30.7%", "0.5%", "0.824", "0.00"] },
        { cls: "", cells: ["A3 (D1+L2, Locked CRUISE)", barHtml(51.56, "51.56 ± 32.81%", "muted"), "47.1%", "1.3%", "0.631", "0.75"] },
        { cls: "", cells: ["A1 (CRUISE Detour)", barHtml(51.30, "51.30 ± 18.03%", "muted"), "14.6%", "34.1%", "0.600", "0.00"] },
        { cls: "", cells: ["A2 (L1 Mode Shift Only)", barHtml(47.40, "47.40 ± 37.44%", "muted"), "52.6%", "0.0%", "0.753", "0.00"] },
        { cls: "", cells: ["A10b (Frozen Load-DR S¹⁵)", barHtml(41.67, "41.67 ± 40.34%", "muted"), "57.8%", "0.5%", "1.095", "0.00"] },
        { cls: "", cells: ["A0 (Always-CRUISE)", barHtml(30.21, "30.21 ± 50.98%", "muted"), "69.8%", "0.0%", "0.684", "0.00"] },
        { cls: "", cells: ["A10 (Load-DR Finetuned)", barHtml(1.04, "1.04 ± 0.45%", "muted"), "98.4%", "0.5%", "0.807", "0.00"] },
        { cls: "", cells: ["A6 (KP5 Goal Residual)", barHtml(0.0, "0.00 ± 0.00%", "muted"), "97.1%", "2.3%", "—", "1.61"] },
      ],
    },
    {
      title: "Replanning-matched component attribution",
      lead: "Paired four-suite study (n = 192 episodes/suite, 3 seeds; 3,840 runs) separating dual-mode S¹⁵ adaptation from L2 replanning. A9_L2 and A10b_L2 share A4's D1 monitor; A10b_OracleL2 uses a causal oracle; A11 trains two independent S¹⁵ adapters.",
      footnote: "Even with identical L2 replanning, dual-mode A4 cuts paired 0 kg CoT by 16.21% (Standard) and 19.98% (Load Reversal) vs A9_L2, eliminates Standard unloaded false alarms (0 vs 6), and cuts max switching action jump J_sw from 4.07 (A11) to 1.95 in 155/166 matched pairs.",
      headers: ["Controller", "Standard", "OOD Heavy", "0 kg CoT (A4 Δ)", "J_sw", "FA (HOLD/Replan)", "Recall"],
      rows: [
        { cls: "highlight", cells: ["A4 (Proposed)", barHtml(80.73, "80.73 ± 14.4%", "accent"), "90.10 ± 9.4%", "0.680 (Ref.)", "1.953", "0 / 0", "122 / 121"] },
        { cls: "", cells: ["A9_L2 (Always-ROBUST + L2)", barHtml(78.65, "78.65 ± 16.7%"), "77.60 ± 22.9%", "0.810 (−16.21%)", "—", "6 / 6", "110 / 107"] },
        { cls: "", cells: ["A10b_OracleL2 (Load-DR)", barHtml(43.23, "43.23 ± 12.7%", "muted"), "59.38 ± 39.9%", "1.130 (−40.32%)", "—", "0 / 0", "125 / 86"] },
        { cls: "", cells: ["A10b_L2 (Load-DR + D1)", barHtml(37.50, "37.50 ± 21.7%", "muted"), "52.60 ± 41.6%", "1.135 (−40.06%)", "—", "67 / 46", "125 / 91"] },
        { cls: "", cells: ["A11 (2-Adapter, 2× Params)", barHtml(23.44, "23.44 ± 19.6%", "muted"), "35.42 ± 11.8%", "— (0% pass)", "4.221", "1 / 1", "78 / 72"] },
      ],
    },
    {
      title: "Continuous SLERP modulation & local manifold geometry",
      lead: "Zero-retraining interpolation across five geodesic weights α ∈ [0, 1] between CRUISE (α = 0) and ROBUST (α = 1) on S¹⁵ (n = 144 envs/cell, 3 seeds).",
      footnote: "On level ground (1,600 pts/seed), TwoNN and PCA Participation Ratio estimate local dimension near 4.8 with decoder Spearman correlation ρ_S = 0.9821. Under 3 kg load + 0.5 s stair transition, SLERP (84.7%) matches 29-D action blending (86.1%).",
      headers: ["Probe / Regime", "CRUISE (α = 0.00)", "Intermediate (α = 0.75)", "ROBUST (α = 1.00)", "Key Finding"],
      rows: [
        { cls: "", cells: ["Unloaded Flat Completion", "100.0%", "100.0%", "100.0%", "Zero degradation across all α"] },
        { cls: "highlight", cells: ["Swing-Foot Clearance Proxy", "5.60 cm", "Monotonic rise", "9.76 cm", "Smooth continuous gait shaping"] },
        { cls: "highlight", cells: ["10 cm Unloaded Stairs (SLERP)", "Nominal base", barHtml(94.4, "94.4% (Peak)", "accent"), "91.0%", "Higher success & lower CoT at α = 0.75"] },
        { cls: "", cells: ["4.0 kg Loaded Terrain", "32.6%", "Intermediate lift", barHtml(81.2, "81.2%"), "Monotonic payload robustness gain"] },
        { cls: "ref", cells: ["Local Geometry (Flat Rollouts)", "Dim ≈ 4.8 (TwoNN)", "PCA PR ≈ 4.8", "Spearman ρ_S = 0.9821", "Compact local latent manifold"] },
      ],
    },
    {
      title: "Ten-model local-to-cloud L2 scaling & latency",
      lead: "Zero-weight-edit swap of five local (1.5B–14B) and five cloud LLMs behind the unified L2 interface across 3 policy seeds (6,264 runs, 16,143 live calls, 0 mid-stride flips).",
      footnote: "Full L1 lifts all 10 models on Standard Mission (+14.58 to +29.17 pp, p ≤ 0.0336). Cloud models reach up to 85.83% Success & Comply on 5-Constraint Language Suite (p < 10⁻⁶ vs route-proxy A4 45.83%), whereas charging inference delay as 50 Hz HOLD steps drops the slowest cloud models to 20.83%–22.92% on tight budgets.",
      headers: ["L2 Planner (Host)", "Standard Tool A8", "Full-L1 Δ", "5-Constraint S&C", "Tight Budget (Latency)", "Mean Call"],
      rows: [
        { cls: "ref", cells: ["A4 Exact Pareto-RCSP (Ref.)", barHtml(79.17, "79.17%"), "—", "45.83% (proxy)", "68.75%", "< 1 ms"] },
        { cls: "", cells: ["Qwen2.5-1.5B (Local)", barHtml(67.71, "67.71%", "muted"), "+14.58 pp", "29.17%", "41.67%", "0.77 s"] },
        { cls: "", cells: ["Qwen2.5-3B (Local)", barHtml(83.33, "83.33%"), "+29.17 pp", "53.33%", "52.08%", "0.84 s"] },
        { cls: "", cells: ["Qwen2.5-7B (Local)", barHtml(75.00, "75.00%"), "+22.92 pp", "63.33%", "54.17%", "1.00 s"] },
        { cls: "", cells: ["Meta-Llama-3.1-8B (Local)", barHtml(81.25, "81.25%"), "+26.04 pp", "65.00%", "45.83%", "1.19 s"] },
        { cls: "highlight", cells: ["Qwen2.5-14B (Local)", barHtml(76.04, "76.04%", "accent"), "+21.88 pp", "74.17%", "54.17%", "1.80 s"] },
        { cls: "", cells: ["deepseek-chat (Cloud)", barHtml(79.17, "79.17%"), "+27.08 pp", "77.50%", "52.08%", "0.87 s"] },
        { cls: "", cells: ["deepseek-v4-pro (Cloud)", barHtml(81.25, "81.25%"), "+29.17 pp", "85.00% (100%)", "45.83%", "2.47 s"] },
        { cls: "highlight", cells: ["gpt-5.6-terra (Cloud, low)", barHtml(79.17, "79.17%", "accent"), "+27.08 pp", "85.83% (100%)", "37.50%", "3.23 s"] },
        { cls: "", cells: ["gpt-6.2-sol (Cloud, low)", barHtml(79.17, "79.17%"), "+27.08 pp", "85.83% (98.3%)", "20.83%", "4.68 s"] },
        { cls: "", cells: ["gpt-6.2-astra (Cloud, low)", barHtml(81.25, "81.25%"), "+29.17 pp", "84.17% (100%)", "22.92%", "5.25 s"] },
      ],
    },
  ];

  const studyBtns = $$("#studies button");
  const resultBox = $("#result");

  function showStudy(idx) {
    setPressed(studyBtns, idx);
    const t = tabs[idx];
    const headHtml = t.headers.map((h) => `<th>${h}</th>`).join("");
    const bodyHtml = t.rows
      .map((r) => `<tr class="${r.cls}">${r.cells.map((c) => `<td>${c}</td>`).join("")}</tr>`)
      .join("");
    resultBox.innerHTML = `
      <h3 class="result-heading">${t.title}</h3>
      <p class="result-lead">${t.lead}</p>
      <div class="table-scroll">
        <table class="res-table">
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
      <p class="result-footnote">${t.footnote}</p>
    `;
  }

  studyBtns.forEach((b, i) => b.addEventListener("click", () => showStudy(i)));
  showStudy(0);

  /* ==================== 5. Copy BibTeX ==================== */
  const copyBtn = $("#copy");
  let copyTimer;
  copyBtn.addEventListener("click", async () => {
    const text = $("#bib").innerText.trim();
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied ✓";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("#bib"));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      copyBtn.textContent = document.execCommand("copy") ? "Copied ✓" : "Press Ctrl / ⌘ + C";
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.textContent = "Copy BibTeX";
    }, 2200);
  });

  document.addEventListener("visibilitychange", () => {
    syncSimPlayback();
    syncSamplePlayback();
    syncSlerpPlayback();
  });
})();
