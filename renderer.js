// Crumb Trail — Handcrafted "4:00 PM Summer Sidewalk & Chalk" Canvas Renderer (v2 — xQc Polish Pass)
// Organic multi-lobed puddles, fractured fissures, progressive snack bite-marks, pastel chalk box, dappled tree shade & placement guides.
(function (root, factory) {
  root.CrumbRenderer = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let cachedLevelNum = -1;
  let bgCanvas = null;

  const CHALK_PASTELS = ['#4da2f7', '#f06595', '#eab308', '#9775fa'];

  function seeded(seed) {
    let a = (seed >>> 0) || 424242;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function traceJaggedCrackPoly(g, cr, expand, rng) {
    g.beginPath();
    const step = 12;
    // Top edge
    g.moveTo(cr.x - expand, cr.y);
    for (let x = cr.x; x <= cr.x + cr.w; x += step) {
      g.lineTo(x, cr.y - expand * 0.4 + (rng() - 0.5) * 5);
    }
    // Right edge
    for (let y = cr.y; y <= cr.y + cr.h; y += step) {
      const taper = Math.min(1, Math.min(y - 34, (520 - 34) - y) / 28 + 0.45);
      g.lineTo(cr.x + cr.w + expand * taper + (rng() - 0.5) * 9, y);
    }
    // Bottom edge
    for (let x = cr.x + cr.w; x >= cr.x; x -= step) {
      g.lineTo(x, cr.y + cr.h + expand * 0.4 + (rng() - 0.5) * 5);
    }
    // Left edge
    for (let y = cr.y + cr.h; y >= cr.y; y -= step) {
      const taper = Math.min(1, Math.min(y - 34, (520 - 34) - y) / 28 + 0.45);
      g.lineTo(cr.x - expand * taper + (rng() - 0.5) * 9, y);
    }
    g.closePath();
  }

  function bakeBackdrop(W, H, level) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const rng = seeded(8800 + level.num * 73);

    // 1. Warm sunlit concrete base
    const grad = g.createRadialGradient(W * 0.36, H * 0.34, 40, W * 0.5, H * 0.5, W * 0.75);
    grad.addColorStop(0, '#f4ebd9');
    grad.addColorStop(0.65, '#eae0cc');
    grad.addColorStop(1, '#ddd0b8');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // 2. Municipal broom-finish texture lines
    g.strokeStyle = 'rgba(118, 100, 76, 0.045)';
    g.lineWidth = 1;
    for (let y = 38; y < H - 38; y += 3) {
      g.beginPath();
      g.moveTo(0, y + (rng() - 0.5) * 1.2);
      g.lineTo(W, y + (rng() - 0.5) * 1.2);
      g.stroke();
    }

    // 3. Aggregate mineral speckles
    const palette = ['rgba(255,252,245,0.48)', 'rgba(138,121,98,0.22)', 'rgba(92,82,70,0.17)', 'rgba(186,154,114,0.22)'];
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = palette[(rng() * palette.length) | 0];
      const x = rng() * W, y = 36 + rng() * (H - 72);
      const r = 0.6 + rng() * 1.6;
      g.fillRect(x, y, r, r);
    }

    // 4. Faint Kid Background Chalk Margin Doodles (cozy lived-in human touch!)
    g.save();
    g.strokeStyle = 'rgba(245, 158, 11, 0.22)';
    g.lineWidth = 2.2;
    g.beginPath(); g.arc(54, 76, 13, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(54 + Math.cos(a) * 17, 76 + Math.sin(a) * 17);
      g.lineTo(54 + Math.cos(a) * 24, 76 + Math.sin(a) * 24);
      g.stroke();
    }
    // Resting forgotten pink chalk stub near bottom grass curb
    g.translate(182, H - 46);
    g.rotate(0.22);
    g.fillStyle = 'rgba(40,30,20,0.18)';
    g.fillRect(-10, -1, 22, 6);
    g.fillStyle = '#f9a8d4';
    g.fillRect(-11, -3, 21, 5.5);
    g.restore();

    // 5. Recessed sidewalk slab control joints
    for (const jx of [293, 586]) {
      g.strokeStyle = 'rgba(112, 96, 76, 0.28)';
      g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(jx, 36); g.lineTo(jx, H - 36); g.stroke();
      g.strokeStyle = 'rgba(255, 251, 240, 0.55)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(jx + 2, 36); g.lineTo(jx + 2, H - 36); g.stroke();
    }

    // 6. Organic Fractured Sidewalk Fissures (NO electrical-tape straight bars!)
    for (const cr of level.cracks) {
      const cSeed = cr.x * 19 + cr.y * 7;
      // Outer chipped concrete spall shelf
      g.fillStyle = '#c5b59b';
      traceJaggedCrackPoly(g, cr, 7, seeded(cSeed + 1));
      g.fill();
      // Mid rocky ledge
      g.fillStyle = '#5c4938';
      traceJaggedCrackPoly(g, cr, 2, seeded(cSeed + 2));
      g.fill();
      // Deep irregular earthen fissure
      g.fillStyle = '#231a13';
      traceJaggedCrackPoly(g, cr, -4, seeded(cSeed + 3));
      g.fill();

      // Natural uneven clusters of tiny wild crack-weeds (not uniform polka dots!)
      const mrng = seeded(cSeed + 9);
      for (let k = 0; k < 5; k++) {
        if (mrng() < 0.3) continue;
        const onLeft = mrng() < 0.5;
        const mx = onLeft ? cr.x + (mrng() - 0.5) * 5 : cr.x + cr.w + (mrng() - 0.5) * 5;
        const my = cr.y + 20 + mrng() * Math.max(10, cr.h - 40);
        for (let b = 0; b < 3; b++) {
          g.fillStyle = b === 0 ? '#4d7c0f' : '#65a30d';
          g.beginPath();
          g.ellipse(mx + (mrng() - 0.5) * 7, my + (mrng() - 0.5) * 7, 3.5, 2, mrng() * 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // 7. Mossy River Cobble Stones
    for (const stn of level.stones) {
      g.fillStyle = 'rgba(48, 36, 24, 0.24)';
      g.beginPath(); g.roundRect(stn.x + 5, stn.y + 7, stn.w, stn.h, 22); g.fill();
      const sg = g.createLinearGradient(stn.x, stn.y, stn.x + stn.w, stn.y + stn.h);
      sg.addColorStop(0, '#b5afa9');
      sg.addColorStop(0.55, '#78716c');
      sg.addColorStop(1, '#57534e');
      g.fillStyle = sg;
      g.strokeStyle = '#44403c';
      g.lineWidth = 2;
      g.beginPath(); g.roundRect(stn.x, stn.y, stn.w, stn.h, 22); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.24)';
      g.beginPath(); g.roundRect(stn.x + 7, stn.y + 5, stn.w * 0.42, stn.h * 0.22, 10); g.fill();
    }

    // 8. Lush Hand-Painted Lawn Borders Top & Bottom
    for (const isTop of [true, false]) {
      const y0 = isTop ? 0 : H - 36;
      g.fillStyle = 'rgba(52, 74, 34, 0.17)';
      g.fillRect(0, isTop ? 36 : H - 41, W, 5);
      g.fillStyle = '#5da344';
      g.fillRect(0, y0, W, 36);
      g.fillStyle = '#74b857';
      g.fillRect(0, isTop ? 0 : H - 24, W, 24);

      const edgeY = isTop ? 36 : H - 36;
      const dir = isTop ? 1 : -1;
      for (let x = 4; x < W; x += 7) {
        g.fillStyle = rng() < 0.5 ? '#4d8c38' : '#7bc45c';
        const tipX = x + (rng() - 0.5) * 9;
        const tipY = edgeY + dir * (5 + rng() * 9);
        g.beginPath();
        g.moveTo(x - 3, edgeY - dir * 2);
        g.lineTo(tipX, tipY);
        g.lineTo(x + 3, edgeY - dir * 2);
        g.closePath();
        g.fill();

        if (rng() < 0.08) {
          const fy = edgeY - dir * (10 + rng() * 14);
          const yellow = rng() < 0.6;
          g.fillStyle = yellow ? '#facc15' : '#fefce8';
          g.beginPath(); g.arc(x, fy, yellow ? 4.2 : 3.2, 0, Math.PI * 2); g.fill();
        }
      }
    }

    return c;
  }

  // Organic multi-lobed liquid puddle contour around (pd.x, pd.y, pd.w, pd.h) — NO iPhone rectangle!
  function traceOrganicPuddle(ctx, pd, pad = 0) {
    const cx = pd.x + pd.w / 2, cy = pd.y + pd.h / 2;
    const rx = pd.w / 2 + pad, ry = pd.h / 2 + pad;
    const N = 28;
    const pts = [];
    const ph = (pd.x * 0.07 + pd.y * 0.11);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      // Smooth superellipse + organic wavy lobes so liquid fills bounds naturally without boxy corners
      const cs = Math.cos(a), sn = Math.sin(a);
      const sq = 1 / Math.pow(Math.pow(Math.abs(cs), 2.5) + Math.pow(Math.abs(sn), 2.5), 1 / 2.5);
      const lobe = 0.93 + 0.07 * Math.sin(a * 3 + ph) + 0.045 * Math.cos(a * 5 - ph * 1.7);
      pts.push([cx + cs * rx * sq * lobe, cy + sn * ry * sq * lobe]);
    }
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % N];
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
    }
    ctx.closePath();
  }

  function drawPuddle(ctx, pd, tick, ripples, splashes) {
    ctx.save();
    // Wet darkened concrete seepage halo
    ctx.fillStyle = 'rgba(115, 102, 82, 0.24)';
    traceOrganicPuddle(ctx, pd, 8);
    ctx.fill();

    // Organic spilled water body
    const pg = ctx.createLinearGradient(pd.x, pd.y, pd.x + pd.w, pd.y + pd.h);
    pg.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
    pg.addColorStop(0.5, 'rgba(56, 189, 248, 0.65)');
    pg.addColorStop(1, 'rgba(14, 165, 233, 0.74)');
    ctx.fillStyle = pg;
    traceOrganicPuddle(ctx, pd, 0);
    ctx.fill();

    // Clip reflections & ripples inside puddle
    ctx.save();
    traceOrganicPuddle(ctx, pd, -1);
    ctx.clip();

    // Soft reflected summer cloud & overhanging tree leaf reflection
    const drift = Math.sin(tick * 0.025) * 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pd.x + pd.w * 0.36 + drift, pd.y + pd.h * 0.28, pd.w * 0.26, 14, -0.25, 0, Math.PI * 2);
    ctx.ellipse(pd.x + pd.w * 0.55 + drift, pd.y + pd.h * 0.33, pd.w * 0.18, 10, 0.1, 0, Math.PI * 2);
    ctx.fill();

    for (const rp of ripples) {
      ctx.strokeStyle = `rgba(255,255,255,${rp.a})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // Liquid surface tension meniscus highlight rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.8;
    traceOrganicPuddle(ctx, pd, -0.5);
    ctx.stroke();

    // Airborne splash droplets!
    for (const sp of (splashes || [])) {
      ctx.fillStyle = `rgba(186, 230, 253, ${sp.a})`;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawChalkStroke(ctx, x1, y1, x2, y2, strokeIdx = 0, alpha = 1) {
    const color = CHALK_PASTELS[strokeIdx % CHALK_PASTELS.length];
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const rng = seeded(((x1 * 31 + y1 * 17 + x2 * 13 + y2 * 7) | 0) + 999);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 12.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 7.8;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    const steps = Math.min(95, Math.ceil(len / 2.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + dx * t + (rng() - 0.5) * 7.8;
      const py = y1 + dy * t + (rng() - 0.5) * 7.8;
      ctx.fillStyle = i % 3 === 0 ? '#eae0cc' : (i % 2 === 0 ? '#ffffff' : color);
      const sz = 1.2 + rng() * 2.1;
      ctx.fillRect(px, py, sz, sz);
    }
    ctx.restore();
  }

  function drawPopsicleBridge(ctx, br, level, allBridges, brIdx, showPads) {
    const dx = br.x2 - br.x1, dy = br.y2 - br.y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const ang = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(br.x1 + 4, br.y1 + 6);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(30, 22, 14, 0.30)';
    ctx.beginPath(); ctx.roundRect(-11, -11, len + 22, 22, 11); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(br.x1, br.y1);
    ctx.rotate(ang);
    const wg = ctx.createLinearGradient(0, -11, 0, 11);
    wg.addColorStop(0, '#f3cfa4');
    wg.addColorStop(0.5, '#e6b883');
    wg.addColorStop(1, '#c9965d');
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#9a6b37';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-11, -11, len + 22, 22, 11);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(146, 96, 45, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -4); ctx.lineTo(len + 4, -4);
    ctx.moveTo(2, 3); ctx.lineTo(len - 2, 3);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(2, -4); ctx.lineTo(7, 0); ctx.lineTo(2, 4);
    ctx.moveTo(len - 2, -4); ctx.lineTo(len - 7, 0); ctx.lineTo(len - 2, 4);
    ctx.stroke();
    ctx.restore();

    // Valid Dry Boarding Pad (Green) vs Blocked Hazard Tip (Red) indicators!
    const E = window.CrumbEngine;
    if (E && E.isValidBridgeTip) {
      const ok1 = E.isValidBridgeTip(br.x1, br.y1, level, allBridges, brIdx);
      const ok2 = E.isValidBridgeTip(br.x2, br.y2, level, allBridges, brIdx);
      for (const [px, py, ok] of [[br.x1, br.y1, ok1], [br.x2, br.y2, ok2]]) {
        if (!showPads && ok) continue; // always highlight invalid tips in red; show green pads while placing/hovering!
        ctx.save();
        ctx.strokeStyle = ok ? '#16a34a' : '#e11d48';
        ctx.fillStyle = ok ? 'rgba(22, 163, 74, 0.18)' : 'rgba(225, 29, 72, 0.24)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawFoodIllustration(ctx, f, harvestedCount) {
    const quota = Math.max(1, f.quota);
    const eatenFrac = Math.min(0.92, harvestedCount / quota);
    const r = f.r;
    ctx.save();
    ctx.translate(f.x, f.y);

    // Matching shape contact shadow (shrinks naturally as snack gets eaten!)
    const wedgeHalf = Math.PI * (1 - eatenFrac * 0.82);
    ctx.fillStyle = 'rgba(60, 42, 24, 0.22)';
    ctx.beginPath();
    if (f.kind === 'watermelon') {
      ctx.moveTo(3, 5);
      ctx.arc(3, 5, r + 1, 0.2 + eatenFrac * 1.1, Math.PI + 0.4 - eatenFrac * 1.1);
      ctx.closePath();
    } else {
      ctx.moveTo(3, 5);
      ctx.arc(3, 5, r + 1, -wedgeHalf, wedgeHalf);
      ctx.closePath();
    }
    ctx.fill();

    // Scattered loose crumbs around snack base
    const crng = seeded(f.x * 11 + f.y * 7);
    for (let i = 0; i < 7; i++) {
      const a = crng() * Math.PI * 2, d = r + 3 + crng() * 8;
      ctx.fillStyle = i % 2 === 0 ? '#d99b52' : '#fb7185';
      ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2.5, 2.5);
    }

    // Clip snack to remaining crescent wedge with scalloped bite edge so real concrete grain shows through!
    ctx.save();
    if (eatenFrac > 0.04 && f.kind !== 'watermelon') {
      ctx.beginPath();
      const wob1 = Math.sin(harvestedCount * 1.9) * 4;
      const wob2 = Math.cos(harvestedCount * 2.3) * 4;
      ctx.moveTo(-r * 0.25 * (1 - eatenFrac) + wob1, wob2);
      ctx.arc(0, 0, r + 4, -wedgeHalf, wedgeHalf);
      ctx.closePath();
      ctx.clip();
    } else if (eatenFrac > 0.04 && f.kind === 'watermelon') {
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.arc(0, 0, r + 4, 0.2 + eatenFrac * 1.1, Math.PI + 0.4 - eatenFrac * 1.1);
      ctx.closePath();
      ctx.clip();
    }
    if (f.kind === 'donut' || f.kind === 'cupcake' || f.kind === 'tart') {
      ctx.fillStyle = '#d99b52';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f.kind === 'tart' ? '#e11d48' : '#fb7185';
      ctx.beginPath(); ctx.arc(0, -1, r * 0.86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f.kind === 'donut' ? '#eae0cc' : '#fff1f2';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2); ctx.fill();
      const spCols = ['#fef08a', '#38bdf8', '#ffffff', '#4ade80'];
      for (let i = 0; i < 12; i++) {
        const a = i * 2.399;
        const sr = r * (0.46 + (i % 3) * 0.11);
        ctx.save();
        ctx.translate(Math.cos(a) * sr, Math.sin(a) * sr);
        ctx.rotate(a * 1.7);
        ctx.fillStyle = spCols[i % spCols.length];
        ctx.fillRect(-3.5, -1.3, 7, 2.6);
        ctx.restore();
      }
    } else if (f.kind === 'watermelon') {
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.arc(0, 0, r, 0.2, Math.PI + 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0.2, Math.PI + 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0.2, Math.PI + 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1e293b';
      for (const [sx, sy] of [[-10, 8], [0, 13], [11, 7], [-4, 4], [6, 3]]) {
        ctx.beginPath(); ctx.ellipse(sx, sy, 1.8, 3, 0.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (f.kind === 'waffle' || f.kind === 'cookie' || f.kind === 'pretzel') {
      ctx.fillStyle = f.kind === 'pretzel' ? '#9a5822' : '#d9964b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (f.kind === 'waffle') {
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
        ctx.lineWidth = 1.5;
        for (let o = -14; o <= 14; o += 9) {
          ctx.beginPath(); ctx.moveTo(-18, o); ctx.lineTo(18, o); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(o, -18); ctx.lineTo(o, 18); ctx.stroke();
        }
      } else if (f.kind === 'cookie') {
        ctx.fillStyle = '#3b1d0a';
        for (const [cx, cy] of [[-9, -6], [8, -8], [2, 4], [-8, 10], [11, 7]]) {
          ctx.beginPath(); ctx.arc(cx, cy, 3.3, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#ffffff';
        for (const [sx, sy] of [[-10, -5], [7, -9], [0, 8], [10, 4], [-7, 9]]) ctx.fillRect(sx, sy, 3.5, 3.5);
      }
    } else {
      const col = f.kind === 'icecream' ? '#38bdf8' : f.kind === 'lollipop' ? '#c084fc' : '#f43f5e';
      if (f.kind === 'lollipop') {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r + 14, r + 10); ctx.stroke();
      }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 1.35); ctx.stroke();
    }

    ctx.restore();

    // High-contrast progress ring + crisp chalk count badge (`7/12`)!
    const doneRatio = Math.min(1, harvestedCount / quota);
    ctx.strokeStyle = 'rgba(44, 34, 27, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, Math.PI * 2); ctx.stroke();
    if (doneRatio > 0) {
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * doneRatio); ctx.stroke();
    }
    const label = `${Math.min(quota, harvestedCount)}/${quota}`;
    ctx.fillStyle = doneRatio >= 1 ? '#15803d' : 'rgba(44, 34, 27, 0.82)';
    ctx.beginPath(); ctx.roundRect(-19, r + 12, 38, 15, 6); ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '800 10px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, r + 23);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawAnthill(ctx, nest, delivered, totalQuota, pulse = 0) {
    ctx.save();
    ctx.translate(nest.x, nest.y);
    const rng = seeded(nest.x * 13 + nest.y);
    for (let i = 0; i < 36; i++) {
      const a = rng() * Math.PI * 2, d = 18 + rng() * 16;
      ctx.fillStyle = i % 2 ? '#b88b58' : '#9c6f3e';
      ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2.2, 2.2);
    }
    const mg = ctx.createRadialGradient(-4, -5, 3, 0, 0, 23);
    mg.addColorStop(0, '#c89963');
    mg.addColorStop(0.7, '#9a6b3b');
    mg.addColorStop(1, '#6e4720');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(0, 0, 22 + pulse * 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#291709';
    ctx.beginPath(); ctx.arc(0, 1, 8.5, 0, Math.PI * 2); ctx.fill();

    if (totalQuota > 0) {
      const pct = Math.min(1, delivered / totalQuota);
      ctx.strokeStyle = 'rgba(44, 34, 27, 0.30)';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 31 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
      if (pct > 0) {
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, 0, 31 + pulse * 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBerry(ctx, b) {
    // Dusty roll tracks on pavement behind rolling berry!
    if (b.track && b.track.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(92, 68, 48, 0.16)';
      ctx.lineWidth = b.r * 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      b.track.forEach(([tx, ty], idx) => (idx ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty)));
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(40, 28, 18, 0.26)';
    ctx.beginPath(); ctx.arc(4, 6, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(b.angle || 0);

    const cols = {
      blueberry: ['#4f46e5', '#312e81'],
      cherry: ['#ef4444', '#991b1b'],
      grape: ['#9333ea', '#581c87'],
      jellybean: ['#fbbf24', '#b45309']
    }[b.kind] || ['#4f46e5', '#312e81'];

    const bg = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, 3, 0, 0, b.r);
    bg.addColorStop(0, cols[0]);
    bg.addColorStop(1, cols[1]);
    ctx.fillStyle = bg;
    ctx.beginPath();
    if (b.kind === 'jellybean') ctx.ellipse(0, 0, b.r * 1.1, b.r * 0.82, 0, 0, Math.PI * 2);
    else ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    if (b.kind === 'blueberry') {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.lineTo(Math.cos(a + 0.62) * 3.5, Math.sin(a + 0.62) * 3.5);
      }
      ctx.closePath(); ctx.fill();
    } else if (b.kind === 'cherry') {
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(10, -18, 18, -14); ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-b.r * 0.34, -b.r * 0.34, 6, 3.5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Dynamic Swarm Heave Callout ("x6 PUSH!") when ants team-roll the fruit!
    if (b.pushers >= 2 && !b.parked) {
      ctx.save();
      ctx.fillStyle = 'rgba(44, 34, 27, 0.85)';
      ctx.beginPath(); ctx.roundRect(b.x - 24, b.y - b.r - 21, 48, 16, 6); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = '800 10px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`x${b.pushers} PUSH!`, b.x, b.y - b.r - 10);
      ctx.restore();
    }
  }

  function drawBubblegum(ctx, gm, ants) {
    ctx.save();
    // Stretched sticky taffy strands to any ants currently stuck or nearby!
    if (ants) {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.75)';
      ctx.lineWidth = 2.2;
      for (const a of ants) {
        if (a.stuck > 0 && Math.hypot(a.x - gm.x, a.y - gm.y) < gm.r + 16) {
          ctx.beginPath(); ctx.moveTo(gm.x, gm.y); ctx.lineTo(a.x, a.y); ctx.stroke();
        }
      }
    }
    // Asymmetric splattered gooey bubblegum contour with smooth curves
    const N = 16;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rad = gm.r * (0.82 + 0.16 * Math.sin(a * 3 + gm.x) + 0.10 * Math.cos(a * 5 + gm.y));
      pts.push([gm.x + Math.cos(a) * rad, gm.y + Math.sin(a) * rad]);
    }
    ctx.fillStyle = 'rgba(80, 20, 50, 0.20)';
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + 2, py + 4) : ctx.moveTo(px + 2, py + 4)));
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % N];
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
      if (i === 0) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Shoe-sole tread ridges & glossy highlight
    ctx.strokeStyle = 'rgba(157, 23, 77, 0.30)';
    ctx.lineWidth = 1.5;
    for (let o = -8; o <= 8; o += 5) {
      ctx.beginPath(); ctx.moveTo(gm.x - 10, gm.y + o); ctx.lineTo(gm.x + 10, gm.y + o - 3); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath(); ctx.ellipse(gm.x - 7, gm.y - 8, 6, 3, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPillbug(ctx, bug, tick) {
    const ang = Math.atan2(bug.vy || 1, bug.vx || 0);
    ctx.save();
    ctx.translate(bug.x, bug.y);
    ctx.fillStyle = 'rgba(30,22,15,0.24)';
    ctx.beginPath(); ctx.ellipse(3, 5, bug.r * 1.05, bug.r * 0.78, ang, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(ang);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      const wag = Math.sin(tick * 0.35 + i) * 2.5;
      ctx.beginPath();
      ctx.moveTo(i * 4.5, -bug.r * 0.62); ctx.lineTo(i * 4.5 + wag, -bug.r * 0.92);
      ctx.moveTo(i * 4.5, bug.r * 0.62); ctx.lineTo(i * 4.5 - wag, bug.r * 0.92);
      ctx.stroke();
    }

    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, bug.r * 1.04, bug.r * 0.74, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
    ctx.lineWidth = 1.4;
    for (let x = -12; x <= 12; x += 6) {
      ctx.beginPath(); ctx.moveTo(x, -bug.r * 0.64); ctx.quadraticCurveTo(x - 2, 0, x, bug.r * 0.64); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(bug.r * 0.72, -5, 2.2, 0, Math.PI * 2); ctx.arc(bug.r * 0.72, 5, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawArticulatedAnt(ctx, a) {
    const ang = Math.atan2(a.vy, a.vx);
    const elev = a.onBridge >= 0 ? 3.5 : 0;

    ctx.save();
    ctx.fillStyle = 'rgba(45, 32, 18, 0.20)';
    ctx.beginPath();
    ctx.ellipse(a.x + 2.2 + elev, a.y + 3.2 + elev, 6.2, 2.6, ang, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(a.x, a.y);
    ctx.rotate(ang);

    if (a.rush > 0) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-13, -2); ctx.moveTo(-7, 2); ctx.lineTo(-13, 2); ctx.stroke();
    }

    const s1 = Math.sin(a.gait) * 2.4;
    const s2 = -s1;
    ctx.strokeStyle = a.rush > 0 ? '#78350f' : '#29201b';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(2.2, -1); ctx.lineTo(4.2 + s1, -6.2);
    ctx.moveTo(0, -1); ctx.lineTo(0 + s2, -6.6);
    ctx.moveTo(-2.5, -1); ctx.lineTo(-4.8 + s1, -6.0);
    ctx.moveTo(2.2, 1); ctx.lineTo(4.2 + s2, 6.2);
    ctx.moveTo(0, 1); ctx.lineTo(0 + s1, 6.6);
    ctx.moveTo(-2.5, 1); ctx.lineTo(-4.8 + s2, 6.0);
    const antWig = Math.sin(a.gait * 0.7) * 1.3;
    ctx.moveTo(5.5, -1); ctx.lineTo(9.2, -3.6 + antWig);
    ctx.moveTo(5.5, 1); ctx.lineTo(9.2, 3.6 + antWig);
    ctx.stroke();

    ctx.fillStyle = a.rush > 0 ? '#92400e' : (a.carrying >= 0 ? '#5c2410' : '#261e1b');
    ctx.beginPath();
    ctx.ellipse(-4.5, 0, 3.4, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(0.3, 0, 2.2, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(4.4, 0, 2.2, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.beginPath(); ctx.arc(-5, -0.8, 1.0, 0, Math.PI * 2); ctx.fill();

    if (a.carrying >= 0) {
      ctx.fillStyle = a.crumbColor || '#fb7185';
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(7.5, -3.2); ctx.lineTo(10.8, -1.2); ctx.lineTo(9.8, 2.8); ctx.lineTo(6.6, 2.0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    if (a.stuck > 0) {
      ctx.fillStyle = '#e11d48';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('!', a.x - 2, a.y - 9);
    }
  }

  // =========================================================================
  // Master Frame Render
  // =========================================================================
  function render(ctx, W, H, level, st, parts, uiOverlay) {
    if (!bgCanvas || cachedLevelNum !== level.num) {
      bgCanvas = bakeBackdrop(W, H, level);
      cachedLevelNum = level.num;
    }
    ctx.drawImage(bgCanvas, 0, 0);

    const tick = st ? st.tick : 0;
    const previewLine = uiOverlay && uiOverlay.previewLine;
    const dustMotes = uiOverlay && uiOverlay.dustMotes;
    const hoverHandle = uiOverlay && uiOverlay.hoverHandle;
    const dragGuide = uiOverlay && uiOverlay.dragGuide;

    // 1. Organic non-grid Pheromone Footpath Dust (eliminates 10px honeycomb dot grid!)
    if (st) {
      for (let y = 4; y < st.PH - 4; y++) {
        for (let x = 2; x < st.PW - 2; x++) {
          const v = st.foodPhero[y * st.PW + x];
          if (v > 0.6) {
            const jx = ((x * 37 + y * 13) % 7) - 3.5;
            const jy = ((x * 19 + y * 29) % 7) - 3.5;
            ctx.fillStyle = `rgba(217, 119, 6, ${Math.min(0.16, v * 0.013)})`;
            ctx.beginPath(); ctx.arc(x * 10 + 5 + jx, y * 10 + 5 + jy, 9.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }

    // 2. Organic Puddles & Gooey Bubblegum
    for (const pd of level.puddles) drawPuddle(ctx, pd, tick, st ? st.ripples : [], st ? st.splashes : []);
    for (const gm of level.gums) drawBubblegum(ctx, gm, st ? st.ants : null);

    // 3. High-Contrast Chalk Crown Goal Ring (slate under-stroke so it pops cleanly on cream concrete!)
    if (level.chalkGoal) {
      const cg = level.chalkGoal;
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.10)';
      ctx.beginPath(); ctx.arc(cg.x, cg.y, cg.r, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(44, 34, 27, 0.35)';
      ctx.lineWidth = 6.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.arc(cg.x + 1, cg.y + 1.5, cg.r, tick * 0.008, Math.PI * 2 + tick * 0.008); ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cg.x, cg.y, cg.r, tick * 0.008, Math.PI * 2 + tick * 0.008); ctx.stroke();
      ctx.setLineDash([]);

      // High-contrast 5-point golden chalk star
      ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const a2 = a1 + Math.PI / 5;
        const p1x = cg.x + Math.cos(a1) * 21, p1y = cg.y + Math.sin(a1) * 21;
        const p2x = cg.x + Math.cos(a2) * 9.5, p2y = cg.y + Math.sin(a2) * 9.5;
        if (i === 0) ctx.moveTo(p1x, p1y); else ctx.lineTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 4. Pastel Chalk Strokes, Clover Honey Drops & Peppermint Leaves
    const chalkList = st ? st.chalks : parts.filter(p => p.type === 'C');
    chalkList.forEach((c, idx) => drawChalkStroke(ctx, c.x1, c.y1, c.x2, c.y2, idx));

    const honeyList = st ? st.honeys : parts.filter(p => p.type === 'H' || p.type === 'S').map(h => ({ ...h, sips: 38, maxSips: 38 }));
    for (const h of honeyList) {
      const ratio = Math.max(0.15, h.sips / h.maxSips);
      if (h.sips > 0) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
        ctx.beginPath(); ctx.arc(h.x, h.y, 44 * Math.sqrt(ratio), 0, Math.PI * 2); ctx.fill();
      }
      const r = 4.5 + 8.5 * ratio;
      const hg = ctx.createRadialGradient(h.x - 2, h.y - 2, 1, h.x, h.y, r);
      hg.addColorStop(0, '#fef08a');
      hg.addColorStop(0.55, '#f59e0b');
      hg.addColorStop(1, '#b45309');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath(); ctx.arc(h.x - r * 0.3, h.y - r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill();
    }

    const mintList = st ? st.mints : parts.filter(p => p.type === 'M');
    for (const m of mintList) {
      const pulse = 58 + Math.sin(tick * 0.08 + m.x) * 4;
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.34)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(m.x, m.y, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (const rot of [-0.45, 0.55]) {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(rot);
        ctx.fillStyle = rot < 0 ? '#10b981' : '#059669';
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(5, 0, 11, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#a7f3d0';
        ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Anthills & Progressive Bite-Mark Snacks
    const totalFoodQuota = level.foods.reduce((s, f) => s + f.quota, 0);
    for (const n of level.nests) drawAnthill(ctx, n, st ? st.crumbsDelivered : 0, level.multiQuota ? 0 : totalFoodQuota, st ? st.nestPulse : 0);
    level.foods.forEach((f, idx) => drawFoodIllustration(ctx, f, st ? st.foodCounts[idx] : 0));

    // 6. Ground Ants & Pillbugs
    if (st) {
      for (const bug of st.bugs) drawPillbug(ctx, bug, tick);
      for (const a of st.ants) if (a.onBridge < 0) drawArticulatedAnt(ctx, a);
    }

    // 7. Elevated Popsicle Bridges, Bridge Ants & Rolling Berries
    const bridgeList = st ? st.bridges : parts.filter(p => p.type === 'T');
    bridgeList.forEach((br, idx) => drawPopsicleBridge(ctx, br, level, bridgeList, idx, Boolean(hoverHandle && hoverHandle.isBridge)));
    if (st) {
      for (const a of st.ants) if (a.onBridge >= 0) drawArticulatedAnt(ctx, a);
    }

    const berryList = st ? st.berries : level.berries;
    for (const b of berryList) drawBerry(ctx, b);

    // 8. Floating "+1" Crumb Popups!
    if (st && st.popups) {
      for (const p of st.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.a);
        ctx.font = '900 14px Nunito, sans-serif';
        ctx.fillStyle = '#2c221b';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = '#fde047';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }

    // 9. Sunbeam, Sprinkler & Subtle Dappled 4:00 PM Tree-Leaf Canopy Shadows
    if (level.sunbeam && st && st.sunPos) {
      const sp = st.sunPos, r = level.sunbeam.r;
      const sg = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, r + 14);
      sg.addColorStop(0, 'rgba(255, 255, 240, 0.85)');
      sg.addColorStop(0.65, 'rgba(253, 224, 71, 0.44)');
      sg.addColorStop(0.88, 'rgba(249, 115, 22, 0.18)');
      sg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, r + 14, 0, Math.PI * 2); ctx.fill();
    }

    if (level.sprinkler) {
      const spk = level.sprinkler;
      const ph = tick % spk.period;
      const warn = ph >= (spk.period - spk.activeLen - 25);
      ctx.strokeStyle = (st && st.sprinklerOn) ? 'rgba(56, 189, 248, 0.78)' : (warn ? 'rgba(56, 189, 248, 0.44)' : 'rgba(100, 116, 139, 0.28)');
      ctx.lineWidth = (st && st.sprinklerOn) ? 3 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(spk.x, spk.y, spk.r, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      if (st && st.sprinklerOn) {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.26)';
        ctx.beginPath(); ctx.arc(spk.x, spk.y, spk.r, Math.PI, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 18; i++) {
          const a = Math.PI + (i / 17) * Math.PI;
          const dr = ((tick * 7 + i * 23) % spk.r);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(spk.x + Math.cos(a) * dr, spk.y + Math.sin(a) * dr, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(spk.x, spk.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Soft swaying 4pm oak-leaf shade in upper-right corner
    ctx.save();
    const sway = Math.sin(tick * 0.02) * 5;
    ctx.fillStyle = 'rgba(42, 58, 28, 0.065)';
    for (const [lx, ly, rx, ry] of [[W - 55 + sway, 48, 52, 24], [W - 22 - sway, 82, 42, 20], [38 + sway, H - 52, 46, 20]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, -0.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 10. Max-Reach Drag Circle, Active Tool Preview, Hover Grab Handle & Dust Motes
    if (dragGuide) {
      ctx.save();
      ctx.strokeStyle = 'rgba(44, 34, 27, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(dragGuide.cx, dragGuide.cy, dragGuide.maxLen, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (previewLine) {
      if (previewLine.type === 'C') drawChalkStroke(ctx, previewLine.x1, previewLine.y1, previewLine.x2, previewLine.y2, chalkList.length, 0.78);
      else if (previewLine.type === 'T') drawPopsicleBridge(ctx, previewLine, level, bridgeList, -1, true);
    }
    if (hoverHandle) {
      ctx.save();
      ctx.strokeStyle = '#2c221b';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hoverHandle.x, hoverHandle.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (dustMotes && dustMotes.length) {
      for (const m of dustMotes) {
        ctx.fillStyle = `rgba(${m.rgb}, ${m.a})`;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  return { render };
});
