(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const fmtClock = (sec) => {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  /* ==================== 1. Sticky Masthead & Scroll Spy ==================== */
  const masthead = $("#masthead");
  const mastToggle = $("#mastToggle");
  const navLinks = $$("#mastNav a");

  function setMenu(open) {
    masthead.classList.toggle("open", open);
    mastToggle.setAttribute("aria-expanded", String(open));
  }
  mastToggle.addEventListener("click", () => setMenu(!masthead.classList.contains("open")));
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#masthead")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && masthead.classList.contains("open")) {
      setMenu(false);
      mastToggle.focus();
    }
  });
  navLinks.forEach((a) => a.addEventListener("click", () => setMenu(false)));

  function updateScrollSpy() {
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

  /* ==================== 2. Interactive S^15 Geodesic Lab (Audited 3-Seed Paper 2 Data) ==================== */
  // Exact 3-seed numbers from Paper 2 Supp2 (supp2_s15_manifold_3seed.md, n = 144 envs/cell)
  const slerpProbes = [
    {
      alpha: "0.00",
      t: 0.0,
      geoRad: "0.001",
      stair0: 34.7,
      stair0Sd: "±51.4%",
      stair0Cot: "0.761",
      stair4: 32.6,
      clrCm: 5.6,
      flatCot: 0.552,
      tag: "CRUISE ANCHOR · LOWEST NOMINAL COT",
      note: "At α = 0.00, the policy executes pure energy-efficient CRUISE (5.60 cm clearance, lowest unloaded CoT 0.552 on flat probes) with 100.0% flat pass, but low foot clearance limits 10 cm stairs to 34.7%.",
    },
    {
      alpha: "0.25",
      t: 0.25,
      geoRad: "0.069",
      stair0: 56.2,
      stair0Sd: "±48.5%",
      stair0Cot: "0.775",
      stair4: 52.1,
      clrCm: 5.94,
      flatCot: 0.538,
      tag: "EARLY GEODESIC LIFT · +21.5 PP STAIRS",
      note: "A modest 0.069 rad geodesic step on S¹⁵ lifts swing clearance to 5.94 cm and raises both 0 kg and 4 kg 10 cm stair completion by ~20 pp while preserving flat CoT at 0.538.",
    },
    {
      alpha: "0.50",
      t: 0.5,
      geoRad: "0.137",
      stair0: 63.2,
      stair0Sd: "±45.9%",
      stair0Cot: "0.778",
      stair4: 58.3,
      clrCm: 6.61,
      flatCot: 0.534,
      tag: "MIDPOINT GEODESIC · BALANCED CLEARANCE",
      note: "At the geodesic midpoint (0.137 rad), flat CoT hits 0.534 with 100.0% completion while swing clearance rises smoothly to 6.61 cm and 4 kg loaded stairs reach 58.3%.",
    },
    {
      alpha: "0.75",
      t: 0.75,
      geoRad: "0.210",
      stair0: 94.4,
      stair0Sd: "±5.2%",
      stair0Cot: "0.836",
      stair4: 70.8,
      clrCm: 8.08,
      flatCot: 0.591,
      tag: "SWEET SPOT · PEAK 10 CM STAIRS (94.4%)",
      note: "At α = 0.75, zero-retraining geodesic interpolation reaches the highest unloaded 10 cm stair completion (94.4% ± 5.2%, lower CoT than α = 1.00), showing intermediate S¹⁵ coordinates are dynamically executable.",
    },
    {
      alpha: "1.00",
      t: 1.0,
      geoRad: "0.289",
      stair0: 91.0,
      stair0Sd: "±10.7%",
      stair0Cot: "0.951",
      stair4: 81.2,
      clrCm: 9.76,
      flatCot: 0.708,
      tag: "ROBUST ANCHOR · PEAK 4 KG LOADED (81.2%)",
      note: "At α = 1.00, the full S¹⁵ tangent step maximizes swing-foot clearance (9.76 cm) and 4 kg loaded stair completion (81.2% ± 9.6%), reserved by the D1 monitor for demanding loads and stairs.",
    },
  ];

  // Quadratic Bezier point along M(142,184) Q(204,82) (278,96)
  const P0 = { x: 142, y: 184 };
  const PC = { x: 204, y: 82 };
  const P1 = { x: 278, y: 96 };

  function quadPt(t) {
    const u = 1 - t;
    return {
      x: u * u * P0.x + 2 * u * t * PC.x + t * t * P1.x,
      y: u * u * P0.y + 2 * u * t * PC.y + t * t * P1.y,
    };
  }
  function quadSubPath(t) {
    if (t <= 0.001) return `M ${P0.x} ${P0.y} L ${P0.x} ${P0.y}`;
    const c1 = { x: P0.x + t * (PC.x - P0.x), y: P0.y + t * (PC.y - P0.y) };
    const end = quadPt(t);
    return `M ${P0.x.toFixed(1)} ${P0.y.toFixed(1)} Q ${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  }

  const alphaStops = $$("#alphaStops button");
  const alphaRange = $("#alphaRange");
  const slerpCols = $$("#slerpCols > div");

  function selectAlpha(idx) {
    const p = slerpProbes[idx] || slerpProbes[3];
    alphaStops.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
    if (alphaRange) alphaRange.value = String(idx);

    const pt = quadPt(p.t);
    const arcEl = $("#geoArc");
    const curEl = $("#geoCursor");
    const haloEl = $("#geoCursorHalo");
    const lblEl = $("#geoCursorLbl");
    const tanEl = $("#tanVec");

    if (arcEl) arcEl.setAttribute("d", quadSubPath(p.t));
    if (curEl) {
      curEl.setAttribute("cx", pt.x.toFixed(1));
      curEl.setAttribute("cy", pt.y.toFixed(1));
    }
    if (haloEl) {
      haloEl.setAttribute("cx", pt.x.toFixed(1));
      haloEl.setAttribute("cy", pt.y.toFixed(1));
    }
    if (lblEl) {
      lblEl.setAttribute("x", Math.max(40, pt.x - 24).toFixed(1));
      lblEl.setAttribute("y", Math.max(54, pt.y - 20).toFixed(1));
      lblEl.textContent = `z′(${p.alpha})`;
    }
    if (tanEl) {
      // Tangent direction at P0 is (PC - P0) = (+62, -102)
      const tx = P0.x + p.t * 92;
      const ty = P0.y - p.t * 82;
      tanEl.setAttribute("x2", tx.toFixed(1));
      tanEl.setAttribute("y2", ty.toFixed(1));
    }

    $("#geoReadout").textContent = `α = ${p.alpha} · θ = ${p.geoRad} rad`;
    $("#alphaRegimeTag").textContent = p.tag;
    $("#mStair0").textContent = `${p.stair0.toFixed(1)}%`;
    $("#gStair0").style.width = `${p.stair0}%`;
    $("#sStair0").textContent = `3-seed SD ${p.stair0Sd} · Stair CoT ${p.stair0Cot}`;

    $("#mStair4").textContent = `${p.stair4.toFixed(1)}%`;
    $("#gStair4").style.width = `${p.stair4}%`;
    $("#sStair4").textContent = `Monotonic lift from 32.6% (α = 0.00) → 81.2% (α = 1.00)`;

    $("#mClr").textContent = `${p.clrCm.toFixed(2)} cm`;
    $("#gClr").style.width = `${Math.min(100, (p.clrCm / 10.5) * 100).toFixed(1)}%`;
    $("#sClr").textContent = `Smooth shaping: 5.60 cm (CRUISE) → 9.76 cm (ROBUST)`;

    $("#mCot").textContent = p.flatCot.toFixed(3);
    $("#gCot").style.width = `${Math.min(100, (p.flatCot / 0.85) * 100).toFixed(1)}%`;
    $("#sCot").textContent = `Geodesic step from CRUISE: ${p.geoRad} rad · 100.0% flat pass`;

    $("#alphaNote").textContent = p.note;

    // Highlight matching SLERP video column when alpha hits 0.00 / 0.75 / 1.00
    slerpCols.forEach((col) => {
      const m = Number(col.dataset.match);
      col.classList.toggle("is-highlighted", m === idx);
    });
  }

  alphaStops.forEach((btn) => {
    btn.addEventListener("click", () => selectAlpha(Number(btn.dataset.idx)));
  });
  if (alphaRange) {
    alphaRange.addEventListener("input", () => selectAlpha(Number(alphaRange.value)));
  }
  selectAlpha(3);

  // SLERP Triptych Autoplay & Toggle
  const slerpVid = $("#slerpVideo");
  const slerpBtn = $("#slerpPlay");
  const dialog = $("#cinema");
  let slerpVisible = false;
  let slerpWanted = !reduced.matches;

  function syncSlerpBtn() {
    if (!slerpVid || !slerpBtn) return;
    slerpBtn.textContent = slerpVid.paused ? "Play" : "Pause";
    slerpBtn.setAttribute("aria-label", slerpVid.paused ? "Play SLERP triptych" : "Pause SLERP triptych");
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
        slerpVisible = entry.intersectionRatio >= 0.25;
        syncSlerpPlayback();
      },
      { threshold: 0.25 },
    ).observe(slerpVid);
    syncSlerpBtn();
  }

  /* ==================== 3. Interactive 3-Layer System Blueprint Explorer ==================== */
  const archLayers = [
    {
      badge: "MODULE 01 / 03 · TANGENT ADAPTER ON S¹⁵",
      eq: "z′ = Exp_z(clip(δ_t, 0.9522))",
      img: "media/renders/pillar1_s15_tangent.png",
      alt: "Unit hypersphere S15 tangent-space modulation showing Exp_z(delta_t) bounded by rho_max = 0.9522 rad",
      cap: "Geodesic tangent modulation on S¹⁵: a 144,656-parameter MLP predicts δ_t ∈ T_z S¹⁵, clips its norm at ρ_max = 0.9522 rad, and maps back via Exp_z(δ_t) to shape clearance and balance while keeping all 2.09M base P0 weights bit-frozen.",
    },
    {
      badge: "MODULE 02 / 03 · CAUSAL D1 MONITOR & FSM",
      eq: "τ_shift = 3.61 · τ_hold = 3.43 (75 ticks)",
      img: "media/renders/pillar2_d1_monitor.png",
      alt: "Real 50 Hz s402 causal D1 whitened residual traces for 0 kg nominal versus 5.0 kg load crossing split-conformal thresholds",
      cap: "Real 50 Hz proprioceptive monitoring without force sensors: a five-head ensemble predicts 64-D next-step state s_{t+1}, Ledoit–Wolf whitens 0.10 s / 1.50 s variance-equalized signed residuals, and triggers stance-gated CRUISE→ROBUST shifts and HOLD escalation against four-regime split-conformal quantiles.",
    },
    {
      badge: "MODULE 03 / 03 · EVENT-DRIVEN L2 REPLANNER",
      eq: "Pareto-RCSP (< 1 ms) / 10 LLMs + Validator",
      img: "media/renders/pillar3_l2_replan.png",
      alt: "Top-down B1-proc Fork 0 blueprint with real s402 trajectories showing 0 kg stair shortcut versus 5.0 kg ramp detour",
      cap: "Real B1-proc Fork 0 trajectories: unloaded nominal runs take the 4×10 cm stair shortcut in CRUISE (0 false alarms), while sustained 5.0 kg residual error pauses into HOLD and invokes L2 to reroute onto the 10.08° ramp—supporting zero-weight-edit swap between exact Pareto-RCSP and ten local/cloud LLMs.",
    },
  ];

  const stackBtns = $$("#archStack [role='tab']");
  const archImg = $("#archImg");
  const archZoomBtn = $("#archZoomBtn");
  let activeLayer = 0;

  function selectLayer(idx) {
    activeLayer = idx;
    const item = archLayers[idx] || archLayers[0];
    stackBtns.forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
    $("#archBadge").textContent = item.badge;
    $("#archEq").textContent = item.eq;
    archImg.src = item.img;
    archImg.alt = item.alt;
    $("#archCap").textContent = item.cap;
  }

  stackBtns.forEach((btn) => {
    btn.addEventListener("click", () => selectLayer(Number(btn.dataset.layer)));
  });

  /* ==================== 4. Whole-Body Locomotion Horizontal Filmstrip ==================== */
  const sim = $("#simulationFilm");
  const simSeek = $("#simSeek");
  const simNow = $("#simNow");
  const simDur = $("#simDur");
  const simPlayBtn = $("#simPlay");
  const cueBtns = $$("#cues button");
  const simLangBtns = $$("#simLang button");
  const feature = $("#feature");

  let simVisible = false;
  let simWanted = !reduced.matches;

  function syncSimButton() {
    const paused = sim.paused;
    simPlayBtn.setAttribute("aria-label", paused ? "Play locomotion reel" : "Pause locomotion reel");
    simPlayBtn.querySelector("use").setAttribute("href", paused ? "#ic-play" : "#ic-pause");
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

    let active = 0;
    cueBtns.forEach((btn, i) => {
      const start = Number(btn.dataset.at);
      const dur = Number(btn.dataset.dur || 6);
      const bar = btn.querySelector(".seg-prog i");
      if (t >= start - 0.05) active = i;
      let pct = 0;
      if (t >= start + dur) pct = 100;
      else if (t > start) pct = ((t - start) / dur) * 100;
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;
    });

    cueBtns.forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === active)));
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

  cueBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sim.currentTime = Number(btn.dataset.at);
      simWanted = true;
      updateSimProgress();
      syncSimPlayback();
    });
  });

  simLangBtns.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      simLangBtns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
      const isZh = i === 1;
      cueBtns.forEach((c) => {
        c.querySelector(".seg-title").textContent = isZh ? c.dataset.cn : c.dataset.en;
        c.querySelector(".seg-sub").textContent = isZh ? c.dataset.subCn : c.dataset.subEn;
      });
    });
  });

  new IntersectionObserver(
    ([entry]) => {
      simVisible = entry.intersectionRatio >= 0.3;
      syncSimPlayback();
    },
    { threshold: 0.3 },
  ).observe(sim);

  const expandBtn = $("#expand");
  expandBtn.addEventListener("click", () => {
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
    expandBtn.focus();
  });

  /* ==================== 5. High-Resolution Figure Lightbox ==================== */
  const figModal = $("#figModal");
  const figModalImg = $("#figModalImg");
  const figModalCap = $("#figModalCap");

  function openFigureModal(src, cap) {
    figModalImg.src = src;
    figModalImg.alt = cap;
    figModalCap.textContent = cap;
    figModal.showModal();
  }

  $$(".atlas-trigger").forEach((btn) => {
    btn.addEventListener("click", () => openFigureModal(btn.dataset.zoomSrc, btn.dataset.zoomCap));
  });
  const openActiveLayerModal = () => {
    const item = archLayers[activeLayer];
    openFigureModal(item.img, `${item.badge} — ${item.cap}`);
  };
  archZoomBtn.addEventListener("click", openActiveLayerModal);
  const archZoomBtn2 = $("#archZoomBtn2");
  if (archZoomBtn2) archZoomBtn2.addEventListener("click", openActiveLayerModal);
  $("#figModalClose").addEventListener("click", () => figModal.close());
  figModal.addEventListener("click", (e) => {
    if (e.target === figModal) figModal.close();
  });

  /* ==================== 6. Booktabs Audited Benchmark Tables ==================== */
  function barHtml(pct, label, style = "") {
    const w = Math.max(0, Math.min(100, pct)).toFixed(1);
    return `<div class="bar-cell"><div class="bar-track"><div class="bar-fill ${style}" style="width:${w}%"></div></div><span>${label}</span></div>`;
  }

  const tabs = [
    {
      title: "Table I · Confirmatory Primary Endpoints & Ablations",
      lead: "Primary paired benchmark (n = 384 episodes/controller across 3 seeds, 6,144 confirmatory episodes total). A0, A1, and A3 lock the trained S¹⁵ adapter in Always-CRUISE; A6 uses a matched KP5 goal residual through frozen P0.",
      footnote: "All co-primary endpoints (A4 vs strongest baseline A9) hold at p = 0.00010 (10,000 paired sign-flips, conditional on 3 fixed checkpoints) with zero mid-stride flips across all 6,144 episodes. Secondary suites (n = 192/suite): Load Reversal 95.31±4.13%, Closure & Tight Budget 70.31±12.50%, OOD Heavy Payload 93.23±7.71%.",
      headers: ["Controller", "Success (Mean ± SD)", "Fall %", "Timeout %", "CoT", "Replans/Ep"],
      rows: [
        { cls: "highlight", cells: ["A4 (Proposed · L1+L2)", barHtml(81.51, "81.51 ± 6.64%", "accent"), "17.2%", "1.0%", "0.724", "1.14"] },
        { cls: "ref", cells: ["A7 (Informed Ref., t=0 load)", barHtml(87.24, "87.24 ± 9.89%"), "11.5%", "1.3%", "0.722", "0.00"] },
        { cls: "", cells: ["A9 (Always-ROBUST)", barHtml(68.75, "68.75 ± 14.32%", "muted"), "30.7%", "0.5%", "0.824", "0.00"] },
        { cls: "", cells: ["A3 (D1+L2, Locked CRUISE)", barHtml(51.56, "51.56 ± 32.81%", "muted"), "47.1%", "1.3%", "0.631", "0.75"] },
        { cls: "", cells: ["A1 (CRUISE Detour)", barHtml(51.3, "51.30 ± 18.03%", "muted"), "14.6%", "34.1%", "0.600", "0.00"] },
        { cls: "", cells: ["A2 (L1 Mode Shift Only)", barHtml(47.4, "47.40 ± 37.44%", "muted"), "52.6%", "0.0%", "0.753", "0.00"] },
        { cls: "", cells: ["A10b (Frozen Load-DR S¹⁵)", barHtml(41.67, "41.67 ± 40.34%", "muted"), "57.8%", "0.5%", "1.095", "0.00"] },
        { cls: "", cells: ["A0 (Always-CRUISE)", barHtml(30.21, "30.21 ± 50.98%", "muted"), "69.8%", "0.0%", "0.684", "0.00"] },
        { cls: "", cells: ["A10 (Load-DR Finetuned)", barHtml(1.04, "1.04 ± 0.45%", "muted"), "98.4%", "0.5%", "0.807", "0.00"] },
        { cls: "", cells: ["A6 (KP5 Goal Residual)", barHtml(0.0, "0.00 ± 0.00%", "muted"), "97.1%", "2.3%", "—", "1.61"] },
      ],
    },
    {
      title: "Table II · Replanning-Matched Component Attribution",
      lead: "Paired four-suite study (n = 192 episodes/suite, 3 seeds; 3,840 runs) separating dual-mode S¹⁵ adaptation from L2 replanning. A9_L2 and A10b_L2 share A4's D1 monitor; A10b_OracleL2 uses a causal oracle; A11 trains two independent S¹⁵ adapters.",
      footnote: "Even with identical L2 replanning, dual-mode A4 cuts paired 0 kg CoT by 16.21% (Standard) and 19.98% (Load Reversal) vs A9_L2, eliminates Standard unloaded false alarms (0 vs 6), and cuts max switching action jump J_sw from 4.07 (A11) to 1.95 in 155/166 matched pairs.",
      headers: ["Controller", "Standard", "OOD Heavy", "0 kg CoT (A4 Δ)", "J_sw", "FA (HOLD/Replan)", "Recall"],
      rows: [
        { cls: "highlight", cells: ["A4 (Proposed)", barHtml(80.73, "80.73 ± 14.4%", "accent"), "90.10 ± 9.4%", "0.680 (Ref.)", "1.953", "0 / 0", "122 / 121"] },
        { cls: "", cells: ["A9_L2 (Always-ROBUST + L2)", barHtml(78.65, "78.65 ± 16.7%"), "77.60 ± 22.9%", "0.810 (−16.21%)", "—", "6 / 6", "110 / 107"] },
        { cls: "", cells: ["A10b_OracleL2 (Load-DR)", barHtml(43.23, "43.23 ± 12.7%", "muted"), "59.38 ± 39.9%", "1.130 (−40.32%)", "—", "0 / 0", "125 / 86"] },
        { cls: "", cells: ["A10b_L2 (Load-DR + D1)", barHtml(37.5, "37.50 ± 21.7%", "muted"), "52.60 ± 41.6%", "1.135 (−40.06%)", "—", "67 / 46", "125 / 91"] },
        { cls: "", cells: ["A11 (2-Adapter, 2× Params)", barHtml(23.44, "23.44 ± 19.6%", "muted"), "35.42 ± 11.8%", "— (0% pass)", "4.221", "1 / 1", "78 / 72"] },
      ],
    },
    {
      title: "Table III · Continuous S¹⁵ SLERP Modulation & Local Geometry",
      lead: "Zero-retraining interpolation across five geodesic weights α ∈ {0, 0.25, 0.50, 0.75, 1.0} between CRUISE (α = 0) and ROBUST (α = 1) on S¹⁵ (n = 144 envs/cell, 3 seeds).",
      footnote: "On level ground (1,600 pts/seed), TwoNN (4.82 ± 0.13) and PCA Participation Ratio (4.94 ± 0.20) estimate local dimension near 4.8 with decoder Spearman correlation ρ_S = 0.9821. Under 3 kg load + 0.5 s stair transition, SLERP (84.7%) matches 29-D action blending (86.1%).",
      headers: ["Probe / Regime", "α = 0.00 (CRUISE)", "α = 0.50", "α = 0.75 (SLERP)", "α = 1.00 (ROBUST)"],
      rows: [
        { cls: "", cells: ["Unloaded Flat Completion", "100.0%", "100.0%", "100.0%", "100.0%"] },
        { cls: "", cells: ["Flat Swing-Foot Clearance", "5.60 cm", "6.61 cm", "8.08 cm", "9.76 cm"] },
        { cls: "highlight", cells: ["10 cm Unloaded Stairs Pass", "34.7%", "63.2%", barHtml(94.4, "94.4% (Peak)", "accent"), "91.0%"] },
        { cls: "ref", cells: ["10 cm Stairs · 4.0 kg Load", "32.6%", "58.3%", "70.8%", barHtml(81.2, "81.2% (Peak)")] },
        { cls: "", cells: ["Flat Mechanical CoT / Geo rad", "0.552 / 0.001", "0.534 / 0.137", "0.591 / 0.210", "0.708 / 0.289"] },
      ],
    },
    {
      title: "Table IV · Ten-Model Local-to-Cloud L2 Scaling & Latency",
      lead: "Zero-weight-edit swap of five local (1.5B–14B) and five cloud LLMs behind the unified L2 interface across 3 policy seeds (6,264 runs, 16,143 live calls, 0 mid-stride flips).",
      footnote: "Full L1 lifts all 10 models on Standard Mission (+14.58 to +29.17 pp, p ≤ 0.0336). Cloud models reach up to 85.83% Success & Comply on 5-Constraint Language Suite (p < 10⁻⁶ vs route-proxy A4 45.83%), whereas charging inference delay as 50 Hz HOLD steps drops the slowest cloud models to 20.83%–22.92% on tight budgets.",
      headers: ["L2 Planner (Host)", "Standard Tool A8", "Full-L1 Δ", "5-Constraint S&C", "Tight Budget (Latency)", "Mean Call"],
      rows: [
        { cls: "ref", cells: ["A4 Exact Pareto-RCSP (Ref.)", barHtml(79.17, "79.17%"), "—", "45.83% (proxy)", "68.75%", "< 1 ms"] },
        { cls: "", cells: ["Qwen2.5-1.5B (Local)", barHtml(67.71, "67.71%", "muted"), "+14.58 pp", "29.17%", "41.67%", "0.77 s"] },
        { cls: "", cells: ["Qwen2.5-3B (Local)", barHtml(83.33, "83.33%"), "+29.17 pp", "53.33%", "52.08%", "0.84 s"] },
        { cls: "", cells: ["Qwen2.5-7B (Local)", barHtml(75.0, "75.00%"), "+22.92 pp", "63.33%", "54.17%", "1.00 s"] },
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

  const studyBtns = $$("#studies [role='tab']");
  const resultBox = $("#result");

  function showStudy(idx) {
    studyBtns.forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
    const t = tabs[idx];
    const headHtml = t.headers.map((h) => `<th>${h}</th>`).join("");
    const bodyHtml = t.rows
      .map((r) => `<tr class="${r.cls}">${r.cells.map((c) => `<td>${c}</td>`).join("")}</tr>`)
      .join("");
    resultBox.innerHTML = `
      <h4 class="result-heading">${t.title}</h4>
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

  /* ==================== 7. Copy BibTeX (Hero + Colophon) ==================== */
  async function copyBibtex(btn, idleLabel) {
    const text = $("#bib").innerText.trim();
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied ✓";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("#bib"));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      btn.textContent = document.execCommand("copy") ? "Copied ✓" : "Press Ctrl / ⌘ + C";
    }
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.textContent = idleLabel;
    }, 2200);
  }

  const copyBtn = $("#copy");
  if (copyBtn) copyBtn.addEventListener("click", () => copyBibtex(copyBtn, "Copy BibTeX"));
  const heroCopyBtn = $("#heroCopyBib");
  if (heroCopyBtn) heroCopyBtn.addEventListener("click", () => copyBibtex(heroCopyBtn, "Copy BibTeX"));

  document.addEventListener("visibilitychange", () => {
    syncSimPlayback();
    syncSlerpPlayback();
  });
})();
