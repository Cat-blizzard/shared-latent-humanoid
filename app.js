(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const fmtClock = (sec) => {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  /* ==================== 1. Floating Glass Capsule Nav & Scroll Spy ==================== */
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
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    let current = navLinks[0];
    if (atBottom) {
      current = navLinks[navLinks.length - 1];
    } else {
      for (const a of navLinks) {
        const target = $(a.getAttribute("href"));
        if (target && target.getBoundingClientRect().top < window.innerHeight * 0.38) {
          current = a;
        }
      }
    }
    navLinks.forEach((a) => a.classList.toggle("active", a === current));
  }
  window.addEventListener("scroll", updateScrollSpy, { passive: true });
  window.addEventListener("resize", updateScrollSpy);
  updateScrollSpy();

  /* ==================== 2. Shared Real 5-Stop Paper 2 S^15 Probes (Unchanged Audited Data) ==================== */
  const slerpProbes = [
    {
      alpha: "0.00",
      label: "Cruise anchor",
      t: 0.0,
      geoRad: "0.001",
      stair0: 34.7,
      stair0Sd: "±51.4%",
      stair0Cot: "0.761",
      stair4: 32.6,
      clrCm: 5.6,
      flatCot: 0.552,
      tag: "CRUISE ANCHOR · FLAT COT 0.552 (5.60 CM CLEARANCE)",
      note: "At α = 0.00, the policy executes pure nominal CRUISE (5.60 cm flat clearance, flat CoT 0.552 vs 0.708 at ROBUST) with 100.0% flat pass, while low foot clearance limits 10 cm stairs to 34.7%.",
    },
    {
      alpha: "0.25",
      label: "Geodesic lift",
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
      label: "Balanced midpoint",
      t: 0.5,
      geoRad: "0.137",
      stair0: 63.2,
      stair0Sd: "±45.9%",
      stair0Cot: "0.778",
      stair4: 58.3,
      clrCm: 6.61,
      flatCot: 0.534,
      tag: "BALANCED MIDPOINT · LOWEST FLAT PROBE COT (0.534)",
      note: "At the geodesic midpoint (0.137 rad flat radius), flat probe CoT reaches its minimum (0.534) with 100.0% completion while flat clearance rises to 6.61 cm and 4 kg stairs reach 58.3%.",
    },
    {
      alpha: "0.75",
      label: "Stair sweet spot",
      t: 0.75,
      geoRad: "0.210",
      stair0: 94.4,
      stair0Sd: "±5.2%",
      stair0Cot: "0.836",
      stair4: 70.8,
      clrCm: 8.08,
      flatCot: 0.591,
      tag: "SWEET SPOT · PEAK 10 CM STAIRS (94.4% ± 5.2%)",
      note: "At α = 0.75, zero-retraining geodesic interpolation reaches the highest unloaded 10 cm stair completion (94.4% ± 5.2%, lower CoT than α = 1.00), showing intermediate S¹⁵ coordinates are dynamically executable.",
    },
    {
      alpha: "1.00",
      label: "Robust anchor",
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

  // Quadratic Bezier path for Orbital S^15 SVG: M 52 162 Q 230 16 408 128
  const Q0 = { x: 52, y: 162 };
  const QC = { x: 230, y: 16 };
  const Q1 = { x: 408, y: 128 };

  function quadPt(t) {
    const u = 1 - t;
    return {
      x: u * u * Q0.x + 2 * u * t * QC.x + t * t * Q1.x,
      y: u * u * Q0.y + 2 * u * t * QC.y + t * t * Q1.y,
    };
  }
  function quadSubPath(t) {
    if (t <= 0.001) return `M ${Q0.x} ${Q0.y} L ${Q0.x} ${Q0.y}`;
    const c1 = { x: Q0.x + t * (QC.x - Q0.x), y: Q0.y + t * (QC.y - Q0.y) };
    const end = quadPt(t);
    return `M ${Q0.x} ${Q0.y} Q ${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  }

  // Sync both Hero 5-node Bézier ribbon AND Chapter 01 S^15 Orbital Explorer + SLERP overlays
  const ribbonNodes = $$("#heroRibbonNodes .r-node");
  const ribbonSummary = $("#ribbonSummary");
  const ribbonGlow = $("#ribbonGlow");
  const alphaPills = $$("#alphaPills button");
  const alphaSlider = $("#alphaSlider");
  const svgNodes = $$("#svgProbeNodes .svg-node");
  const tripOverlays = $$("#triptychOverlays span");

  function setProbeState(idx, syncHeroFrame = false) {
    const p = slerpProbes[idx] || slerpProbes[3];

    // Hero Ribbon
    ribbonNodes.forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === idx)));
    if (ribbonSummary) {
      ribbonSummary.textContent = `α = ${p.alpha} · ${p.label} · ${p.stair0.toFixed(1)}% (0 kg) · ${p.clrCm.toFixed(2)} cm flat clearance · Flat CoT ${p.flatCot.toFixed(3)}`;
    }
    if (ribbonGlow) {
      const len = ribbonGlow.getTotalLength ? ribbonGlow.getTotalLength() : 1000;
      const frac = Math.max(0.02, p.t);
      ribbonGlow.style.strokeDasharray = `${(len * frac).toFixed(1)} ${len.toFixed(1)}`;
    }
    if (syncHeroFrame && typeof window.__jumpHeroFrame === "function") {
      const targetBtn = ribbonNodes[idx];
      if (targetBtn && targetBtn.dataset.frame) {
        window.__jumpHeroFrame(Number(targetBtn.dataset.frame), false);
      }
    }

    // Chapter 01 Explorer SVG & Gauges
    alphaPills.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
    if (alphaSlider) alphaSlider.value = String(idx);

    const pt = quadPt(p.t);
    const arc = $("#labArc");
    const cur = $("#labCursor");
    const halo = $("#labCursorHalo");
    const lbl = $("#labCursorText");
    if (arc) arc.setAttribute("d", quadSubPath(p.t));
    if (cur) {
      cur.setAttribute("cx", pt.x.toFixed(1));
      cur.setAttribute("cy", pt.y.toFixed(1));
    }
    if (halo) {
      halo.setAttribute("cx", pt.x.toFixed(1));
      halo.setAttribute("cy", pt.y.toFixed(1));
    }
    if (lbl) {
      lbl.setAttribute("x", Math.min(355, Math.max(20, pt.x - 32)).toFixed(1));
      lbl.setAttribute("y", Math.max(30, pt.y - 24).toFixed(1));
      lbl.textContent = `α = ${p.alpha}`;
    }

    $("#labGeoVal").textContent = `α = ${p.alpha} · ${p.geoRad} rad (flat)`;
    $("#labTag").textContent = p.tag;
    $("#mStair0").textContent = `${p.stair0.toFixed(1)}%`;
    $("#sStair0").textContent = `${p.stair0Sd} SD · Stair CoT ${p.stair0Cot}`;
    $("#mStair4").textContent = `${p.stair4.toFixed(1)}%`;
    $("#mClr").textContent = `${p.clrCm.toFixed(2)} cm`;
    $("#mCot").textContent = p.flatCot.toFixed(3);
    $("#sCot").textContent = `${p.geoRad} rad (flat) · 100.0% flat pass`;
    $("#labNote").textContent = p.note;

    tripOverlays.forEach((el) => {
      el.classList.toggle("is-on", Number(el.dataset.match) === idx);
    });
  }

  ribbonNodes.forEach((btn) => {
    btn.addEventListener("click", () => setProbeState(Number(btn.dataset.idx), true));
  });
  alphaPills.forEach((btn) => {
    btn.addEventListener("click", () => setProbeState(Number(btn.dataset.idx), false));
  });
  svgNodes.forEach((node) => {
    node.addEventListener("click", () => setProbeState(Number(node.dataset.idx), false));
  });
  if (alphaSlider) {
    alphaSlider.addEventListener("input", () => setProbeState(Number(alphaSlider.value), false));
  }
  setProbeState(3, false);

  /* ==================== 3. SLERP Triptych Curved Playbar ==================== */
  const slerpVid = $("#slerpVideo");
  const slerpBtn = $("#slerpPlay");
  const slerpSeek = $("#slerpSeek");
  const slerpClock = $("#slerpClock");
  const cinemaDialog = $("#cinema");

  let slerpVisible = false;
  let slerpWanted = !reduced.matches;

  function syncSlerpBtn() {
    if (!slerpVid || !slerpBtn) return;
    slerpBtn.setAttribute("aria-label", slerpVid.paused ? "Play SLERP triptych" : "Pause SLERP triptych");
    slerpBtn.querySelector("use").setAttribute("href", slerpVid.paused ? "#play" : "#pause");
  }
  function syncSlerpPlayback() {
    if (!slerpVid) return;
    if (slerpVisible && slerpWanted && !document.hidden && !cinemaDialog.open) {
      slerpVid.play().catch(() => syncSlerpBtn());
    } else {
      slerpVid.pause();
    }
  }
  if (slerpVid) {
    const toggleSlerp = () => {
      slerpWanted = slerpVid.paused;
      syncSlerpPlayback();
    };
    slerpVid.addEventListener("click", toggleSlerp);
    slerpBtn.addEventListener("click", toggleSlerp);
    slerpVid.addEventListener("play", syncSlerpBtn);
    slerpVid.addEventListener("pause", syncSlerpBtn);
    slerpVid.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(slerpVid.duration) && slerpVid.duration > 0) {
        slerpSeek.max = String(slerpVid.duration.toFixed(2));
      }
    });
    slerpVid.addEventListener("timeupdate", () => {
      const cur = slerpVid.currentTime || 0;
      const dur = slerpVid.duration || 3.92;
      slerpSeek.value = String(cur);
      slerpClock.textContent = `${cur.toFixed(2)} / ${dur.toFixed(2)} s`;
    });
    slerpSeek.addEventListener("input", () => {
      slerpVid.currentTime = Number(slerpSeek.value);
    });
    new IntersectionObserver(
      ([entry]) => {
        slerpVisible = entry.intersectionRatio >= 0.25;
        syncSlerpPlayback();
      },
      { threshold: 0.25 },
    ).observe(slerpVid);
    syncSlerpBtn();
  }

  /* ==================== 4. Chapter 02: Rounded Cinema Theater ==================== */
  const sim = $("#simulationFilm");
  const simSeek = $("#simSeek");
  const simNow = $("#simNow");
  const simDur = $("#simDur");
  const simPlayBtn = $("#simPlay");
  const cues = $$("#cues button");
  const simLangBtns = $$("#simLang button");
  const simDesc = $("#simDesc");
  const simThumb = $("#simThumb");
  const feature = $("#feature");

  let simVisible = false;
  let simWanted = !reduced.matches;
  let simZh = false;
  let activeCue = 0;

  function syncSimBtn() {
    const paused = sim.paused;
    simPlayBtn.setAttribute("aria-label", paused ? "Play simulation" : "Pause simulation");
    simPlayBtn.querySelector("use").setAttribute("href", paused ? "#play" : "#pause");
  }
  function syncSimPlayback() {
    if (simVisible && simWanted && !document.hidden && !cinemaDialog.open) {
      sim.play().catch(() => syncSimBtn());
    } else {
      sim.pause();
    }
  }

  function applyCueUI(idx) {
    activeCue = idx;
    cues.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
    const cur = cues[idx];
    if (!cur) return;
    simDesc.textContent = simZh ? cur.dataset.descCn : cur.dataset.descEn;
    if (cur.dataset.thumb && simThumb.getAttribute("src") !== cur.dataset.thumb) {
      simThumb.setAttribute("src", cur.dataset.thumb);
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
    if (idx !== activeCue) applyCueUI(idx);
  }

  sim.addEventListener("loadedmetadata", () => {
    simSeek.max = String(sim.duration || 30);
    simDur.textContent = fmtClock(sim.duration || 30);
    updateSimProgress();
  });
  sim.addEventListener("timeupdate", updateSimProgress);
  sim.addEventListener("seeked", updateSimProgress);
  sim.addEventListener("play", syncSimBtn);
  sim.addEventListener("pause", syncSimBtn);
  sim.addEventListener("ended", () => {
    sim.currentTime = 0;
    if (simWanted) sim.play().catch(() => {});
  });

  const toggleSim = () => {
    simWanted = sim.paused;
    syncSimPlayback();
  };
  sim.addEventListener("click", toggleSim);
  simPlayBtn.addEventListener("click", toggleSim);

  simSeek.addEventListener("input", () => {
    sim.currentTime = Number(simSeek.value);
    updateSimProgress();
  });

  cues.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      sim.currentTime = Number(btn.dataset.at);
      simWanted = true;
      applyCueUI(i);
      syncSimPlayback();
    });
  });

  simLangBtns.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      simLangBtns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
      simZh = i === 1;
      cues.forEach((c) => {
        const text = simZh ? c.dataset.cn : c.dataset.en;
        const [label, stamp] = text.split(" · ");
        c.querySelector("span").textContent = label;
        c.querySelector("small").textContent = stamp || "";
      });
      applyCueUI(activeCue);
    });
  });

  new IntersectionObserver(
    ([entry]) => {
      simVisible = entry.intersectionRatio >= 0.3;
      syncSimPlayback();
    },
    { threshold: 0.3 },
  ).observe(sim);

  const expandBtn = $("#simExpand");
  expandBtn.addEventListener("click", () => {
    feature.src = sim.currentSrc || sim.src;
    feature.poster = sim.poster;
    feature.currentTime = sim.currentTime || 0;
    cinemaDialog.showModal();
    syncSimPlayback();
    feature.play().catch(() => {});
  });
  $("#close").addEventListener("click", () => cinemaDialog.close());
  cinemaDialog.addEventListener("click", (e) => {
    if (e.target === cinemaDialog) cinemaDialog.close();
  });
  cinemaDialog.addEventListener("close", () => {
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

  /* ==================== 5. Chapter 03: Clean Rounded Audited Tables ==================== */
  function barHtml(pct, label, style = "") {
    const w = Math.max(0, Math.min(100, pct)).toFixed(1);
    return `<div class="bar-cell"><div class="bar-track"><div class="bar-fill ${style}" style="width:${w}%"></div></div><span>${label}</span></div>`;
  }

  const tabs = [
    {
      title: "S¹⁵ Geodesic SLERP Probe Sweep (3 Seeds · n = 144 Envs / Cell)",
      lead: "Zero-retraining spherical linear interpolation along Exp<sub>z₀</sub>(α δ<sub>t</sub>) on ambient 15-D S¹⁵ between CRUISE (α = 0.00) and ROBUST (α = 1.00). Highlighted row α = 0.75 achieves peak unloaded 10 cm stair completion with lower CoT than α = 1.00.",
      footnote: "All 5 stops achieve 100.0% ± 0.0% unloaded flat completion; geodesic radii shown are flat 0 kg probes (0 kg stair radii: 0.001 / 0.064 / 0.128 / 0.194 / 0.266 rad). On level ground (1,600 pts/seed, ambient d = 15), TwoNN (4.82 ± 0.13) and PCA PR (4.94 ± 0.20) estimate local intrinsic dimension near 4.8 with decoder Spearman ρ<sub>S</sub> = 0.9821.",
      headers: ["SLERP α", "Flat Geo. Radius", "0 kg 10 cm Stairs", "4 kg 10 cm Stairs", "Flat Clearance", "Flat CoT"],
      rows: [
        { cls: "", cells: ["α = 0.00 (CRUISE)", "0.001 rad", barHtml(34.7, "34.7% ± 51.4%", "muted"), "32.6% ± 53.0%", "5.60 cm", "0.552"] },
        { cls: "", cells: ["α = 0.25", "0.069 rad", barHtml(56.2, "56.2% ± 48.5%"), "52.1% ± 49.3%", "5.94 cm", "0.538"] },
        { cls: "", cells: ["α = 0.50", "0.137 rad", barHtml(63.2, "63.2% ± 45.9%"), "58.3% ± 50.9%", "6.61 cm", "0.534"] },
        { cls: "highlight", cells: ["α = 0.75 (Peak)", "0.210 rad", barHtml(94.4, "94.4% ± 5.2%", "accent"), "70.8% ± 19.9%", "8.08 cm", "0.591"] },
        { cls: "ref", cells: ["α = 1.00 (ROBUST)", "0.289 rad", barHtml(91.0, "91.0% ± 10.7%"), "81.2% ± 9.6%", "9.76 cm", "0.708"] },
      ],
    },
    {
      title: "Confirmatory Primary Endpoints & Ablations (n = 384 / Arm)",
      lead: "Primary paired benchmark across 3 seeds (6,144 confirmatory episodes total). All co-primary endpoints (A4 vs strongest fixed-mode baseline A9) hold at p = 0.00010 with zero mid-stride flips.",
      footnote: "Secondary generalization suites (n = 192/suite): Load Reversal 95.31±4.13%, Closure & Tight Budget 70.31±12.50%, OOD Heavy Payload 93.23±7.71%.",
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
      title: "Replanning-Matched Component Attribution (3,840 Runs)",
      lead: "Paired four-suite study separating dual-mode S¹⁵ adaptation from L2 replanning. A9_L2 and A10b_L2 share A4's exact D1 monitor, A10b_OracleL2 uses a causal oracle, and A11 uses its own D1.",
      footnote: "Even with identical L2 replanning, dual-mode A4 cuts paired 0 kg CoT by 16.21% (Standard) and 19.98% (Load Reversal) vs A9_L2, eliminates Standard unloaded false alarms (0 vs 6), and cuts max switching action jump J<sub>sw</sub> from 4.07 (A11) to 1.95 across n = 166 matched pairs (A4 lower in 155/166; table column reports all-episode means 4.221 [n=191] vs 1.953 [n=167]).",
      headers: ["Controller", "Standard", "OOD Heavy", "0 kg CoT (A4 Δ)", "J<sub>sw</sub>", "FA (HOLD/Replan)", "Recall"],
      rows: [
        { cls: "highlight", cells: ["A4 (Proposed)", barHtml(80.73, "80.73 ± 14.4%", "accent"), "90.10 ± 9.4%", "0.680 (Ref.)", "1.953", "0 / 0", "122 / 121"] },
        { cls: "", cells: ["A9_L2 (Always-ROBUST + L2)", barHtml(78.65, "78.65 ± 16.7%"), "77.60 ± 22.9%", "0.810 (−16.21%)", "—", "6 / 6", "110 / 107"] },
        { cls: "", cells: ["A10b_OracleL2 (Load-DR)", barHtml(43.23, "43.23 ± 12.7%", "muted"), "59.38 ± 39.9%", "1.130 (−40.32%)", "—", "0 / 0", "125 / 86"] },
        { cls: "", cells: ["A10b_L2 (Load-DR + D1)", barHtml(37.5, "37.50 ± 21.7%", "muted"), "52.60 ± 41.6%", "1.135 (−40.06%)", "—", "67 / 46", "125 / 91"] },
        { cls: "", cells: ["A11 (2-Adapter, 2× Params)", barHtml(23.44, "23.44 ± 19.6%", "muted"), "35.42 ± 11.8%", "— (0% pass)", "4.221", "1 / 1", "78 / 72"] },
      ],
    },
    {
      title: "Ten-Model Local-to-Cloud L2 Scaling & Latency (6,264 Runs)",
      lead: "Zero-weight-edit swap of five local (1.5B–14B) and five cloud LLMs behind the unified L2 interface across 3 policy seeds (16,143 live calls, 0 mid-stride flips).",
      footnote: "Full L1 lifts all 10 models on Standard Mission (+14.58 to +29.17 pp, p ≤ 0.0336). Charging inference latency as 50 Hz HOLD steps drops the slowest cloud models to 20.83%–22.92% on tight budgets.",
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

  function showStudy(idx, moveFocus = false) {
    studyBtns.forEach((b, i) => {
      const selected = i === idx;
      b.setAttribute("aria-selected", String(selected));
      b.setAttribute("tabindex", selected ? "0" : "-1");
      if (selected && moveFocus) b.focus();
    });
    const activeTab = studyBtns[idx];
    if (activeTab && activeTab.id) {
      resultBox.setAttribute("aria-labelledby", activeTab.id);
    }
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

  studyBtns.forEach((b, i) => {
    b.addEventListener("click", () => showStudy(i, false));
    b.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight") next = (i + 1) % studyBtns.length;
      else if (e.key === "ArrowLeft") next = (i - 1 + studyBtns.length) % studyBtns.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = studyBtns.length - 1;
      if (next !== null) {
        e.preventDefault();
        showStudy(next, true);
      }
    });
  });
  showStudy(0, false);

  /* ==================== 6. Chapter 04: Scrollable Figure Gallery + Keyboard Zoom Lightbox ==================== */
  const figCarousel = $("#figCarousel");
  const figPrev = $("#figPrev");
  const figNext = $("#figNext");
  const figButtons = $$(".fig-zoom-btn");
  const pillarButtons = $$(".pillar-capsule");
  const figModal = $("#figModal");
  const figModalImg = $("#figModalImg");
  const figModalCap = $("#figModalCap");
  const figModalNav = $("#figModalNav");

  const figureItems = figButtons.map((b) => ({
    src: b.dataset.zoomSrc,
    cap: b.dataset.zoomCap,
  }));
  let modalFigIdx = -1;

  function scrollCarousel(dir) {
    if (!figCarousel) return;
    const step = Math.max(320, figCarousel.clientWidth * 0.78);
    figCarousel.scrollBy({ left: dir * step, behavior: reduced.matches ? "auto" : "smooth" });
  }
  if (figPrev) figPrev.addEventListener("click", () => scrollCarousel(-1));
  if (figNext) figNext.addEventListener("click", () => scrollCarousel(1));

  function openModalImage(src, cap, idx = -1) {
    modalFigIdx = idx;
    figModalImg.src = src;
    figModalImg.alt = cap;
    figModalCap.textContent = cap;
    figModalNav.style.display = idx >= 0 ? "flex" : "none";
    if (!figModal.open) figModal.showModal();
  }

  figButtons.forEach((b) => {
    b.addEventListener("click", () => {
      openModalImage(b.dataset.zoomSrc, b.dataset.zoomCap, Number(b.dataset.figIdx));
    });
  });
  pillarButtons.forEach((b) => {
    b.addEventListener("click", () => openModalImage(b.dataset.zoomSrc, b.dataset.zoomCap, -1));
  });

  function stepModalFigure(delta) {
    if (modalFigIdx < 0) return;
    const next = (modalFigIdx + delta + figureItems.length) % figureItems.length;
    openModalImage(figureItems[next].src, figureItems[next].cap, next);
  }
  $("#figModalPrev").addEventListener("click", () => stepModalFigure(-1));
  $("#figModalNext").addEventListener("click", () => stepModalFigure(1));
  $("#figModalClose").addEventListener("click", () => figModal.close());
  figModal.addEventListener("click", (e) => {
    if (e.target === figModal) figModal.close();
  });
  document.addEventListener("keydown", (e) => {
    if (!figModal.open || modalFigIdx < 0) return;
    if (e.key === "ArrowRight") stepModalFigure(1);
    else if (e.key === "ArrowLeft") stepModalFigure(-1);
  });

  /* ==================== 7. Copy BibTeX ==================== */
  async function copyBib(btn, idleLabel) {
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
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.textContent = idleLabel;
    }, 2200);
  }

  const copyBtn = $("#copy");
  if (copyBtn) copyBtn.addEventListener("click", () => copyBib(copyBtn, "Copy BibTeX"));
  const heroCopyBtn = $("#heroCopyBib");
  if (heroCopyBtn) heroCopyBtn.addEventListener("click", () => copyBib(heroCopyBtn, "Copy BibTeX"));

  document.addEventListener("visibilitychange", () => {
    syncSimPlayback();
    syncSlerpPlayback();
  });
})();
