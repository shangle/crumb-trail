// Crumb Trail — Painterly Naturalistic Sidewalk Renderer
// Value-noise weathered concrete, 3D earthen fissures with roots, botanical grass verges,
// powdery tapered chalk, granular stippled anthills, and sleek tripod-gait ants.
(function (root, factory) {
  root.CrumbRenderer = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let cachedLevelNum = -1;
  let bgCanvas = null;

  const CHALK_PASTELS = ['#5b9bd5', '#e57399', '#d9a438', '#8b6fd6'];

  function seeded(seed) {
    let a = (seed >>> 0) || 424242;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(ix, iy, seed) {
    let h = Math.imul(ix * 374761393 + iy * 668265263 + seed, 1274126177);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function valueNoise2D(x, y, scale, seed) {
    const fx = x / scale, fy = y / scale;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
    const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  }

  function drawBranchingCrack(g, x0, y0, ang, len, depth, rng) {
    if (depth > 2 || len < 8) return;
    g.beginPath();
    g.moveTo(x0, y0);
    let cx = x0, cy = y0, curAng = ang;
    const segs = Math.max(3, Math.floor(len / 9));
    for (let i = 0; i < segs; i++) {
      curAng += (rng() - 0.5) * 0.48;
      cx += Math.cos(curAng) * (len / segs);
      cy += Math.sin(curAng) * (len / segs);
      g.lineTo(cx, cy);
      if (depth < 2 && i > 0 && i < segs - 1 && rng() < 0.24) {
        g.stroke();
        drawBranchingCrack(g, cx, cy, curAng + (rng() < 0.5 ? 0.65 : -0.65), len * 0.48, depth + 1, rng);
        g.beginPath();
        g.moveTo(cx, cy);
      }
    }
    g.stroke();
  }

  function traceJaggedCrackPoly(g, cr, expand, rng) {
    g.beginPath();
    const step = 10;
    g.moveTo(cr.x - expand, cr.y - expand * 0.5);
    for (let x = cr.x; x <= cr.x + cr.w; x += step) {
      g.lineTo(x, cr.y - expand * 0.55 + (rng() - 0.5) * 6);
    }
    for (let y = cr.y; y <= cr.y + cr.h; y += step) {
      const taper = Math.min(1, Math.min(y - 34, (520 - 34) - y) / 28 + 0.55);
      g.lineTo(cr.x + cr.w + expand * taper + (rng() - 0.5) * 7, y);
    }
    for (let x = cr.x + cr.w; x >= cr.x; x -= step) {
      g.lineTo(x, cr.y + cr.h + expand * 0.55 + (rng() - 0.5) * 6);
    }
    for (let y = cr.y + cr.h; y >= cr.y; y -= step) {
      const taper = Math.min(1, Math.min(y - 34, (520 - 34) - y) / 28 + 0.55);
      g.lineTo(cr.x - expand * taper + (rng() - 0.5) * 7, y);
    }
    g.closePath();
  }

  function drawCurvedBlade(g, x, y, h, lean, width, col) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - width * 0.5, y);
    g.quadraticCurveTo(x + lean * 0.4, y - h * 0.55, x + lean, y - h);
    g.quadraticCurveTo(x + lean * 0.4 + width * 0.45, y - h * 0.5, x + width * 0.5, y);
    g.closePath();
    g.fill();
  }

  function drawClover(g, x, y, rng) {
    g.save();
    g.translate(x, y);
    const baseA = rng() * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      const a = baseA + (i * Math.PI * 2) / 3;
      g.fillStyle = i === 0 ? '#3f7a2c' : '#53943c';
      g.beginPath();
      g.arc(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 2.7, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawDandelion(g, x, y, rng) {
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(42, 62, 22, 0.35)';
    g.beginPath(); g.arc(1, 1.5, 5.2, 0, Math.PI * 2); g.fill();
    const petals = 10;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + rng() * 0.2;
      g.fillStyle = i % 2 === 0 ? '#facc15' : '#fde047';
      g.beginPath();
      g.ellipse(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 2.8, 1.2, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#ca8a04';
    g.beginPath(); g.arc(0, 0, 1.9, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function bakeBackdrop(W, H, level) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const seed = 8800 + level.num * 73;
    const rng = seeded(seed);

    // 1. Weathered Limestone Concrete Base with Value-Noise Mottling
    g.fillStyle = '#ddd4c2';
    g.fillRect(0, 0, W, H);

    const patch = 8;
    for (let y = 32; y < H - 32; y += patch) {
      for (let x = 0; x < W; x += patch) {
        const n1 = valueNoise2D(x, y, 76, seed);
        const n2 = valueNoise2D(x, y, 26, seed + 51);
        const v = n1 * 0.65 + n2 * 0.35;
        if (v > 0.52) {
          g.fillStyle = `rgba(248, 243, 232, ${(v - 0.52) * 0.42})`;
          g.fillRect(x, y, patch, patch);
        } else {
          g.fillStyle = `rgba(148, 134, 112, ${(0.52 - v) * 0.34})`;
          g.fillRect(x, y, patch, patch);
        }
      }
    }

    // Subtle sunlit warmth toward upper-left
    const warm = g.createRadialGradient(W * 0.32, H * 0.28, 30, W * 0.5, H * 0.5, W * 0.78);
    warm.addColorStop(0, 'rgba(255, 249, 235, 0.24)');
    warm.addColorStop(0.7, 'rgba(255, 245, 224, 0)');
    warm.addColorStop(1, 'rgba(110, 94, 72, 0.14)');
    g.fillStyle = warm;
    g.fillRect(0, 0, W, H);

    // 2. Fine mineral quartz/mica speckles & scattered small 3D pebbles
    const flecks = ['rgba(255,252,244,0.48)', 'rgba(128,112,92,0.28)', 'rgba(84,74,62,0.22)', 'rgba(176,148,114,0.24)'];
    for (let i = 0; i < 3200; i++) {
      g.fillStyle = flecks[(rng() * flecks.length) | 0];
      const x = rng() * W, y = 38 + rng() * (H - 76);
      const r = 0.6 + rng() * 1.5;
      g.fillRect(x, y, r, r);
    }
    for (let i = 0; i < 65; i++) {
      const px = 14 + rng() * (W - 28), py = 44 + rng() * (H - 88);
      const pr = 1.4 + rng() * 2.1;
      g.fillStyle = 'rgba(55, 45, 34, 0.22)';
      g.beginPath(); g.arc(px + 1, py + 1.2, pr, 0, Math.PI * 2); g.fill();
      g.fillStyle = rng() < 0.5 ? '#b8ad99' : '#9c907d';
      g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
    }

    // 3. Recessed Sidewalk Control Joints with Subtle Moss & Chipping
    for (const jx of [293, 586]) {
      g.fillStyle = 'rgba(102, 86, 68, 0.18)';
      g.fillRect(jx - 3, 36, 7, H - 72);
      g.strokeStyle = 'rgba(78, 66, 52, 0.45)';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(jx, 36); g.lineTo(jx, H - 36); g.stroke();
      g.strokeStyle = 'rgba(255, 250, 240, 0.5)';
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(jx + 2, 36); g.lineTo(jx + 2, H - 36); g.stroke();

      // Tiny moss smudges along joint
      for (let k = 0; k < 4; k++) {
        const my = 52 + rng() * (H - 104);
        g.fillStyle = 'rgba(92, 134, 52, 0.28)';
        g.beginPath(); g.ellipse(jx + (rng() - 0.5) * 4, my, 2.5 + rng() * 2, 5 + rng() * 6, 0, 0, Math.PI * 2); g.fill();
      }
    }

    // 4. Organic Branching Hairline Cracks (weathered concrete feel)
    g.strokeStyle = 'rgba(78, 66, 54, 0.26)';
    g.lineWidth = 1.1;
    for (const jx of [293, 586]) {
      for (let k = 0; k < 2; k++) {
        const sy = 70 + rng() * (H - 140);
        drawBranchingCrack(g, jx, sy, (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.9, 32 + rng() * 44, 0, rng);
      }
    }
    for (let k = 0; k < 4; k++) {
      const top = rng() < 0.5;
      drawBranchingCrack(g, 60 + rng() * (W - 120), top ? 40 : H - 40, top ? Math.PI * 0.5 + (rng() - 0.5) * 0.8 : -Math.PI * 0.5 + (rng() - 0.5) * 0.8, 30 + rng() * 40, 0, rng);
    }

    // Faint forgotten pink chalk stub resting near lower curb
    g.save();
    g.translate(182, H - 45);
    g.rotate(0.2);
    g.fillStyle = 'rgba(42,32,22,0.20)';
    g.beginPath(); g.roundRect(-10, -1, 22, 6, 2); g.fill();
    g.fillStyle = '#f3a6c0';
    g.beginPath(); g.roundRect(-11, -3, 21, 5.5, 2); g.fill();
    g.restore();

    // 5. 3D Chiseled Deep Concrete Fissures with Earthen Soil, Roots & Moss (level.cracks)
    for (const cr of level.cracks) {
      const cSeed = cr.x * 19 + cr.y * 7;
      const crng = seeded(cSeed + 5);

      // Highlighted beveled concrete fracture lip + outer hairline cracks
      g.fillStyle = '#eee6d6';
      traceJaggedCrackPoly(g, cr, 9, seeded(cSeed + 1));
      g.fill();
      g.strokeStyle = 'rgba(72, 60, 48, 0.35)';
      g.lineWidth = 1.3;
      for (let k = 0; k < 5; k++) {
        const sx = cr.x + crng() * cr.w, sy = cr.y + crng() * cr.h;
        drawBranchingCrack(g, sx, sy, crng() * Math.PI * 2, 22 + crng() * 24, 1, crng);
      }

      // Shaded vertical broken concrete cliff wall
      g.fillStyle = '#8b8378';
      traceJaggedCrackPoly(g, cr, 4, seeded(cSeed + 2));
      g.fill();
      g.fillStyle = '#575048';
      traceJaggedCrackPoly(g, cr, 0, seeded(cSeed + 3));
      g.fill();

      // Deep dark-brown soil floor inside chasm
      g.save();
      traceJaggedCrackPoly(g, cr, -5, seeded(cSeed + 4));
      g.fillStyle = '#36271c';
      g.fill();
      g.clip();

      // Soil pebble flecks + tiny winding tan tree roots along chasm floor!
      for (let i = 0; i < 120; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(84, 62, 44, 0.55)' : 'rgba(28, 18, 12, 0.55)';
        g.fillRect(cr.x + crng() * cr.w, cr.y + crng() * cr.h, 2 + crng() * 2.5, 2);
      }
      g.strokeStyle = '#8b6343';
      g.lineWidth = 1.6;
      for (let k = 0; k < 6; k++) {
        let rx = cr.x + 6 + crng() * Math.max(8, cr.w - 12);
        let ry = cr.y + 12 + crng() * Math.max(12, cr.h - 24);
        g.beginPath(); g.moveTo(rx, ry);
        for (let s = 0; s < 4; s++) {
          rx += (crng() - 0.5) * 16;
          ry += (crng() - 0.5) * 16;
          g.lineTo(rx, ry);
        }
        g.stroke();
      }
      g.restore();

      // Natural irregular moss & grass tufts tucked along rocky crevice edges
      const mrng = seeded(cSeed + 19);
      for (let k = 0; k < 6; k++) {
        if (mrng() < 0.25) continue;
        const horizontal = cr.w > cr.h;
        const mx = horizontal ? cr.x + 15 + mrng() * (cr.w - 30) : (mrng() < 0.5 ? cr.x + 2 : cr.x + cr.w - 2);
        const my = horizontal ? (mrng() < 0.5 ? cr.y + 2 : cr.y + cr.h - 2) : cr.y + 20 + mrng() * (cr.h - 40);
        for (let b = 0; b < 4; b++) {
          g.fillStyle = b % 2 === 0 ? '#4d7c0f' : '#65a30d';
          g.beginPath();
          g.ellipse(mx + (mrng() - 0.5) * 8, my + (mrng() - 0.5) * 8, 3.2, 1.8, mrng() * 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // 6. Mossy River Cobble Stones
    for (const stn of level.stones) {
      g.fillStyle = 'rgba(42, 32, 22, 0.26)';
      g.beginPath(); g.roundRect(stn.x + 4, stn.y + 6, stn.w, stn.h, 24); g.fill();
      const sg = g.createRadialGradient(stn.x + stn.w * 0.35, stn.y + stn.h * 0.3, 4, stn.x + stn.w * 0.5, stn.y + stn.h * 0.5, Math.max(stn.w, stn.h) * 0.7);
      sg.addColorStop(0, '#c2bcb2');
      sg.addColorStop(0.55, '#8c857b');
      sg.addColorStop(1, '#57524b');
      g.fillStyle = sg;
      g.strokeStyle = '#3f3a34';
      g.lineWidth = 1.6;
      g.beginPath(); g.roundRect(stn.x, stn.y, stn.w, stn.h, 24); g.fill(); g.stroke();
      g.fillStyle = 'rgba(92, 134, 48, 0.48)';
      g.beginPath(); g.ellipse(stn.x + stn.w - 13, stn.y + stn.h - 12, 10, 6, -0.4, 0, Math.PI * 2); g.fill();
    }

    // 7. Botanical Turf Borders Top & Bottom (Exposed Earth Verge, Layered Curved Grass, Clovers & Dandelions)
    for (const isTop of [true, false]) {
      const yBase = isTop ? 0 : H - 34;
      // Soft concrete curb shadow & warm brown exposed soil edge
      g.fillStyle = 'rgba(42, 32, 20, 0.16)';
      g.fillRect(0, isTop ? 36 : H - 41, W, 5);
      g.fillStyle = '#6f553b';
      g.fillRect(0, isTop ? 30 : H - 36, W, 7);

      // Deep shaded meadow base
      g.fillStyle = '#3d6e29';
      g.fillRect(0, yBase, W, 34);
      const gg = g.createLinearGradient(0, isTop ? 0 : H - 34, 0, isTop ? 34 : H);
      gg.addColorStop(isTop ? 0 : 1, '#68ad49');
      gg.addColorStop(isTop ? 1 : 0, '#457b30');
      g.fillStyle = gg;
      g.fillRect(0, yBase, W, 34);

      const edgeY = isTop ? 34 : H - 34;
      const dir = isTop ? 1 : -1;

      // Back dark blades, mid meadow blades, sunlit lime blades overhanging curb
      for (let layer = 0; layer < 3; layer++) {
        const step = layer === 2 ? 7 : 5;
        const col = layer === 0 ? '#366323' : (layer === 1 ? '#53943c' : '#7ac258');
        for (let x = 2; x < W; x += step) {
          const h = (7 + rng() * 10) * (layer === 2 ? 0.9 : 1.05);
          const lean = (rng() - 0.5) * 11;
          const by = edgeY - dir * (layer * 4);
          drawCurvedBlade(g, x, by, -dir * h, lean, 3.2 - layer * 0.4, col);
        }
      }

      // Clovers & multi-petal yellow dandelions nestled in turf
      for (let x = 18; x < W - 18; x += 26) {
        const fy = isTop ? 10 + rng() * 16 : H - 10 - rng() * 16;
        if (rng() < 0.45) drawClover(g, x + (rng() - 0.5) * 12, fy, rng);
        if (rng() < 0.24) drawDandelion(g, x + (rng() - 0.5) * 10, fy, rng);
      }
    }

    return c;
  }

  function traceOrganicPuddle(ctx, pd, pad = 0) {
    const cx = pd.x + pd.w / 2, cy = pd.y + pd.h / 2;
    const rx = pd.w / 2 + pad, ry = pd.h / 2 + pad;
    const N = 28;
    const pts = [];
    const ph = (pd.x * 0.07 + pd.y * 0.11);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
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
    // Damp darkened concrete seepage ring
    ctx.fillStyle = 'rgba(105, 92, 74, 0.25)';
    traceOrganicPuddle(ctx, pd, 7);
    ctx.fill();

    // Translucent natural water reflecting pale sky & underlying concrete grain
    const pg = ctx.createLinearGradient(pd.x, pd.y, pd.x + pd.w, pd.y + pd.h);
    pg.addColorStop(0, 'rgba(147, 209, 238, 0.62)');
    pg.addColorStop(0.5, 'rgba(92, 178, 224, 0.56)');
    pg.addColorStop(1, 'rgba(54, 148, 201, 0.64)');
    ctx.fillStyle = pg;
    traceOrganicPuddle(ctx, pd, 0);
    ctx.fill();

    ctx.save();
    traceOrganicPuddle(ctx, pd, -1);
    ctx.clip();
    const drift = Math.sin(tick * 0.02) * 5;
    ctx.fillStyle = 'rgba(255, 253, 245, 0.30)';
    ctx.beginPath();
    ctx.ellipse(pd.x + pd.w * 0.36 + drift, pd.y + pd.h * 0.28, pd.w * 0.25, 13, -0.25, 0, Math.PI * 2);
    ctx.ellipse(pd.x + pd.w * 0.54 + drift, pd.y + pd.h * 0.34, pd.w * 0.17, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();

    for (const rp of ripples) {
      ctx.strokeStyle = `rgba(255,255,255,${rp.a * 0.85})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 252, 245, 0.58)';
    ctx.lineWidth = 1.4;
    traceOrganicPuddle(ctx, pd, -0.5);
    ctx.stroke();

    for (const sp of (splashes || [])) {
      ctx.fillStyle = `rgba(219, 244, 255, ${sp.a})`;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Powdery, tapered dry-brush sidewalk chalk matching reference aesthetic!
  function drawChalkStroke(ctx, x1, y1, x2, y2, strokeIdx = 0, alpha = 1) {
    const color = CHALK_PASTELS[strokeIdx % CHALK_PASTELS.length];
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const rng = seeded(((x1 * 31 + y1 * 17 + x2 * 13 + y2 * 7) | 0) + 999);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 7.5;
    ctx.globalAlpha = alpha * 0.42;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Soft crumbly pastel core (broken up so concrete shows through!)
    const steps = Math.min(130, Math.ceil(len / 1.9));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const taper = Math.sin(Math.PI * 0.5 * Math.min(1, t * 5)) * Math.sin(Math.PI * 0.5 * Math.min(1, (1 - t) * 5));
      const env = Math.max(0.22, Math.min(1, taper * 1.15));
      const bx = x1 + dx * t, by = y1 + dy * t;
      const puffs = 3;
      for (let p = 0; p < puffs; p++) {
        const off = (rng() - 0.5) * 9.5 * env;
        const px = bx + nx * off + (rng() - 0.5) * 2;
        const py = by + ny * off + (rng() - 0.5) * 2;
        const sz = (1.2 + rng() * 2.4) * env;
        ctx.fillStyle = p === 0 ? color : (rng() < 0.45 ? '#f8fafc' : color);
        ctx.globalAlpha = alpha * (0.45 + rng() * 0.45) * env;
        ctx.beginPath(); ctx.arc(px, py, sz, 0, Math.PI * 2); ctx.fill();
      }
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
    ctx.fillStyle = 'rgba(28, 20, 12, 0.30)';
    ctx.beginPath(); ctx.roundRect(-11, -11, len + 22, 22, 11); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(br.x1, br.y1);
    ctx.rotate(ang);
    const wg = ctx.createLinearGradient(0, -11, 0, 11);
    wg.addColorStop(0, '#ebd0a8');
    wg.addColorStop(0.45, '#ddb582');
    wg.addColorStop(1, '#ba8850');
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#7c5326';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-11, -11, len + 22, 22, 11);
    ctx.fill(); ctx.stroke();

    // Fine natural birch wood grain lines
    ctx.strokeStyle = 'rgba(116, 74, 32, 0.28)';
    ctx.lineWidth = 0.9;
    for (const gy of [-5.5, -1.5, 3, 6.5]) {
      ctx.beginPath();
      ctx.moveTo(-4, gy);
      ctx.bezierCurveTo(len * 0.33, gy + (gy % 2 ? 1.2 : -1.2), len * 0.66, gy - (gy % 2 ? 1 : -1), len + 4, gy);
      ctx.stroke();
    }

    // Subtle recessed plank bevel
    ctx.strokeStyle = 'rgba(255,248,235,0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-3, -8.5); ctx.lineTo(len + 3, -8.5); ctx.stroke();
    ctx.restore();

    const E = window.CrumbEngine;
    if (E && E.isValidBridgeTip) {
      const ok1 = E.isValidBridgeTip(br.x1, br.y1, level, allBridges, brIdx);
      const ok2 = E.isValidBridgeTip(br.x2, br.y2, level, allBridges, brIdx);
      for (const [px, py, ok] of [[br.x1, br.y1, ok1], [br.x2, br.y2, ok2]]) {
        if (!showPads && ok) continue;
        ctx.save();
        ctx.strokeStyle = ok ? '#15803d' : '#be123c';
        ctx.fillStyle = ok ? 'rgba(21, 128, 61, 0.16)' : 'rgba(190, 18, 60, 0.22)';
        ctx.lineWidth = 2;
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

    // Subtle natural concrete ring + quiet progress arc
    const doneRatio = Math.min(1, harvestedCount / quota);
    ctx.strokeStyle = 'rgba(72, 58, 44, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.stroke();
    if (doneRatio > 0) {
      ctx.strokeStyle = '#3f7a2c';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * doneRatio); ctx.stroke();
    }

    // Soft ambient-occlusion shadow matching remaining crescent wedge
    const wedgeHalf = Math.PI * (1 - eatenFrac * 0.82);
    ctx.fillStyle = 'rgba(48, 34, 20, 0.24)';
    ctx.beginPath();
    if (f.kind === 'watermelon') {
      ctx.moveTo(3, 5);
      ctx.arc(3, 5, r + 1.5, 0.2 + eatenFrac * 1.1, Math.PI + 0.4 - eatenFrac * 1.1);
      ctx.closePath();
    } else {
      ctx.moveTo(3, 5);
      ctx.arc(3, 5, r + 1.5, -wedgeHalf, wedgeHalf);
      ctx.closePath();
    }
    ctx.fill();

    // Tiny realistic crumbs scattered beside snack
    const crng = seeded(f.x * 11 + f.y * 7);
    for (let i = 0; i < 6; i++) {
      const a = crng() * Math.PI * 2, d = r + 2 + crng() * 7;
      ctx.fillStyle = i % 2 === 0 ? '#c98d4b' : '#e17a94';
      ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2.2, 2.2);
    }

    // Clip to remaining eaten crescent wedge so real concrete shows through!
    ctx.save();
    if (eatenFrac > 0.04 && f.kind !== 'watermelon') {
      ctx.beginPath();
      const wob1 = Math.sin(harvestedCount * 1.9) * 3.5;
      const wob2 = Math.cos(harvestedCount * 2.3) * 3.5;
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
      // Baked golden crust with subtle shading
      const dg = ctx.createRadialGradient(-6, -7, 4, 0, 0, r);
      dg.addColorStop(0, '#f0ba78');
      dg.addColorStop(0.75, '#d4924c');
      dg.addColorStop(1, '#a86728');
      ctx.fillStyle = dg;
      ctx.strokeStyle = 'rgba(110, 62, 22, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Glossy frosted glaze with subtle drip lobes
      const ig = ctx.createRadialGradient(-5, -6, 3, 0, 0, r * 0.86);
      ig.addColorStop(0, f.kind === 'tart' ? '#fb7185' : '#fda4af');
      ig.addColorStop(0.7, f.kind === 'tart' ? '#e11d48' : '#f47296');
      ig.addColorStop(1, f.kind === 'tart' ? '#9f1239' : '#d64c73');
      ctx.fillStyle = ig;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = r * (0.83 + 0.05 * Math.sin(a * 5 + 0.6));
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();

      // Donut hole or tart cream center
      if (f.kind === 'donut') {
        ctx.fillStyle = '#a86728';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dcd2bf';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#fff5f7';
        ctx.beginPath(); ctx.arc(0, -1, r * 0.26, 0, Math.PI * 2); ctx.fill();
      }

      // Specular glaze highlight crescent
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, -2.5, -1.5); ctx.stroke();

      // Delicate sprinkles
      const spCols = ['#fde047', '#7dd3fc', '#ffffff', '#86efac'];
      for (let i = 0; i < 13; i++) {
        const a = i * 2.399;
        const sr = r * (0.45 + (i % 3) * 0.11);
        ctx.save();
        ctx.translate(Math.cos(a) * sr, Math.sin(a) * sr);
        ctx.rotate(a * 1.7);
        ctx.fillStyle = spCols[i % spCols.length];
        ctx.fillRect(-3.2, -1.1, 6.4, 2.2);
        ctx.restore();
      }
    } else if (f.kind === 'watermelon') {
      ctx.fillStyle = '#166534';
      ctx.beginPath(); ctx.arc(0, 0, r, 0.2, Math.PI + 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0.2, Math.PI + 0.4); ctx.closePath(); ctx.fill();
      const wg = ctx.createRadialGradient(0, 6, 2, 0, 8, r * 0.8);
      wg.addColorStop(0, '#f87171');
      wg.addColorStop(1, '#dc2626');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0.2, Math.PI + 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#29201b';
      for (const [sx, sy] of [[-10, 8], [0, 13], [11, 7], [-4, 4], [6, 3]]) {
        ctx.beginPath(); ctx.ellipse(sx, sy, 1.6, 2.8, 0.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (f.kind === 'waffle' || f.kind === 'cookie' || f.kind === 'pretzel') {
      const bg = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
      bg.addColorStop(0, f.kind === 'pretzel' ? '#c27a38' : '#ebb673');
      bg.addColorStop(1, f.kind === 'pretzel' ? '#854616' : '#b87632');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#6b3e14';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (f.kind === 'waffle') {
        ctx.strokeStyle = 'rgba(110, 56, 16, 0.42)';
        ctx.lineWidth = 1.5;
        for (let o = -14; o <= 14; o += 9) {
          ctx.beginPath(); ctx.moveTo(-18, o); ctx.lineTo(18, o); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(o, -18); ctx.lineTo(o, 18); ctx.stroke();
        }
      } else if (f.kind === 'cookie') {
        ctx.fillStyle = '#3b1d0a';
        for (const [cx, cy] of [[-9, -6], [8, -8], [2, 4], [-8, 10], [11, 7]]) {
          ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#f8fafc';
        for (const [sx, sy] of [[-10, -5], [7, -9], [0, 8], [10, 4], [-7, 9]]) ctx.fillRect(sx, sy, 3.2, 3.2);
      }
    } else {
      const col = f.kind === 'icecream' ? '#60a5fa' : f.kind === 'lollipop' ? '#a855f7' : '#e11d48';
      if (f.kind === 'lollipop') {
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r + 14, r + 10); ctx.stroke();
      }
      const sg = ctx.createRadialGradient(-6, -6, 3, 0, 0, r);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.22, col);
      sg.addColorStop(1, '#1e293b');
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.58)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 1.35); ctx.stroke();
    }
    ctx.restore();

    // Clean warm-charcoal quota badge (`0/10`)
    const label = `${Math.min(quota, harvestedCount)}/${quota}`;
    ctx.fillStyle = doneRatio >= 1 ? '#2f6e27' : 'rgba(40, 31, 24, 0.86)';
    ctx.beginPath(); ctx.roundRect(-19, r + 12, 38, 15, 6); ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '800 10px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, r + 23);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // Naturalistic stippled volcano-crater anthill seamlessly blending into concrete!
  function drawAnthill(ctx, nest, delivered, totalQuota, pulse = 0) {
    ctx.save();
    ctx.translate(nest.x, nest.y);

    // Wide organic stippled sand apron dissolving into sidewalk concrete
    const rng = seeded(nest.x * 13 + nest.y);
    for (let i = 0; i < 240; i++) {
      const a = rng() * Math.PI * 2;
      const d = 14 + Math.pow(rng(), 0.72) * 32;
      const fade = 1 - (d - 14) / 34;
      ctx.fillStyle = i % 3 === 0 ? `rgba(148,108,68,${0.55 * fade})` : (i % 2 ? `rgba(196,158,112,${0.65 * fade})` : `rgba(112,78,44,${0.5 * fade})`);
      const sz = 1.1 + rng() * 1.8;
      ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, sz, sz);
    }

    // Soft shaded granular dirt cone
    const r = 24 + pulse * 2;
    const mg = ctx.createRadialGradient(-4, -5, 4, 0, 0, r + 4);
    mg.addColorStop(0, 'rgba(205, 166, 118, 0.92)');
    mg.addColorStop(0.55, 'rgba(164, 121, 74, 0.85)');
    mg.addColorStop(0.85, 'rgba(130, 92, 54, 0.45)');
    mg.addColorStop(1, 'rgba(130, 92, 54, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();

    // Concave shadowed crater rim + deep burrow hole
    const cg = ctx.createRadialGradient(2, 3, 2, 0, 0, 14);
    cg.addColorStop(0, '#1e1208');
    cg.addColorStop(0.55, '#3b2412');
    cg.addColorStop(1, 'rgba(132, 96, 58, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#1c1007';
    ctx.beginPath(); ctx.ellipse(0, 1, 8.2, 7.2, 0.2, 0, Math.PI * 2); ctx.fill();

    // Tiny rim pebbles
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2, d = 14 + rng() * 14;
      ctx.fillStyle = '#8b7e6d';
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.5 + rng() * 1.2, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle earthy progress arc only once crumbs start arriving
    if (totalQuota > 0 && delivered > 0) {
      const pct = Math.min(1, delivered / totalQuota);
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 32 + pulse * 2.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
    }
    ctx.restore();
  }

  // Painterly dimensional fruit / citrus / berry / jellybean
  function drawBerry(ctx, b) {
    if (b.track && b.track.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(92, 68, 48, 0.14)';
      ctx.lineWidth = b.r * 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      b.track.forEach(([tx, ty], idx) => (idx ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty)));
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(38, 26, 16, 0.28)';
    ctx.beginPath(); ctx.ellipse(4, 6, b.r * 0.98, b.r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(b.angle || 0);

    const cols = {
      blueberry: ['#6366f1', '#3730a3', '#1e1b4b'],
      cherry: ['#f87171', '#dc2626', '#7f1d1d'],
      grape: ['#a855f7', '#7e22ce', '#4c1d95'],
      jellybean: ['#fbbf24', '#ea580c', '#9a3412']
    }[b.kind] || ['#6366f1', '#3730a3', '#1e1b4b'];

    const bg = ctx.createRadialGradient(-b.r * 0.34, -b.r * 0.34, 2, 0, 0, b.r);
    bg.addColorStop(0, cols[0]);
    bg.addColorStop(0.65, cols[1]);
    bg.addColorStop(1, cols[2]);
    ctx.fillStyle = bg;
    ctx.beginPath();
    if (b.kind === 'jellybean') ctx.ellipse(0, 0, b.r * 1.06, b.r * 0.88, 0, 0, Math.PI * 2);
    else ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    // Fine natural skin dimples on jellybean/citrus or calyx crown on blueberry
    if (b.kind === 'blueberry') {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5);
        ctx.lineTo(Math.cos(a + 0.62) * 3.2, Math.sin(a + 0.62) * 3.2);
      }
      ctx.closePath(); ctx.fill();
    } else if (b.kind === 'cherry') {
      ctx.strokeStyle = '#166534'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(9, -16, 16, -12); ctx.stroke();
    } else if (b.kind === 'jellybean') {
      ctx.fillStyle = 'rgba(124, 45, 18, 0.22)';
      for (const [dx, dy] of [[-7, 4], [5, 7], [-4, -8], [8, -3]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 1.3, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath(); ctx.ellipse(-b.r * 0.34, -b.r * 0.34, 5.5, 3.2, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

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

  // Dimensional translucent-rimmed chewed pink bubblegum!
  function drawBubblegum(ctx, gm, ants) {
    ctx.save();
    if (ants) {
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.68)';
      ctx.lineWidth = 2;
      for (const a of ants) {
        if (a.stuck > 0 && Math.hypot(a.x - gm.x, a.y - gm.y) < gm.r + 16) {
          ctx.beginPath(); ctx.moveTo(gm.x, gm.y); ctx.lineTo(a.x, a.y); ctx.stroke();
        }
      }
    }

    const N = 22;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rad = gm.r * (0.82 + 0.16 * Math.sin(a * 3 + gm.x * 0.1) + 0.10 * Math.cos(a * 5 + gm.y * 0.1));
      pts.push([gm.x + Math.cos(a) * rad, gm.y + Math.sin(a) * rad]);
    }

    const tracePts = (ox, oy) => {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % N];
        const mx = (p0[0] + p1[0]) / 2 + ox, my = (p0[1] + p1[1]) / 2 + oy;
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.quadraticCurveTo(p0[0] + ox, p0[1] + oy, mx, my);
      }
      ctx.closePath();
    };

    ctx.fillStyle = 'rgba(65, 22, 42, 0.22)';
    tracePts(2.5, 4);
    ctx.fill();

    const gg = ctx.createRadialGradient(gm.x - 6, gm.y - 7, 3, gm.x, gm.y, gm.r * 1.05);
    gg.addColorStop(0, '#fbcfe8');
    gg.addColorStop(0.55, '#f472b6');
    gg.addColorStop(1, '#be185d');
    ctx.fillStyle = gg;
    ctx.strokeStyle = 'rgba(157, 23, 77, 0.55)';
    ctx.lineWidth = 1.2;
    tracePts(0, 0);
    ctx.fill(); ctx.stroke();

    // Soft organic internal chewed folds & glossy highlight
    ctx.strokeStyle = 'rgba(190, 24, 93, 0.24)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gm.x - 9, gm.y - 2);
    ctx.quadraticCurveTo(gm.x - 2, gm.y + 6, gm.x + 10, gm.y + 1);
    ctx.moveTo(gm.x - 6, gm.y + 9);
    ctx.quadraticCurveTo(gm.x + 2, gm.y + 12, gm.x + 8, gm.y + 7);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath(); ctx.ellipse(gm.x - 8, gm.y - 9, 6.5, 3.2, -0.45, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Detailed metallic slate-blue segmented Armadillidium pillbug!
  function drawPillbug(ctx, bug, tick) {
    const ang = Math.atan2(bug.vy || 1, bug.vx || 0);
    ctx.save();
    ctx.translate(bug.x, bug.y);
    ctx.fillStyle = 'rgba(28, 20, 12, 0.26)';
    ctx.beginPath(); ctx.ellipse(3, 5, bug.r * 1.05, bug.r * 0.78, ang, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(ang);

    // Delicate 7-pair curved pillbug legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) {
      const wag = Math.sin(tick * 0.35 + i) * 2.2;
      ctx.beginPath();
      ctx.moveTo(i * 4.4, -bug.r * 0.58); ctx.quadraticCurveTo(i * 4.4 + wag * 0.5, -bug.r * 0.85, i * 4.4 + wag, -bug.r * 0.96);
      ctx.moveTo(i * 4.4, bug.r * 0.58); ctx.quadraticCurveTo(i * 4.4 - wag * 0.5, bug.r * 0.85, i * 4.4 - wag, bug.r * 0.96);
      ctx.stroke();
    }

    // Rounded metallic gradient shell
    const pg = ctx.createRadialGradient(0, -4, 2, 0, 0, bug.r * 1.05);
    pg.addColorStop(0, '#94a3b8');
    pg.addColorStop(0.45, '#475569');
    pg.addColorStop(1, '#1e293b');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, bug.r * 1.04, bug.r * 0.74, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Overlapping armored tergite plates
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.lineWidth = 1.3;
    for (let x = -13; x <= 11; x += 5.5) {
      ctx.beginPath();
      ctx.moveTo(x, -bug.r * 0.62);
      ctx.quadraticCurveTo(x - 3, 0, x, bug.r * 0.62);
      ctx.stroke();
    }

    // Tiny elbowed feelers
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bug.r * 0.85, -3); ctx.lineTo(bug.r * 1.25, -6);
    ctx.moveTo(bug.r * 0.85, 3); ctx.lineTo(bug.r * 1.25, 6);
    ctx.stroke();
    ctx.restore();
  }

  // Sleek naturalistic 6-legged ant using smoothed heading!
  function drawArticulatedAnt(ctx, a) {
    const ang = a.heading !== undefined ? a.heading : Math.atan2(a.vy, a.vx);
    const elev = a.onBridge >= 0 ? 3.5 : 0;

    ctx.save();
    ctx.fillStyle = 'rgba(38, 26, 16, 0.22)';
    ctx.beginPath();
    ctx.ellipse(a.x + 2.2 + elev, a.y + 3.2 + elev, 6.2, 2.5, ang, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(a.x, a.y);
    ctx.rotate(ang);
    const bob = Math.sin(a.gait * 2) * 0.42;
    ctx.translate(0, bob);

    if (a.rush > 0) {
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-12, -2); ctx.moveTo(-7, 2); ctx.lineTo(-12, 2); ctx.stroke();
    }

    const s1 = Math.sin(a.gait) * 2.3;
    const s2 = -s1;
    ctx.strokeStyle = a.rush > 0 ? '#5c280c' : '#231914';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(2.0, -0.8); ctx.lineTo(3.5 + s1 * 0.6, -3.5); ctx.lineTo(4.6 + s1, -6.2);
    ctx.moveTo(0, -0.8); ctx.lineTo(s2 * 0.5, -3.8); ctx.lineTo(s2, -6.5);
    ctx.moveTo(-2.2, -0.8); ctx.lineTo(-3.6 + s1 * 0.6, -3.4); ctx.lineTo(-5.0 + s1, -5.9);

    ctx.moveTo(2.0, 0.8); ctx.lineTo(3.5 + s2 * 0.6, 3.5); ctx.lineTo(4.6 + s2, 6.2);
    ctx.moveTo(0, 0.8); ctx.lineTo(s1 * 0.5, 3.8); ctx.lineTo(s1, 6.5);
    ctx.moveTo(-2.2, 0.8); ctx.lineTo(-3.6 + s2 * 0.6, 3.4); ctx.lineTo(-5.0 + s2, 5.9);

    const antWig = Math.sin(a.gait * 0.65) * 1.1;
    ctx.moveTo(5.6, -1); ctx.lineTo(7.5, -2.5); ctx.lineTo(9.4, -3.6 + antWig);
    ctx.moveTo(5.6, 1); ctx.lineTo(7.5, 2.5); ctx.lineTo(9.4, 3.6 + antWig);
    ctx.stroke();

    // Sleek 3-part anatomy: Gaster, Chestnut Thorax, Head
    ctx.fillStyle = a.rush > 0 ? '#6b2c0d' : '#261a14';
    ctx.beginPath(); ctx.ellipse(-4.5, 0, 3.3, 2.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = a.rush > 0 ? '#853b14' : '#3d281d';
    ctx.beginPath(); ctx.ellipse(0.3, 0, 2.1, 1.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#211610';
    ctx.beginPath(); ctx.ellipse(4.4, 0, 2.1, 1.75, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(255,245,230,0.28)';
    ctx.beginPath(); ctx.arc(-5, -0.7, 0.9, 0, Math.PI * 2); ctx.fill();

    if (a.carrying >= 0) {
      ctx.fillStyle = a.crumbColor || '#fb7185';
      ctx.strokeStyle = 'rgba(40, 26, 16, 0.45)';
      ctx.lineWidth = 0.7;
      const cwob = Math.sin(a.gait * 1.4) * 0.5;
      ctx.beginPath();
      ctx.moveTo(7.2, -2.9 + cwob); ctx.lineTo(10.5, -1.0 + cwob); ctx.lineTo(9.5, 2.6 + cwob); ctx.lineTo(6.5, 1.8 + cwob);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    if (a.stuck > 0) {
      ctx.fillStyle = '#be123c';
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

    const idleTick = (uiOverlay && uiOverlay.idleTick) || 0;
    const tick = st && st.tick > 0 ? st.tick : idleTick;
    const mode = (uiOverlay && uiOverlay.mode) || 'run';
    const previewLine = uiOverlay && uiOverlay.previewLine;
    const dustMotes = uiOverlay && uiOverlay.dustMotes;
    const hoverHandle = uiOverlay && uiOverlay.hoverHandle;
    const dragGuide = uiOverlay && uiOverlay.dragGuide;
    const hoverPos = uiOverlay && uiOverlay.hoverPos;
    const curToolCode = uiOverlay && uiOverlay.curToolCode;
    const canPlaceCurTool = Boolean(uiOverlay && uiOverlay.canPlaceCurTool);
    const confetti = uiOverlay && uiOverlay.confetti;

    // 1. Subtle warm food-pheromone scent wash on concrete
    if (st && mode === 'run') {
      for (let y = 4; y < st.PH - 4; y++) {
        for (let x = 2; x < st.PW - 2; x++) {
          const v = st.foodPhero[y * st.PW + x];
          if (v > 0.6) {
            const jx = ((x * 37 + y * 13) % 7) - 3.5;
            const jy = ((x * 19 + y * 29) % 7) - 3.5;
            ctx.fillStyle = `rgba(180, 96, 24, ${Math.min(0.13, v * 0.011)})`;
            ctx.beginPath(); ctx.arc(x * 10 + 5 + jx, y * 10 + 5 + jy, 9.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }

    // 2. Organic Puddles & Dimensional Bubblegum
    for (const pd of level.puddles) drawPuddle(ctx, pd, tick, st ? st.ripples : [], st ? st.splashes : []);
    for (const gm of level.gums) drawBubblegum(ctx, gm, mode === 'run' && st ? st.ants : null);

    // 3. Chalk Crown Goal Ring (warm sand fill + crisp white chalk dash)
    if (level.chalkGoal) {
      const cg = level.chalkGoal;
      ctx.save();
      ctx.fillStyle = 'rgba(232, 208, 164, 0.45)';
      ctx.beginPath(); ctx.arc(cg.x, cg.y, cg.r, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(48, 36, 26, 0.25)';
      ctx.lineWidth = 6;
      ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.arc(cg.x + 1, cg.y + 1.5, cg.r, tick * 0.004, Math.PI * 2 + tick * 0.004); ctx.stroke();

      ctx.strokeStyle = '#fbf8f1';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cg.x, cg.y, cg.r, tick * 0.004, Math.PI * 2 + tick * 0.004); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 4. Powdery Pastel Chalk, Clover Honey Drops & Peppermint Leaves
    const chalkList = st ? st.chalks : parts.filter(p => p.type === 'C');
    chalkList.forEach((c, idx) => drawChalkStroke(ctx, c.x1, c.y1, c.x2, c.y2, idx));

    const honeyList = st ? st.honeys : parts.filter(p => p.type === 'H' || p.type === 'S').map(h => ({ ...h, sips: 38, maxSips: 38 }));
    for (const h of honeyList) {
      const ratio = Math.max(0.15, h.sips / h.maxSips);
      if (h.sips > 0) {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.13)';
        ctx.beginPath(); ctx.arc(h.x, h.y, 42 * Math.sqrt(ratio), 0, Math.PI * 2); ctx.fill();
      }
      const r = 4.5 + 8.5 * ratio;
      const hg = ctx.createRadialGradient(h.x - 2, h.y - 2, 1, h.x, h.y, r);
      hg.addColorStop(0, '#fef08a');
      hg.addColorStop(0.55, '#f59e0b');
      hg.addColorStop(1, '#92400e');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(h.x - r * 0.3, h.y - r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill();
    }

    const mintList = st ? st.mints : parts.filter(p => p.type === 'M');
    for (const m of mintList) {
      const pulse = 58 + Math.sin(tick * 0.06 + m.x) * 3;
      ctx.strokeStyle = 'rgba(55, 78, 64, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(m.x, m.y, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (const rot of [-0.45, 0.55]) {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(rot);
        ctx.fillStyle = rot < 0 ? '#10b981' : '#059669';
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(5, 0, 11, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#a7f3d0';
        ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Anthills & Painterly Snacks
    const totalFoodQuota = level.foods.reduce((s, f) => s + f.quota, 0);
    for (const n of level.nests) drawAnthill(ctx, n, st ? st.crumbsDelivered : 0, level.multiQuota ? 0 : totalFoodQuota, st ? st.nestPulse : 0);
    level.foods.forEach((f, idx) => drawFoodIllustration(ctx, f, st ? st.foodCounts[idx] : 0));

    // 6. Ground Ants, Antennation Sparkles & Pillbugs (or Idle Scout Ants around Anthills in Build Mode!)
    if (mode === 'run' && st) {
      for (const bug of st.bugs) drawPillbug(ctx, bug, tick);
      for (const a of st.ants) if (a.onBridge < 0) drawArticulatedAnt(ctx, a);

      // Antennation (*tap* recruitment sparkle when returning carrier passes outbound nestmate!)
      ctx.save();
      let taps = 0;
      for (let i = 0; i < st.ants.length && taps < 5; i += 2) {
        const a = st.ants[i];
        if (a.carrying < 0) continue;
        for (let j = 1; j < st.ants.length; j += 3) {
          const b = st.ants[j];
          if (b.carrying >= 0) continue;
          if (Math.hypot(a.x - b.x, a.y - b.y) < 15) {
            const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
            const sg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 6.5);
            sg.addColorStop(0, 'rgba(255, 251, 224, 0.92)');
            sg.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(mx, my, 6.5, 0, Math.PI * 2); ctx.fill();
            taps++;
            break;
          }
        }
      }
      ctx.restore();
    } else {
      for (const bug of level.bugs) drawPillbug(ctx, bug, tick);
      for (const n of level.nests) {
        for (let k = 0; k < 4; k++) {
          const baseA = k * 1.57 + Math.sin(idleTick * 0.03 + k * 2) * 0.35;
          const rad = 16 + (k % 2) * 5;
          drawArticulatedAnt(ctx, {
            x: n.x + Math.cos(baseA) * rad,
            y: n.y + Math.sin(baseA) * rad,
            vx: Math.cos(baseA + 0.5),
            vy: Math.sin(baseA + 0.5),
            heading: baseA + 0.5,
            gait: idleTick * 0.14 + k * 1.7,
            onBridge: -1, carrying: -1, rush: 0, stuck: 0
          });
        }
      }
    }

    // 7. Elevated Popsicle Bridges, Bridge Ants & Rolling Berries
    const bridgeList = st ? st.bridges : parts.filter(p => p.type === 'T');
    bridgeList.forEach((br, idx) => drawPopsicleBridge(ctx, br, level, bridgeList, idx, Boolean(hoverHandle && hoverHandle.isBridge)));
    if (mode === 'run' && st) {
      for (const a of st.ants) if (a.onBridge >= 0) drawArticulatedAnt(ctx, a);
    }

    const berryList = st ? st.berries : level.berries;
    for (const b of berryList) drawBerry(ctx, b);

    // 8. Floating "+1" Crumb Popups
    if (mode === 'run' && st && st.popups) {
      for (const p of st.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.a);
        ctx.font = '900 13px Nunito, sans-serif';
        ctx.fillStyle = '#2c221b';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = '#fde047';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }

    // 9. Sunbeam, Sprinkler & Soft 4:00 PM Oak-Leaf Shade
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
      ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(spk.x, spk.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.save();
    const sway = Math.sin(tick * 0.018) * 4;
    ctx.fillStyle = 'rgba(42, 58, 28, 0.055)';
    for (const [lx, ly, rx, ry] of [[W - 55 + sway, 48, 52, 24], [W - 22 - sway, 82, 42, 20], [38 + sway, H - 52, 46, 20]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, -0.35, 0, Math.PI * 2); ctx.fill();
    }
    // 14 lazy sunlit afternoon pollen motes drifting over the concrete
    for (let i = 0; i < 14; i++) {
      const px = ((i * 97 + idleTick * (0.14 + (i % 3) * 0.05)) % (W - 40)) + 20;
      const py = ((i * 53 + Math.sin(idleTick * 0.02 + i) * 18) % (H - 90)) + 45;
      const pa = 0.25 + 0.22 * Math.sin(idleTick * 0.04 + i * 1.7);
      ctx.fillStyle = `rgba(255, 247, 205, ${pa})`;
      ctx.beginPath(); ctx.arc(px, py, 1.4 + (i % 2) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 9b. Diegetic Build-Mode Landmarks & Gentle Casual Onboarding Ghosts (hide automatically during Run Mode!)
    if (mode === 'build') {
      ctx.save();
      ctx.font = '700 13px "Patrick Hand", cursive, sans-serif';
      ctx.fillStyle = 'rgba(60, 44, 30, 0.58)';
      ctx.textAlign = 'center';
      if (level.nests[0]) ctx.fillText('Anthill', level.nests[0].x, level.nests[0].y - 29);
      if (level.cracks[0]) {
        const cr = level.cracks[0];
        ctx.fillText('Crack — use Bridge', cr.x + cr.w / 2, Math.max(54, cr.y + 18));
      }
      if (level.gums[0]) ctx.fillText('Sticky Gum', level.gums[0].x, level.gums[0].y - level.gums[0].r - 8);
      if (level.chalkGoal) ctx.fillText('Roll Here', level.chalkGoal.x, level.chalkGoal.y + level.chalkGoal.r + 16);

      if (parts.length === 0) {
        const pulseA = 0.42 + 0.24 * Math.sin(idleTick * 0.07);
        ctx.globalAlpha = pulseA;
        if (level.num === 1) {
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(215, 225);
          ctx.quadraticCurveTo(435, 58, 635, 215);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#1e3a8a';
          ctx.font = '700 15px "Patrick Hand", cursive, sans-serif';
          ctx.fillText('Draw chalk around the puddle', 435, 86);
        } else if (level.num === 2) {
          ctx.strokeStyle = '#9a6b37';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.setLineDash([6, 8]);
          ctx.beginPath(); ctx.moveTo(375, 255); ctx.lineTo(515, 255); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#78350f';
          ctx.font = '700 15px "Patrick Hand", cursive, sans-serif';
          ctx.fillText('Drag a Bridge across!', 445, 232);
        } else if (level.num === 3 && level.berries[0]) {
          const b = level.berries[0];
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2.8;
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(165, 260); ctx.lineTo(b.x - b.r - 12, b.y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#92400e';
          ctx.font = '700 15px "Patrick Hand", cursive, sans-serif';
          ctx.fillText('Rally ants behind the berry to roll!', 245, 208);
        }
      }
      ctx.restore();
    }

    // 10. Max-Reach Drag Circle, Cursor Ghost Preview, Active Tool Preview, Hover Handle, Dust & Confetti
    if (mode === 'build' && !dragGuide && !previewLine && !hoverHandle && hoverPos && canPlaceCurTool && (curToolCode === 'H' || curToolCode === 'M')) {
      const [hx, hy] = hoverPos;
      ctx.save();
      ctx.globalAlpha = 0.45;
      if (curToolCode === 'H') {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.20)';
        ctx.beginPath(); ctx.arc(hx, hy, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(hx, hy, 12, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.arc(hx, hy, 58, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#10b981';
        ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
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
    if (confetti && confetti.length) {
      for (const c of confetti) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, c.a);
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.sz, -c.sz * 0.45, c.sz * 2, c.sz * 0.9);
        ctx.restore();
      }
    }
  }

  return { render };
});
