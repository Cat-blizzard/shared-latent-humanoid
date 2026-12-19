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

  /* ==================== 1. Sticky Nav & Mobile Menu ==================== */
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
    nav.classList.toggle("scrolled", window.scrollY > 30);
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

  /* ==================== 2. Chapter 01: Simulation Reel + Cinema Modal ==================== */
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
    simSeek.max = String(sim.duration || 30);
    simDur.textContent = fmtClock(sim.duration || 30);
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
        ? "点击任意场景条目，直接跳转至对应 50 Hz 物理轨迹回放段。"
        : "Select a rollout segment to jump directly to that terrain & payload condition.";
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

  /* ==================== 3. Chapter 02: Mission & Scenario Theatre ==================== */
  const scenarios = [
    {
      id: "load_reversal",
      name: "Load Reversal",
      rate: "95.3%",
      count: "183 / 192 confirmatory trials (3 seeds)",
      sub: "A4 95.31±4.13% vs A9 71.35% · Paired unloaded CoT −19.98% vs A9_L2",
      clip: "media/clips/load_reversal.mp4",
      captionEn: "Live closed-loop Paper 2 A4 (s402) B1-proc overview (4.0×): 5 kg injection → D1 shift → HOLD → Pareto-RCSP ramp detour.",
      captionZh: "Paper 2 正式版 A4 (s402) B1-proc 闭环全景回放（4.0× 加速）：5 kg 注入 → D1 切挡 → 稳停 → L2 改道 10.08° 斜坡。",
      lines: [
        [0.0, "t = 0.8 s: <strong>5.0 kg torso payload</strong> injected mid-approach", "t = 0.8 s：行进中突发注入 <strong>5.0 kg 躯干负重</strong>", "0:00"],
        [1.0, "t = 1.6–4.3 s: <strong>D1 shifts to ROBUST → HOLD</strong> settles safely", "t = 1.6–4.3 s：<strong>D1 切换至 ROBUST → HOLD</strong> 稳停", "0:01"],
        [3.5, "t = 4.3–26.8 s: <strong>L2 Pareto-RCSP</strong> reroutes onto 10.08° ramp", "t = 4.3–26.8 s：<strong>L2 精确规划</strong>改道 10.08° 斜坡绕行", "0:03"],
      ],
    },
    {
      id: "ood_heavy",
      name: "OOD Heavy",
      rate: "93.2%",
      count: "179 / 192 confirmatory trials (+61.98 pp vs A9)",
      sub: "Unseen 7 kg torso (97.92%) & asymmetric 2.5 kg left-wrist (88.54%)",
      clip: "media/clips/ood_heavy.mp4",
      captionEn: "Exact 50 Hz PhysX replay (1.0× real time) carrying an unseen 7.0 kg heavy torso payload.",
      captionZh: "超分布 7.0 kg 躯干重载真实 50 Hz PhysX 轨迹回放（1.0× 实时）。",
      lines: [
        [0.0, "Unseen <strong>7.0 kg torso</strong> payload exceeds 6 kg training max", "超分布 <strong>7.0 kg 躯干负重</strong>（超出 6 kg 训练上限）", "0:00"],
        [2.0, "Asymmetric <strong>2.5 kg left-wrist</strong> perturbation shifts CoM", "非对称 <strong>2.5 kg 左腕负载</strong>引发质心偏移", "0:02"],
        [4.0, "Shared S¹⁵ <strong>ROBUST + L2 detour</strong> achieves 93.23% survival", "共享 S¹⁵ <strong>稳健模式 + L2 绕行</strong>实现 93.23% 存活通关", "0:04"],
      ],
    },
    {
      id: "closure_budget",
      name: "Closure & Budget",
      rate: "70.3%",
      count: "135 / 192 confirmatory trials (3 seeds)",
      sub: "A4 70.31±12.50% vs A9 56.25% · Open-loose (94.1 s), ramp-closed (79.5 s), tight (63.0 s)",
      clip: "media/clips/closure_budget.mp4",
      captionEn: "Exact 50 Hz PhysX stair ascent replay (1.0× real time) illustrating stair-shortcut traversal when ramps are closed.",
      captionZh: "斜坡封闭或预算紧张时的台阶攀爬通行回放（1.0× 实时 PhysX 轨迹）。",
      lines: [
        [0.0, "Ramp branch closed dynamically: <strong>L2 prunes</strong> blocked edges", "斜坡分支动态封闭：<strong>L2 剪枝</strong>不可通行边", "0:00"],
        [2.0, "Tight <strong>63.0 s</strong> budget forces stair shortcut under 5 kg load", "紧张 <strong>63.0 s</strong> 预算迫使负重条件下选择台阶捷径", "0:02"],
        [4.0, "Exact RCSP (< 1 ms) avoids cloud latency timeouts (<strong>68.8%</strong> vs 20.8%)", "精确 RCSP (< 1 ms) 避免云端等待超时（<strong>68.8%</strong> vs 20.8%）", "0:04"],
      ],
    },
    {
      id: "llm_constraints",
      name: "5-Constraint LLM",
      rate: "85.8%",
      count: "Success & Comply (gpt-5.6-terra / gpt-6.2-sol, p < 10⁻⁶)",
      sub: "10 zero-shot LLMs swapped behind L2 interface with zero L0/L1 edits",
      clip: "media/clips/llm_constraints.mp4",
      captionEn: "Live closed-loop B1-proc overview (4.0×) of unloaded CRUISE shortcut on the two-fork course.",
      captionZh: "B1-proc 双岔口空载 CRUISE 捷径实时闭环全景回放（4.0× 加速）。",
      lines: [
        [0.0, "Rule 1–2: <strong>Fragile optics</strong> (bar stairs) & <strong>Slick incline</strong> (bar ramp)", "规则 1–2：<strong>精密光学件</strong>禁走台阶，<strong>湿滑斜坡</strong>禁走坡道", "0:00"],
        [2.0, "Rule 3–4: <strong>Urgent time</strong> vs <strong>Zero-fall safety</strong> trade-off", "规则 3–4：<strong>加急时限</strong>与<strong>零跌倒安全</strong>策略权衡", "0:02"],
        [4.0, "Rule 5: <strong>Blocked-ramp conflict</strong> → JSON validator + RCSP fallback", "规则 5：<strong>斜坡封堵冲突</strong> → JSON 校验器兜底防幻觉", "0:04"],
      ],
    },
  ];

  const objBox = $("#objects");
  const cmdBox = $("#commands");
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

  let scenIdx = 0;
  let scenZh = false;
  let scenVisible = false;
  let scenWanted = !reduced.matches;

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
      });
      cmdBox.appendChild(b);
    });

    if (reloadVideo) {
      sample.src = sc.clip;
      sample.load();
      if (scenVisible && scenWanted) syncSamplePlayback();
    }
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
        ? "点击下方事件条目，跳转查看对应任务阶段。"
        : "Select a mission event to inspect that part of the rollout.";
      renderScenario(scenIdx, false);
    });
  });

  sample.addEventListener("loadedmetadata", () => {
    sampleSeek.max = String(sample.duration || 6);
    sampleDur.textContent = fmtClock(sample.duration || 6);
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
  });

  new IntersectionObserver(
    ([entry]) => {
      scenVisible = entry.intersectionRatio >= 0.35;
      syncSamplePlayback();
    },
    { threshold: 0.35 },
  ).observe(sample);

  renderScenario(0, true);

  /* ==================== 4. Chapter 04: Dot-Matrix + Tabbed Results ==================== */
  $$(".dots").forEach((el) => {
    el.setAttribute("aria-hidden", "true");
    const total = Number(el.dataset.total || 100);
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
      lead: "Primary confirmatory benchmark (n = 384 paired episodes/controller across 3 seeds, 6,144 total confirmatory episodes). A0, A1, and A3 lock the trained S¹⁵ adapter in Always-CRUISE; A6 uses a matched KP5 goal residual through frozen P0.",
      footnote: "All co-primary endpoints (A4 vs strongest baseline A9) hold at p = 0.00010 (10,000 paired sign-flips, conditional on 3 fixed checkpoints) with zero mid-stride flips across all 6,144 episodes. Secondary confirmatory generalization (n = 192/suite): Load Reversal 95.31±4.13%, Closure & Tight Budget 70.31±12.50%, OOD Heavy Payload 93.23±7.71%.",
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
      lead: "Replanning-matched comparison across 4 paired suites (n = 192 episodes/suite, 3 seeds; 3,840 episodes). A9_L2 and A10b_L2 share A4's D1 monitor, A10b_OracleL2 uses a causal oracle, and A11 uses two independent S¹⁵ adapters.",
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
      lead: "Continuous zero-retraining modulation along Spherical Linear Interpolation (SLERP) weight α ∈ [0, 1] between CRUISE (α=0) and ROBUST (α=1) on S¹⁵ (n = 144 envs/cell, 3 seeds).",
      footnote: "On level ground (1,600 pts/seed), TwoNN and PCA Participation Ratio estimate local dimension near 4.8 with decoder Spearman correlation ρ_S = 0.9821. On 3 kg + 0.5 s stair transition, SLERP (84.7%) matches 29-D action blending (86.1%).",
      headers: ["Probe / Regime", "CRUISE (α = 0.00)", "Intermediate (α = 0.75)", "ROBUST (α = 1.00)", "Key Finding"],
      rows: [
        { cls: "", cells: ["Unloaded Flat Completion", "100.0%", "100.0%", "100.0%", "Zero degradation across all α"] },
        { cls: "highlight", cells: ["Swing-Foot Clearance Proxy", "5.60 cm", "Monotonic rise", "9.76 cm", "Smooth continuous gait shaping"] },
        { cls: "highlight", cells: ["10 cm Unloaded Stairs (SLERP)", "Nominal base", barHtml(94.4, "94.4% (Peak)", "accent"), "91.0%", "Higher success & lower CoT at α=0.75"] },
        { cls: "", cells: ["4.0 kg Loaded Terrain", "32.6%", "Intermediate lift", barHtml(81.2, "81.2%"), "Strong monotonic payload robustness"] },
        { cls: "ref", cells: ["Local Geometry (Flat Rollouts)", "Dim ≈ 4.8 (TwoNN)", "PCA PR ≈ 4.8", "Spearman ρ_S = 0.9821", "Low-dimensional local latent manifold"] },
      ],
    },
    {
      lead: "Ten-model local (1.5B–14B) to cloud L2 planner study across 3 policy seeds (6,264 runs, 16,143 uncached live calls, 0 mid-stride flips). Latency tests deduct real inference wait as 50 Hz HOLD steps.",
      footnote: "Full L1 lifts all 10 models on Standard Mission by +14.58 to +29.17 pp (p ≤ 0.0336). On 5-Constraint Language Suite, cloud models reach up to 85.83% Success & Comply (p < 10⁻⁶ vs route-proxy A4 45.83%), while tight-budget latency drops slowest cloud planners to 20.83%–22.92%.",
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

  /* ==================== 5. Chapter 05: Copy BibTeX ==================== */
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
  });
})();
