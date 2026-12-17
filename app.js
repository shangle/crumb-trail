// Crumb Trail — Main Game Controller (v2 — xQc Polish Pass)
// Zero-spoiler live editing, Space=Pause, R=Restart, max-reach drag ring, bridge anchor pads, endpoint-1 drag fix & WebAudio splash/chime foley.
(function () {
  'use strict';

  const E = window.CrumbEngine;
  const R = window.CrumbRenderer;
  const A = window.CrumbAudio;

  const GIST_ID = 'e12e3b630e6eb07841370e45f1ea0583';
  const REPO_SLUG = 'shangle/crumb-trail';
  const LS_RECORDS = 'crumb_trail_records_v1';
  const LS_STARS = 'crumb_trail_stars_v1';
  const LS_SHEET = 'crumb_trail_sheet_url';

  const canvas = document.getElementById('sidewalk');
  const ctx = canvas.getContext('2d');
  const slateHud = document.getElementById('slate-hud');
  const shiftToast = document.getElementById('shift-toast');
  const victoryCard = document.getElementById('victory-card');
  const postBox = document.getElementById('post-box');
  const solInput = document.getElementById('url-sol-input');
  const telemetryScript = document.getElementById('ai-telemetry');
  const pauseBtn = document.getElementById('btn-pause');
  const playEditBtn = document.getElementById('btn-play-edit');
  const colonyMoodEl = document.getElementById('colony-mood');
  const fieldNoteEl = document.getElementById('field-note-text');

  function setupDpi() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = E.W * dpr;
    canvas.height = E.H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupDpi();
  window.addEventListener('resize', setupDpi);

  // Compact tool labels + custom hand-drawn SVGs so all 4 tools fit cleanly on 1 horizontal row!
  const TOOL_SHORT = { C: 'Chalk', H: 'Honey', M: 'Mint', T: 'Bridge' };
  const TOOL_SVGS = {
    C: `<svg width="18" height="16" viewBox="0 0 22 18" fill="none"><rect x="2" y="6" width="18" height="6" rx="2" transform="rotate(-14 11 9)" fill="#60a5fa" stroke="#1e3a8a" stroke-width="1.5"/><rect x="7" y="5.3" width="9" height="6" transform="rotate(-14 11 9)" fill="#eff6ff" stroke="#1e3a8a" stroke-width="1.2"/></svg>`,
    H: `<svg width="15" height="16" viewBox="0 0 18 18" fill="none"><path d="M9 2C9 2 3.5 8.2 3.5 11.8C3.5 14.8 6 16.8 9 16.8C12 16.8 14.5 14.8 14.5 11.8C14.5 8.2 9 2 9 2Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.4"/><circle cx="7.2" cy="11.2" r="1.6" fill="#fef9c3"/></svg>`,
    M: `<svg width="17" height="16" viewBox="0 0 20 18" fill="none"><ellipse cx="8" cy="10" rx="6" ry="3.6" transform="rotate(-28 8 10)" fill="#10b981" stroke="#064e3b" stroke-width="1.3"/><ellipse cx="12.5" cy="10.5" rx="5.5" ry="3.2" transform="rotate(24 12.5 10.5)" fill="#059669" stroke="#064e3b" stroke-width="1.3"/></svg>`,
    T: `<svg width="20" height="16" viewBox="0 0 24 18" fill="none"><rect x="1.5" y="6" width="21" height="6" rx="3" transform="rotate(-10 12 9)" fill="#e6b883" stroke="#78350f" stroke-width="1.4"/></svg>`
  };

  let curLevelIdx = 0;
  let curToolCode = 'C';
  let parts = [];
  let mode = 'build'; // 'build' | 'run'
  let idleTick = 0;
  let simState = null;
  let simSpeed = 1;
  let isPaused = false;
  let dragAction = null;
  let previewLine = null;
  let hoverHandle = null;
  let hoverPos = null;
  let dustMotes = [];
  let confetti = [];
  let aiTimer = null;
  let lastEval = null;
  let wonCurrentRun = false;
  let toastTimer = null;
  let allRecords = [];
  let savedStars = {};

  try { savedStars = JSON.parse(localStorage.getItem(LS_STARS) || '{}'); } catch (_) {}
  document.getElementById('gist-url').href = `https://gist.github.com/${GIST_ID}`;

  function curLevel() { return E.LEVELS[curLevelIdx]; }

  function countUsedByType(list) {
    const c = { C: 0, H: 0, M: 0, T: 0 };
    for (const p of list) {
      const k = p.type === 'S' ? 'H' : p.type;
      c[k] = (c[k] || 0) + 1;
    }
    return c;
  }

  function showToast(msg) {
    shiftToast.textContent = msg;
    shiftToast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => shiftToast.classList.remove('show'), 2100);
  }

  function spawnDust(x, y, rgb, count = 5) {
    for (let i = 0; i < count && dustMotes.length < 75; i++) {
      dustMotes.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.4 - Math.random() * 1.1,
        r: 1.5 + Math.random() * 2.4,
        a: 0.85,
        rgb
      });
    }
  }

  function spawnConfetti(lv) {
    const origins = [...lv.nests];
    if (lv.chalkGoal) origins.push(lv.chalkGoal);
    const cols = ['#5b9bd5', '#e57399', '#f59e0b', '#10b981', '#fde047'];
    for (let i = 0; i < 34; i++) {
      const org = origins[i % origins.length];
      const ang = (i / 34) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 3.2;
      confetti.push({
        x: org.x, y: org.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        sz: 3.5 + Math.random() * 3.2,
        color: cols[i % cols.length],
        a: 1
      });
    }
  }

  function buildShareUrl(solOverride) {
    const u = new URL(window.location.href.split('?')[0]);
    u.searchParams.set('level', String(curLevel().num));
    const s = solOverride !== undefined ? solOverride : E.serializeSol(parts);
    if (s) { u.searchParams.set('sol', s); u.searchParams.set('run', '1'); }
    return u.toString();
  }

  function injectLiveProps() {
    if (!simState) return;
    const lv = curLevel();
    const fresh = E.initState(lv, parts);
    simState.chalks = fresh.chalks;
    simState.mints = fresh.mints;
    simState.bridges = fresh.bridges;
    simState.honeys = fresh.honeys.map(nh => {
      const old = simState.honeys.find(oh => Math.hypot(oh.x - nh.x, oh.y - nh.y) < 6);
      return old ? { ...nh, sips: old.sips } : nh;
    });
  }

  // Zero-lag, zero-spoiler URL sync during live human drawing!
  function syncUrlBarOnly() {
    const lv = curLevel();
    parts = E.parseSol(E.serializeSol(parts), lv);
    const sol = E.serializeSol(parts);
    solInput.value = sol;
    const rel = `?level=${lv.num}` + (sol ? `&sol=${sol}` : '');
    try { window.history.replaceState(null, '', rel); } catch (_) {}
    document.title = `L${lv.num}: ${lv.title} — Crumb Trail`;
    renderChrome();
  }

  // Full deterministic Tick-0 evaluation for AI URL agents, initial URL boot & completed runs!
  function computeAiTelemetry(updateTitleTag = false) {
    const lv = curLevel();
    lastEval = E.simulate(curLevelIdx, parts, false);
    const spec = E.getLevelSpec(curLevelIdx);
    const payload = { result: lastEval, spec };
    telemetryScript.textContent = JSON.stringify(payload);
    const specPre = document.getElementById('spec-preview');
    if (specPre) specPre.textContent = JSON.stringify(payload, null, 2);
    if (updateTitleTag) {
      const tag = lastEval.solved
        ? `[SOLVED ${lastEval.ticks}t ${lastEval.partsCount}p ${lastEval.stars}*]`
        : (parts.length ? `[UNSOLVED dist=${lastEval.closestDist}]` : `[READY]`);
      document.title = `${tag} L${lv.num}: ${lv.title} — Crumb Trail`;
    }
    return lastEval;
  }

  function updateModeButtons() {
    if (mode === 'run') {
      playEditBtn.textContent = '■ Edit [Space]';
      playEditBtn.classList.remove('green', 'ready-pulse', 'needs-parts');
      pauseBtn.disabled = false;
      pauseBtn.textContent = isPaused ? 'Resume [P]' : 'Pause [P]';
      pauseBtn.classList.toggle('paused-active', isPaused);
    } else {
      playEditBtn.textContent = '▶ Play [Space]';
      playEditBtn.classList.add('green');
      playEditBtn.classList.toggle('ready-pulse', parts.length > 0);
      playEditBtn.classList.toggle('needs-parts', parts.length === 0);
      pauseBtn.disabled = true;
      pauseBtn.textContent = 'Pause [P]';
      pauseBtn.classList.remove('paused-active');
    }
  }

  function setPaused(val) {
    if (mode !== 'run') return;
    isPaused = Boolean(val);
    updateModeButtons();
  }

  function enterBuildMode(evaluateForAi = false) {
    const lv = curLevel();
    mode = 'build';
    isPaused = false;
    confetti = [];
    simState = E.initState(lv, parts);
    wonCurrentRun = false;
    victoryCard.classList.remove('visible');
    slateHud.style.opacity = '1';
    postBox.classList.remove('visible');
    updateModeButtons();
    syncUrlBarOnly();
    if (evaluateForAi) computeAiTelemetry(true);
  }

  function startRun(instantEnd = false, evaluateForAi = false) {
    const lv = curLevel();
    if (parts.length === 0 && !instantEnd && !evaluateForAi) {
      showToast('Place at least one item on the sidewalk first!');
      return;
    }
    mode = 'run';
    isPaused = false;
    confetti = [];
    simState = E.initState(lv, parts);
    wonCurrentRun = false;
    victoryCard.classList.remove('visible');
    slateHud.style.opacity = '1';
    postBox.classList.remove('visible');
    updateModeButtons();
    syncUrlBarOnly();
    if (evaluateForAi || instantEnd) computeAiTelemetry(true);
    if (instantEnd) {
      while (simState.tick < lv.maxTicks && !simState.solved) {
        E.step(simState, lv);
      }
      if (simState.solved) triggerVictory(simState);
    }
  }

  function triggerVictory(st) {
    if (wonCurrentRun) return;
    wonCurrentRun = true;
    A.playWinFanfare();
    const lv = curLevel();
    spawnConfetti(lv);
    const usedCnt = parts.length;

    // Award stars ONLY when the colony actually completes the objective!
    if ((savedStars[lv.num] || 0) < st.stars) {
      savedStars[lv.num] = st.stars;
      try { localStorage.setItem(LS_STARS, JSON.stringify(savedStars)); } catch (_) {}
    }

    computeAiTelemetry(true);

    document.getElementById('vic-stars').textContent = '★'.repeat(st.stars) + '☆'.repeat(3 - st.stars);
    document.getElementById('vic-head').textContent = `${lv.title} Complete!`;
    document.getElementById('vic-meta').textContent =
      `Cleared in ${st.tick} ticks using ${usedCnt} item${usedCnt === 1 ? '' : 's'}`;

    // Exact 3-Star Par Delta Coaching!
    const coachEl = document.getElementById('vic-coach');
    const retryBtn = document.getElementById('btn-vic-retry');
    if (st.stars >= 3) {
      coachEl.textContent = 'Perfect 3-Star Minimalist & Speed Par!';
      coachEl.style.color = '#15803d';
      retryBtn.style.display = 'none';
    } else {
      const reasons = [];
      if (usedCnt > lv.parParts) reasons.push(`${usedCnt - lv.parParts} item${usedCnt - lv.parParts > 1 ? 's' : ''} over ${lv.parParts}-item 3★ Par`);
      if (st.tick > lv.parTicks) reasons.push(`${st.tick - lv.parTicks}t over ${lv.parTicks}t 3★ Par`);
      coachEl.textContent = `For ★★★: ${reasons.join(' & ')}`;
      coachEl.style.color = '#b45309';
      retryBtn.style.display = 'inline-block';
    }

    document.getElementById('btn-next-lvl').style.display = curLevelIdx < E.LEVELS.length - 1 ? 'inline-block' : 'none';
    victoryCard.classList.add('visible');
    slateHud.style.opacity = '0';
    postBox.classList.add('visible');
    renderChrome();
  }

  function renderChrome() {
    const lv = curLevel();

    const strip = document.getElementById('level-strip');
    strip.innerHTML = '';
    E.LEVELS.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.className = 'lvl-stamp' + (idx === curLevelIdx ? ' active' : '');
      const stCount = savedStars[item.num] || 0;
      const dots = stCount ? '★'.repeat(stCount) : '·';
      btn.innerHTML = `<span>${item.num}</span><span class="st-dots">${dots}</span>`;
      btn.title = `Level ${item.num}: ${item.title}`;
      btn.onclick = () => selectLevel(idx, '');
      strip.appendChild(btn);
    });

    document.getElementById('lvl-heading').textContent = `${lv.num}. ${lv.title}`;
    document.getElementById('lvl-objective').textContent = lv.objective;
    document.getElementById('par-target').textContent =
      `★★★ Par: ≤${lv.parParts} items, ≤${lv.parTicks}t`;
    if (fieldNoteEl) fieldNoteEl.textContent = lv.fieldNote || '';
    updateModeButtons();

    if (!(lv.supply[curToolCode] > 0)) {
      const firstAvail = E.TOOLS.find(t => (lv.supply[t.code] || 0) > 0);
      if (firstAvail) curToolCode = firstAvail.code;
    }

    const used = countUsedByType(parts);
    const slots = document.getElementById('tool-slots');
    slots.innerHTML = '';
    for (const t of E.TOOLS) {
      const maxQ = lv.supply[t.code] || 0;
      if (maxQ <= 0) continue;
      const rem = Math.max(0, maxQ - (used[t.code] || 0));
      const b = document.createElement('button');
      b.className = 'tool-card' + (t.code === curToolCode ? ' active' : '') + (rem === 0 ? ' empty' : '');
      b.innerHTML = `${TOOL_SVGS[t.code]}<span>[${t.key}] ${TOOL_SHORT[t.code]}</span><span class="qty-badge">${rem}/${maxQ}</span>`;
      b.onclick = () => {
        curToolCode = t.code;
        renderChrome();
      };
      slots.appendChild(b);
    }

    const activeTool = E.TOOL_MAP[curToolCode];
    if (activeTool) {
      document.getElementById('active-tool-desc').textContent =
        `${activeTool.name}: ${activeTool.desc}`;
    }

    renderRecordBook();
  }

  function selectLevel(idx, solStr, autoRun = false, fast = false, evaluateForAi = false) {
    stopAiSolver();
    curLevelIdx = Math.max(0, Math.min(E.LEVELS.length - 1, Number(idx) || 0));
    parts = E.parseSol(solStr || '', curLevel());
    if (autoRun && parts.length > 0) startRun(fast, evaluateForAi);
    else enterBuildMode(evaluateForAi);
  }

  // =========================================================================
  // Tactile Sidewalk Pointer Input (Hover Handles, Max-Reach Ring, Fixed m1 Drag)
  // =========================================================================
  function getCoords(ev) {
    const r = canvas.getBoundingClientRect();
    return [
      Math.round(((ev.clientX - r.left) / r.width) * E.W),
      Math.round(((ev.clientY - r.top) / r.height) * E.H)
    ];
  }

  function findHandleAt(x, y) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.x1 !== undefined) {
        if (Math.hypot(p.x1 - x, p.y1 - y) <= 15) return { mode: 'm1', part: p, x: p.x1, y: p.y1, isBridge: p.type === 'T' };
        if (Math.hypot(p.x2 - x, p.y2 - y) <= 15) return { mode: 'm2', part: p, x: p.x2, y: p.y2, isBridge: p.type === 'T' };
      } else if (Math.hypot(p.x - x, p.y - y) <= 16) {
        return { mode: 'pt', part: p, x: p.x, y: p.y, isBridge: false };
      }
    }
    return null;
  }

  function removeNearestPart(x, y) {
    let best = -1, bestD = 28;
    parts.forEach((p, idx) => {
      const d = p.x1 !== undefined
        ? Math.min(Math.hypot(p.x1 - x, p.y1 - y), Math.hypot(p.x2 - x, p.y2 - y), Math.hypot((p.x1 + p.x2) / 2 - x, (p.y1 + p.y2) / 2 - y))
        : Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = idx; }
    });
    if (best >= 0) {
      const removed = parts.splice(best, 1)[0];
      hoverHandle = null;
      spawnDust(x, y, '255,255,255', 6);
      if (removed.type === 'T') A.playWoodClack(); else A.playChalkScritch(2);
      injectLiveProps();
      syncUrlBarOnly();
    }
  }

  canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (mode === 'run') enterBuildMode(false);
    const [x, y] = getCoords(e);
    removeNearestPart(x, y);
  });

  canvas.addEventListener('pointerdown', e => {
    if (e.button === 2) return;
    stopAiSolver();
    if (mode === 'run') enterBuildMode(false);
    const [x, y] = getCoords(e);
    if (e.shiftKey) { removeNearestPart(x, y); return; }

    const h = findHandleAt(x, y);
    if (h) {
      dragAction = { mode: h.mode, part: h.part, lx: x, ly: y };
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    const lv = curLevel();
    const used = countUsedByType(parts);
    const maxQ = lv.supply[curToolCode] || 0;
    if ((used[curToolCode] || 0) >= maxQ) {
      spawnDust(x, y, '225,29,72', 5);
      showToast(`No ${E.TOOL_MAP[curToolCode].name} left in pocket — right-click one to move it!`);
      return;
    }

    const tool = E.TOOL_MAP[curToolCode];
    if (tool.kind === 'point') {
      const p = { type: tool.code, x, y };
      parts.push(p);
      dragAction = { mode: 'pt', part: p, lx: x, ly: y };
      if (tool.code === 'H') { A.playHoneyBloop(); spawnDust(x, y, '251,191,36', 8); }
      else { A.playMintRustle(); spawnDust(x, y, '16,185,129', 8); }
      injectLiveProps();
      renderChrome();
    } else {
      previewLine = { type: tool.code, x1: x, y1: y, x2: x + 20, y2: y };
      dragAction = { mode: 'newLine', tool, lx: x, ly: y };
      if (tool.code === 'T') A.playWoodClack(); else A.playChalkScritch(3);
    }
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointerleave', () => {
    hoverPos = null;
    if (!dragAction) hoverHandle = null;
  });

  canvas.addEventListener('pointermove', e => {
    const [x, y] = getCoords(e);
    hoverPos = [x, y];
    if (!dragAction) {
      hoverHandle = findHandleAt(x, y);
      canvas.style.cursor = hoverHandle ? 'grab' : 'crosshair';
      return;
    }

    canvas.style.cursor = 'grabbing';
    const spd = Math.hypot(x - dragAction.lx, y - dragAction.ly);
    dragAction.lx = x; dragAction.ly = y;

    if (dragAction.mode === 'newLine' && previewLine) {
      let dx = x - previewLine.x1, dy = y - previewLine.y1;
      const len = Math.hypot(dx, dy);
      const maxL = dragAction.tool.maxLen;
      if (len > maxL) { dx = (dx / len) * maxL; dy = (dy / len) * maxL; }
      previewLine.x2 = Math.round(previewLine.x1 + dx);
      previewLine.y2 = Math.round(previewLine.y1 + dy);
      if (previewLine.type === 'C' && spd > 4) {
        spawnDust(previewLine.x2, previewLine.y2, '219,234,254', 2);
        if (Math.random() < 0.45) A.playChalkScritch(spd);
      }
      return;
    }

    const p = dragAction.part;
    if (dragAction.mode === 'pt') {
      p.x = Math.max(24, Math.min(E.W - 24, x));
      p.y = Math.max(44, Math.min(E.H - 44, y));
      hoverHandle = { mode: 'pt', part: p, x: p.x, y: p.y, isBridge: false };
    } else if (dragAction.mode === 'm1') {
      // Clamp Endpoint 1 around FIXED Endpoint 2 so Endpoint 2 never drifts!
      const maxL = E.TOOL_MAP[p.type].maxLen;
      let dx = x - p.x2, dy = y - p.y2;
      const len = Math.hypot(dx, dy);
      if (len > maxL) { dx = (dx / len) * maxL; dy = (dy / len) * maxL; }
      p.x1 = Math.max(24, Math.min(E.W - 24, Math.round(p.x2 + dx)));
      p.y1 = Math.max(44, Math.min(E.H - 44, Math.round(p.y2 + dy)));
      hoverHandle = { mode: 'm1', part: p, x: p.x1, y: p.y1, isBridge: p.type === 'T' };
    } else if (dragAction.mode === 'm2') {
      const maxL = E.TOOL_MAP[p.type].maxLen;
      let dx = x - p.x1, dy = y - p.y1;
      const len = Math.hypot(dx, dy);
      if (len > maxL) { dx = (dx / len) * maxL; dy = (dy / len) * maxL; }
      p.x2 = Math.max(24, Math.min(E.W - 24, Math.round(p.x1 + dx)));
      p.y2 = Math.max(44, Math.min(E.H - 44, Math.round(p.y1 + dy)));
      hoverHandle = { mode: 'm2', part: p, x: p.x2, y: p.y2, isBridge: p.type === 'T' };
    }
    injectLiveProps();
  });

  canvas.addEventListener('pointerup', () => {
    if (!dragAction) return;
    if (dragAction.mode === 'newLine' && previewLine) {
      if (Math.hypot(previewLine.x2 - previewLine.x1, previewLine.y2 - previewLine.y1) < 16) {
        previewLine.x2 = Math.min(E.W - 28, previewLine.x1 + 68);
      }
      parts.push({ ...previewLine });
      if (previewLine.type === 'T') A.playWoodClack();
      spawnDust(previewLine.x2, previewLine.y2, '255,255,255', 6);
      previewLine = null;
    }
    dragAction = null;
    canvas.style.cursor = 'crosshair';
    injectLiveProps();
    syncUrlBarOnly();
  });

  // =========================================================================
  // Controls: Play/Edit (Space), Pause (P), Speed (1x/2x/4x), Restart (R)
  // =========================================================================
  playEditBtn.onclick = () => {
    stopAiSolver();
    if (mode === 'run') enterBuildMode(false);
    else startRun(false, false);
  };

  pauseBtn.onclick = () => setPaused(!isPaused);

  document.querySelectorAll('[data-speed]').forEach(btn => {
    btn.onclick = () => {
      simSpeed = Number(btn.dataset.speed) || 1;
      if (mode === 'run') setPaused(false);
      document.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });

  document.getElementById('btn-sound').onclick = () => {
    const m = A.toggleMute();
    document.getElementById('btn-sound').textContent = m ? 'Sound: Off' : 'Sound: On';
  };

  document.getElementById('btn-undo').onclick = () => {
    stopAiSolver();
    if (mode === 'run') enterBuildMode(false);
    parts.pop();
    injectLiveProps();
    syncUrlBarOnly();
  };
  document.getElementById('btn-clear').onclick = () => {
    stopAiSolver();
    parts = [];
    enterBuildMode(false);
  };
  document.getElementById('btn-restart').onclick = () => {
    stopAiSolver();
    if (parts.length > 0) startRun(false, false);
    else enterBuildMode(false);
  };
  document.getElementById('btn-vic-retry').onclick = () => {
    startRun(false, false);
  };
  document.getElementById('btn-vic-close').onclick = () => {
    victoryCard.classList.remove('visible');
    slateHud.style.opacity = '1';
  };
  document.getElementById('btn-reset-stars').onclick = () => {
    savedStars = {};
    try { localStorage.removeItem(LS_STARS); } catch (_) {}
    renderChrome();
    showToast('Cleared saved star stamps!');
  };
  document.getElementById('btn-next-lvl').onclick = () => {
    if (curLevelIdx < E.LEVELS.length - 1) selectLevel(curLevelIdx + 1, '');
  };

  async function copyShareLink(btnEl, defaultLabel) {
    const url = buildShareUrl();
    try { await navigator.clipboard.writeText(url); } catch (_) {}
    btnEl.textContent = 'Copied!';
    setTimeout(() => { btnEl.textContent = defaultLabel; }, 1400);
  }
  document.getElementById('btn-share').onclick = function () { copyShareLink(this, 'Share Trail'); };
  document.getElementById('btn-vic-share').onclick = function () { copyShareLink(this, 'Copy Link'); };

  document.getElementById('btn-apply-url').onclick = () => {
    stopAiSolver();
    parts = E.parseSol(solInput.value, curLevel());
    startRun(false, true);
  };
  solInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { stopAiSolver(); parts = E.parseSol(solInput.value, curLevel()); startRun(false, true); }
  });

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') {
      e.preventDefault();
      stopAiSolver();
      if (mode === 'run') enterBuildMode(false);
      else startRun(false, false);
    } else if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      setPaused(!isPaused);
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      stopAiSolver();
      if (parts.length > 0) startRun(false, false);
      else enterBuildMode(false);
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      const t = E.TOOLS[Number(e.key) - 1];
      if (t && (curLevel().supply[t.code] || 0) > 0) { curToolCode = t.code; renderChrome(); }
    } else if (e.key.toLowerCase() === 'z') {
      if (mode === 'run') enterBuildMode(false);
      parts.pop(); injectLiveProps(); syncUrlBarOnly();
    } else if (e.key.toLowerCase() === 'c') {
      parts = []; enterBuildMode(false);
    } else if (e.key.toLowerCase() === 'f') {
      if (mode === 'run') setPaused(false);
      simSpeed = simSpeed === 1 ? 2 : (simSpeed === 2 ? 4 : 1);
      document.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === simSpeed));
    }
  });

  // =========================================================================
  // Evolutionary URL Auto-Solver & AI Spec Modal
  // =========================================================================
  function stopAiSolver() {
    if (aiTimer) { clearInterval(aiTimer); aiTimer = null; }
    document.getElementById('btn-ai-solve').textContent = 'AI Finder';
  }

  document.getElementById('btn-ai-solve').onclick = () => {
    if (aiTimer) { stopAiSolver(); return; }
    setPaused(false);
    const btn = document.getElementById('btn-ai-solve');
    btn.textContent = 'Stop';
    const rng = E.makeRng(Date.now() & 0xffffffff);
    let pop = null, gen = 0;
    aiTimer = setInterval(() => {
      gen++;
      pop = E.aiSolveStepGen(curLevelIdx, pop, rng);
      const best = pop[0];
      parts = best.pts.map(p => ({ ...p }));
      injectLiveProps();
      syncUrlBarOnly();
      slateHud.textContent = `AI URL Finder (Gen ${gen}) · dist ${best.res.closestDist}`;
      if (best.res.solved || gen >= 36) {
        stopAiSolver();
        startRun(false, true);
      }
    }, 95);
  };

  const specDlg = document.getElementById('spec-dialog');
  document.getElementById('btn-ai-spec').onclick = () => {
    computeAiTelemetry(false);
    specDlg.showModal();
  };
  document.getElementById('btn-close-spec').onclick = () => specDlg.close();
  document.getElementById('btn-copy-prompt').onclick = async function () {
    const base = window.location.href.split('?')[0];
    const spec = E.getLevelSpec(curLevelIdx);
    const prompt = [
      `Solve Crumb Trail Level ${spec.level} (${spec.title}) purely by constructing a URL!`,
      `Navigate to: ${base}?level=${spec.level}&sol=<YOUR_SOLUTION>&run=1&ai=1`,
      `On load, document.title and #ai-telemetry JSON report solved, ticks, stars, and closestDist.`,
      JSON.stringify(spec, null, 2)
    ].join('\n');
    try { await navigator.clipboard.writeText(prompt); } catch (_) {}
    this.textContent = 'Copied!';
    setTimeout(() => { this.textContent = 'Copy Full AI Prompt'; }, 1400);
  };

  // =========================================================================
  // Record Book (Public Gist + Repo + Google Sheets + LocalStorage)
  // =========================================================================
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function mergeRecords(list) {
    let added = false;
    for (const raw of (list || [])) {
      if (!raw || !raw.sol) continue;
      const lvl = Number(raw.level) || 1;
      if (lvl < 1 || lvl > E.LEVELS.length) continue;
      const key = `${lvl}:${raw.sol}`;
      if (allRecords.some(r => `${r.level}:${r.sol}` === key)) continue;
      const check = E.simulate(lvl, raw.sol, true);
      if (!check.solved) continue;
      allRecords.push({
        level: lvl,
        player: String(raw.player || 'ChalkKid').slice(0, 18),
        stars: check.stars,
        ticks: check.ticks,
        parts: check.partsCount,
        sol: check.sol
      });
      added = true;
    }
    if (added) renderRecordBook();
  }

  function renderRecordBook() {
    const tbody = document.getElementById('lb-tbody');
    const lvl = curLevel().num;
    const rows = allRecords
      .filter(r => r.level === lvl)
      .sort((a, b) => a.ticks - b.ticks || a.parts - b.parts);

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="color:var(--ink-soft);">No trails recorded yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = '';
    rows.slice(0, 8).forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${esc(r.player)} <span style="color:#d97706;">${'★'.repeat(r.stars)}</span></td>
        <td>${r.ticks}t</td>
        <td>${r.parts}</td>
        <td><button class="small-btn watch-btn" style="padding:2px 7px; font-size:0.72rem;">Watch</button></td>
      `;
      tr.querySelector('.watch-btn').onclick = () => {
        stopAiSolver();
        parts = E.parseSol(r.sol, curLevel());
        startRun(false, false);
      };
      tbody.appendChild(tr);
    });
  }

  function fetchAllRecords() {
    try { mergeRecords(JSON.parse(localStorage.getItem(LS_RECORDS) || '[]')); } catch (_) {}
    fetch('./crumb_leaderboard.json').then(r => r.ok ? r.json() : []).then(mergeRecords).catch(() => {});
    fetch(`https://api.github.com/gists/${GIST_ID}`)
      .then(r => r.ok ? r.json() : null)
      .then(g => {
        const f = g && g.files && g.files['crumb_leaderboard.json'];
        if (f && f.content) mergeRecords(JSON.parse(f.content));
      }).catch(() => {});
    fetch(`https://api.github.com/repos/${REPO_SLUG}/issues?labels=verified-record&state=all&per_page=50`)
      .then(r => r.ok ? r.json() : [])
      .then(issues => {
        const out = [];
        for (const iss of issues) {
          const m = (iss.body || '').match(/```json\s*([\s\S]*?)```/);
          if (m) { try { out.push(JSON.parse(m[1])); } catch (_) {} }
        }
        mergeRecords(out);
      }).catch(() => {});
    const sheet = localStorage.getItem(LS_SHEET);
    if (sheet) fetch(sheet).then(r => r.ok ? r.json() : []).then(mergeRecords).catch(() => {});
  }

  document.getElementById('btn-post-score').onclick = function () {
    const check = E.simulate(curLevelIdx, parts, false);
    if (!check.solved) return;
    const player = (document.getElementById('builder-handle').value || 'SidewalkKid').trim().slice(0, 18);
    const entry = { level: curLevel().num, player, stars: check.stars, ticks: check.ticks, parts: check.partsCount, sol: check.sol };
    mergeRecords([entry]);
    try {
      const cur = JSON.parse(localStorage.getItem(LS_RECORDS) || '[]');
      cur.push(entry);
      localStorage.setItem(LS_RECORDS, JSON.stringify(cur));
    } catch (_) {}
    const sheet = localStorage.getItem(LS_SHEET);
    if (sheet) fetch(sheet, { method: 'POST', mode: 'no-cors', body: JSON.stringify(entry) }).catch(() => {});
    this.textContent = 'Signed!';
    setTimeout(() => { this.textContent = 'Sign Record Book'; }, 1500);
  };

  document.getElementById('btn-verify-gh').onclick = () => {
    const check = E.simulate(curLevelIdx, parts, false);
    if (!check.solved) return;
    const player = (document.getElementById('builder-handle').value || 'SidewalkKid').trim().slice(0, 18);
    const payload = { level: curLevel().num, player, stars: check.stars, ticks: check.ticks, parts: check.partsCount, sol: check.sol };
    const title = `[RECORD] Level ${curLevel().num} - ${check.ticks}t ${check.partsCount}p (${check.stars}*) by ${player}`;
    const body = `Playable Replay URL: ${buildShareUrl(check.sol)}\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\``;
    window.open(`https://github.com/${REPO_SLUG}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`, '_blank');
  };

  const sheetsDlg = document.getElementById('sheets-dialog');
  document.getElementById('btn-sheets-modal').onclick = () => {
    document.getElementById('sheet-url').value = localStorage.getItem(LS_SHEET) || '';
    sheetsDlg.showModal();
  };
  document.getElementById('btn-close-sheet').onclick = () => sheetsDlg.close();
  document.getElementById('btn-save-sheet').onclick = () => {
    const v = document.getElementById('sheet-url').value.trim();
    if (v) localStorage.setItem(LS_SHEET, v); else localStorage.removeItem(LS_SHEET);
    sheetsDlg.close();
    fetchAllRecords();
  };

  // =========================================================================
  // 60fps Main Animation & Audio Foley Loop
  // =========================================================================
  function loop() {
    idleTick++;
    const lv = curLevel();
    if (simState && !aiTimer) {
      if (mode === 'run') {
        const steps = (simState.solved || isPaused) ? 0 : simSpeed;
        for (let s = 0; s < steps; s++) {
          if (!simState.solved) {
            E.step(simState, lv);
            for (const ev of simState.events) {
              if (ev === 'crumb') A.playCrumbPluck();
              else if (ev === 'sip' && Math.random() < 0.35) A.playHoneyBloop();
              else if (ev === 'splash' && Math.random() < 0.45) A.playWaterSplash();
            }
            if (simState.solved) {
              triggerVictory(simState);
              break;
            }
          }
        }
        if (isPaused && !simState.solved) {
          slateHud.textContent = `PAUSED · ${simState.statusText} · ${simState.tick}t (3★ ≤${lv.parTicks}t)`;
        } else {
          slateHud.textContent = simState.solved
            ? `${simState.statusText} · Cleared in ${simState.tick}t!`
            : `${simState.statusText} · ${simState.tick}t (3★ ≤${lv.parTicks}t)`;
        }
      } else {
        slateHud.textContent = `BUILD · ${parts.length} placed · Press ▶ Play [Space]`;
      }
    }

    for (let i = dustMotes.length - 1; i >= 0; i--) {
      const m = dustMotes[i];
      m.x += m.vx; m.y += m.vy;
      m.a -= 0.032;
      if (m.a <= 0) dustMotes.splice(i, 1);
    }
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += c.vx; c.y += c.vy;
      c.vy += 0.09;
      c.vx *= 0.985;
      c.rot += c.vrot;
      c.a -= 0.011;
      if (c.a <= 0) confetti.splice(i, 1);
    }

    // Update Live Colony Mood Pill in Field Note Card
    if (colonyMoodEl && simState) {
      let mood = 'Resting in Burrow', cls = 'mood-pill';
      if (mode === 'run') {
        if (simState.solved) { mood = 'Colony Fed!'; cls = 'mood-pill active'; }
        else if (simState.berries.some(b => b.pushers >= 2)) { mood = 'Team Heave!'; cls = 'mood-pill rush'; }
        else if (simState.crumbsDelivered > 0) { mood = 'Scent Highway!'; cls = 'mood-pill active'; }
        else if (simState.ants.some(a => a.rush > 0)) { mood = 'Sugar Rush!'; cls = 'mood-pill rush'; }
        else { mood = 'Scouting Concrete'; }
      }
      colonyMoodEl.textContent = mood;
      colonyMoodEl.className = cls;
    }

    // Build max-reach drag guide circle when drawing or adjusting Chalk / Bridge
    let dragGuide = null;
    if (dragAction) {
      if (dragAction.mode === 'newLine' && previewLine) {
        dragGuide = { cx: previewLine.x1, cy: previewLine.y1, maxLen: dragAction.tool.maxLen };
      } else if (dragAction.mode === 'm1') {
        dragGuide = { cx: dragAction.part.x2, cy: dragAction.part.y2, maxLen: E.TOOL_MAP[dragAction.part.type].maxLen };
      } else if (dragAction.mode === 'm2') {
        dragGuide = { cx: dragAction.part.x1, cy: dragAction.part.y1, maxLen: E.TOOL_MAP[dragAction.part.type].maxLen };
      }
    }

    const usedCounts = countUsedByType(parts);
    const canPlaceCurTool = (usedCounts[curToolCode] || 0) < (lv.supply[curToolCode] || 0);

    R.render(ctx, E.W, E.H, lv, simState, parts, {
      previewLine, dustMotes, hoverHandle, dragGuide, mode, idleTick,
      hoverPos, curToolCode, canPlaceCurTool, confetti
    });
    requestAnimationFrame(loop);
  }

  window.CRUMB_AI = {
    getSpec: () => E.getLevelSpec(curLevelIdx),
    getTelemetry: () => computeAiTelemetry(true),
    trySol: (solStr, fast = true) => {
      parts = E.parseSol(solStr, curLevel());
      startRun(fast, true);
      return lastEval;
    },
    autoSolve: (gens = 30) => {
      const rng = E.makeRng(99);
      let pop = null;
      for (let g = 0; g < gens; g++) pop = E.aiSolveStepGen(curLevelIdx, pop, rng);
      parts = pop[0].pts;
      startRun(true, true);
      return pop[0].res;
    }
  };

  const qs = new URLSearchParams(window.location.search);
  const initLvlIdx = Math.max(1, Number(qs.get('level') || 1)) - 1;
  const initSol = qs.get('sol') || '';
  const isFast = qs.get('fast') === '1';
  const shouldRun = Boolean(initSol) || qs.get('run') === '1' || isFast;
  const isAiUrl = Boolean(initSol) || qs.get('ai') === '1' || isFast;

  fetchAllRecords();
  selectLevel(initLvlIdx, initSol, shouldRun, isFast, isAiUrl);
  requestAnimationFrame(loop);
})();
