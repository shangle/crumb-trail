// Crumb Trail — Deterministic Sidewalk Ant Puzzle Engine (Browser + Headless Node)
// 4 Pocket Tools (Chalk C, Honey H, Mint M, Popsicle Bridge T) x 10 Handcrafted Campaign Levels
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.CrumbEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const W = 880, H = 520;

  function makeRng(seed) {
    let a = (seed >>> 0) || 135792468;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const hypot = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

  const TOOLS = [
    { code: 'C', name: 'Sidewalk Chalk', kind: 'line', maxLen: 195, color: '#60a5fa', key: '1', desc: 'Draw dusty pastel lines on concrete to smoothly channel ants & rolling fruit.' },
    { code: 'H', name: 'Clover Honey', kind: 'point', color: '#f59e0b', key: '2', desc: '38 sweet sips! Rallies curious ants & grants a 1.8x Sugar-Rush speed/push boost.' },
    { code: 'M', name: 'Peppermint Leaf', kind: 'point', color: '#10b981', key: '3', desc: 'Fresh minty breeze gently parts ant streams & shields them from sticky hazards.' },
    { code: 'T', name: 'Popsicle Bridge', kind: 'line', maxLen: 168, color: '#d97706', key: '4', desc: 'Wooden overpass! Carries ants & fruit safely over cracks, puddles, gum & bugs.' }
  ];
  const TOOL_MAP = Object.fromEntries(TOOLS.map(t => [t.code, t]));

  function distToSegment(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1, vy = y2 - y1;
    const l2 = vx * vx + vy * vy;
    const t = l2 === 0 ? 0 : clamp(((px - x1) * vx + (py - y1) * vy) / l2, 0, 1);
    const cx = x1 + t * vx, cy = y1 + t * vy;
    return { d: hypot(px - cx, py - cy), cx, cy, t };
  }

  function ptInRect(x, y, r, pad = 0) {
    return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  }

  function resolveCircleRect(p, radius, r, bounce = 0.35) {
    const cx = clamp(p.x, r.x, r.x + r.w);
    const cy = clamp(p.y, r.y, r.y + r.h);
    const dx = p.x - cx, dy = p.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= radius * radius) return null;
    if (d2 === 0) {
      const dl = p.x - r.x, dr = (r.x + r.w) - p.x, dt = p.y - r.y, db = (r.y + r.h) - p.y;
      const m = Math.min(dl, dr, dt, db);
      if (m === dt) { p.y = r.y - radius; p.vy = -Math.abs(p.vy) * bounce; return 'top'; }
      if (m === db) { p.y = r.y + r.h + radius; p.vy = Math.abs(p.vy) * bounce; return 'bottom'; }
      if (m === dl) { p.x = r.x - radius; p.vx = -Math.abs(p.vx) * bounce; return 'left'; }
      p.x = r.x + r.w + radius; p.vx = Math.abs(p.vx) * bounce; return 'right';
    }
    const d = Math.sqrt(d2);
    const nx = dx / d, ny = dy / d;
    p.x = cx + nx * radius;
    p.y = cy + ny * radius;
    const vn = p.vx * nx + p.vy * ny;
    if (vn < 0) {
      p.vx -= (1 + bounce) * vn * nx;
      p.vy -= (1 + bounce) * vn * ny;
    }
    return 'edge';
  }

  function slideAlongLine(a, seg, radius, slideBoost = 0.25, bounce = 0.12) {
    const hit = distToSegment(a.x, a.y, seg.x1, seg.y1, seg.x2, seg.y2);
    if (hit.d >= radius) return false;
    const len = hypot(seg.x2 - seg.x1, seg.y2 - seg.y1) || 1;
    const tx = (seg.x2 - seg.x1) / len, ty = (seg.y2 - seg.y1) / len;
    let nx = -ty, ny = tx;
    if ((a.x - hit.cx) * nx + (a.y - hit.cy) * ny < 0) { nx = -nx; ny = -ny; }
    a.x = hit.cx + nx * (radius + 0.4);
    a.y = hit.cy + ny * (radius + 0.4);
    const vn = a.vx * nx + a.vy * ny;
    if (vn < 0) {
      a.vx -= (1 + bounce) * vn * nx;
      a.vy -= (1 + bounce) * vn * ny;
    }
    const vt = a.vx * tx + a.vy * ty;
    const dir = vt >= 0 ? 1 : -1;
    a.vx += tx * dir * slideBoost;
    a.vy += ty * dir * slideBoost;
    return true;
  }

  // =========================================================================
  // 10 Handcrafted Sidewalk Campaign Levels
  // =========================================================================
  const LEVELS = [
    {
      num: 1,
      title: 'Afternoon Sprinkle',
      objective: 'Bring 12 frosted donut crumbs home around the garden-hose puddle.',
      fieldNote: "Pavement ants (Tetramorium immigrans) lay trail pheromones from their Dufour's gland on the walk home—never on an empty stomach.",
      supply: { C: 5, H: 3, M: 0, T: 0 },
      parParts: 3, parTicks: 540, maxTicks: 2400,
      nests: [{ x: 140, y: 260 }],
      foods: [{ x: 705, y: 260, r: 36, kind: 'donut', quota: 12 }],
      puddles: [{ x: 365, y: 125, w: 140, h: 270 }],
      cracks: [], stones: [], gums: [], bugs: [], berries: []
    },
    {
      num: 2,
      title: 'The Expansion Crack',
      objective: 'Lay a Popsicle Stick bridge across the sidewalk chasm to harvest 14 waffle crumbs.',
      fieldNote: "When a gap splits a trail, scouts tap antennae ('tandem running') to guide nestmates onto a single narrow crossing.",
      supply: { C: 4, H: 3, M: 0, T: 2 },
      parParts: 3, parTicks: 560, maxTicks: 2400,
      nests: [{ x: 145, y: 260 }],
      foods: [{ x: 705, y: 255, r: 36, kind: 'waffle', quota: 14 }],
      puddles: [],
      cracks: [{ x: 415, y: 38, w: 54, h: 444 }],
      stones: [], gums: [], bugs: [], berries: []
    },
    {
      num: 3,
      title: 'Blueberry Bowling',
      objective: 'Rally a sugar-rushed team of ants to roll the giant Blueberry into the Chalk Ring!',
      fieldNote: "Cooperative transport works without a leader: each worker pulls forward while adjusting to the group's torque.",
      supply: { C: 5, H: 3, M: 0, T: 1 },
      parParts: 3, parTicks: 430, maxTicks: 2400,
      nests: [{ x: 110, y: 260 }],
      foods: [],
      puddles: [], cracks: [],
      stones: [{ x: 485, y: 195, w: 58, h: 130 }],
      gums: [], bugs: [],
      berries: [{ x: 305, y: 260, r: 25, kind: 'blueberry' }],
      chalkGoal: { x: 735, y: 260, r: 48 }
    },
    {
      num: 4,
      title: 'Sticky Bubblegum',
      objective: 'Use Peppermint Leaves to part your ant trail cleanly past sticky chewing gum (14 ice-cream drops).',
      fieldNote: "Menthol in peppermint overwhelms ant chemoreceptors without harming them—nature's gentle 'Keep Out' sign.",
      supply: { C: 4, H: 3, M: 3, T: 0 },
      parParts: 3, parTicks: 500, maxTicks: 2400,
      nests: [{ x: 115, y: 260 }],
      foods: [{ x: 750, y: 260, r: 36, kind: 'icecream', quota: 14 }],
      puddles: [
        { x: 340, y: 38, w: 170, h: 105 },
        { x: 340, y: 377, w: 170, h: 105 }
      ],
      cracks: [], stones: [],
      gums: [{ x: 365, y: 232, r: 30 }, { x: 515, y: 288, r: 30 }],
      bugs: [], berries: []
    },
    {
      num: 5,
      title: 'Roly-Poly Crossing',
      objective: 'Bridge OVER the patrolling Pillbugs—or weave around them—to bring home 14 watermelon bites.',
      fieldNote: "Roly-polies (Armadillidium vulgare) aren't insects at all—they're terrestrial crustaceans related to shrimp!",
      supply: { C: 5, H: 3, M: 2, T: 2 },
      parParts: 3, parTicks: 510, maxTicks: 2400,
      nests: [{ x: 115, y: 260 }],
      foods: [{ x: 750, y: 260, r: 38, kind: 'watermelon', quota: 14 }],
      puddles: [], cracks: [],
      stones: [{ x: 390, y: 38, w: 70, h: 72 }, { x: 390, y: 410, w: 70, h: 72 }],
      gums: [],
      bugs: [
        { x: 360, y: 175, vx: 0, vy: 2.0, minX: 360, maxX: 360, minY: 130, maxY: 390, r: 23 },
        { x: 495, y: 345, vx: 0, vy: -2.0, minX: 495, maxX: 495, minY: 130, maxY: 390, r: 23 }
      ],
      berries: []
    },
    {
      num: 6,
      title: 'Picnic Sampler',
      objective: 'Split your foraging highway to collect at least 5 crumbs from EACH of the 3 picnic snacks!',
      fieldNote: "Colonies self-balance across food patches: once a snack runs low, returning workers stop reinforcing its scent trail.",
      supply: { C: 6, H: 4, M: 3, T: 1 },
      parParts: 4, parTicks: 540, maxTicks: 2400,
      nests: [{ x: 115, y: 260 }],
      foods: [
        { x: 545, y: 105, r: 32, kind: 'pretzel', quota: 5 },
        { x: 740, y: 260, r: 32, kind: 'cookie', quota: 5 },
        { x: 545, y: 415, r: 32, kind: 'strawberry', quota: 5 }
      ],
      multiQuota: true,
      puddles: [{ x: 310, y: 215, w: 95, h: 90 }],
      cracks: [], stones: [], gums: [], bugs: [], berries: []
    },
    {
      num: 7,
      title: 'Sunbeam Drift',
      objective: 'Steer clear of the drifting magnifying-glass glare and bridge the crack for 14 lollipop shards.',
      fieldNote: "Pavement ants are thermophilic, yet avoid scorching hot spots—preferring shaded crevices during peak afternoon sun.",
      supply: { C: 5, H: 3, M: 2, T: 2 },
      parParts: 3, parTicks: 530, maxTicks: 2400,
      nests: [{ x: 112, y: 260 }],
      foods: [{ x: 755, y: 260, r: 36, kind: 'lollipop', quota: 14 }],
      puddles: [],
      cracks: [{ x: 545, y: 38, w: 52, h: 444 }],
      stones: [], gums: [], bugs: [], berries: [],
      sunbeam: { cx: 340, cy: 260, rx: 105, ry: 115, r: 54, speed: 0.022 }
    },
    {
      num: 8,
      title: 'Twin-Berry Pocket',
      objective: 'Roll BOTH the Tart Cherry and Concord Grape across the sidewalk crack into the Chalk Ring!',
      fieldNote: "Heavy fruit rolls fastest when workers concentrate on the trailing edge rather than pushing from all sides at once.",
      supply: { C: 6, H: 4, M: 2, T: 2 },
      parParts: 5, parTicks: 640, maxTicks: 2800,
      nests: [{ x: 120, y: 260 }],
      foods: [],
      puddles: [],
      cracks: [{ x: 465, y: 38, w: 46, h: 444 }],
      stones: [], gums: [], bugs: [],
      berries: [
        { x: 285, y: 195, r: 23, kind: 'cherry' },
        { x: 285, y: 325, r: 23, kind: 'grape' }
      ],
      chalkGoal: { x: 705, y: 260, r: 58 }
    },
    {
      num: 9,
      title: 'Two-Colony Potluck',
      objective: 'Unite both sister anthills between rhythmic lawn-sprinkler splashes to gather 18 cupcake crumbs!',
      fieldNote: "Neighboring pavement ant colonies often wage spring 'sidewalk wars,' though sister nests readily share a major feast.",
      supply: { C: 6, H: 4, M: 2, T: 2 },
      parParts: 3, parTicks: 500, maxTicks: 2800,
      nests: [{ x: 118, y: 135 }, { x: 118, y: 385 }],
      foods: [{ x: 750, y: 260, r: 40, kind: 'cupcake', quota: 18 }],
      puddles: [{ x: 350, y: 215, w: 125, h: 90 }],
      cracks: [], stones: [], gums: [], bugs: [], berries: [],
      sprinkler: { x: 412, y: 470, r: 145, period: 150, activeLen: 46 }
    },
    {
      num: 10,
      title: 'Grand Sidewalk Feast',
      objective: 'Bridge the corner crack for 10 Tart crumbs AND roll the Golden Jellybean into the Chalk Crown!',
      fieldNote: "A single thriving sidewalk colony can exceed 10,000 workers, all coordinating through local scent and touch alone.",
      supply: { C: 7, H: 4, M: 3, T: 3 },
      parParts: 5, parTicks: 680, maxTicks: 2800,
      nests: [{ x: 120, y: 260 }],
      foods: [{ x: 745, y: 130, r: 35, kind: 'tart', quota: 10 }],
      puddles: [],
      cracks: [{ x: 565, y: 38, w: 46, h: 205 }, { x: 565, y: 210, w: 315, h: 42 }],
      stones: [],
      gums: [{ x: 415, y: 365, r: 26 }],
      bugs: [{ x: 345, y: 230, vx: 0, vy: 1.9, minX: 345, maxX: 345, minY: 115, maxY: 385, r: 22 }],
      berries: [{ x: 260, y: 345, r: 24, kind: 'jellybean' }],
      chalkGoal: { x: 715, y: 380, r: 52 }
    }
  ];

  // =========================================================================
  // URL Solution DSL Codec: "C:160,220,310,120;H:340,105;T:400,250,510,250"
  // Supports S: as alias for H: (Honey/Sugar)
  // =========================================================================
  function clampArenaPt(x, y) {
    return [clamp(Math.round(x), 24, W - 24), clamp(Math.round(y), 44, H - 44)];
  }

  function clampToolLine(x1, y1, x2, y2, maxLen) {
    const [cx1, cy1] = clampArenaPt(x1, y1);
    let [cx2, cy2] = clampArenaPt(x2, y2);
    const len = hypot(cx2 - cx1, cy2 - cy1);
    if (len < 16) { cx2 = clamp(cx1 + 56, 24, W - 24); }
    else if (len > maxLen) {
      cx2 = Math.round(cx1 + ((cx2 - cx1) / len) * maxLen);
      cy2 = Math.round(cy1 + ((cy2 - cy1) / len) * maxLen);
    }
    return { x1: cx1, y1: cy1, x2: cx2, y2: cy2 };
  }

  function parseSol(solStr, level) {
    if (!solStr || typeof solStr !== 'string') return [];
    const counts = { C: 0, H: 0, M: 0, T: 0 };
    const sup = level ? level.supply : { C: 9, H: 9, M: 9, T: 9 };
    const items = solStr.trim().split(/[;|]+/).filter(Boolean);
    const parts = [];
    for (let i = 0; i < items.length && parts.length < 24; i++) {
      const m = items[i].trim().match(/^([A-Za-z])\s*:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?))?$/);
      if (!m) continue;
      let code = m[1].toUpperCase();
      if (code === 'S') code = 'H'; // friendly alias
      const tool = TOOL_MAP[code];
      if (!tool) continue;
      if (counts[code] >= (sup[code] || 0)) continue;
      counts[code]++;
      const x1 = Number(m[2]), y1 = Number(m[3]);
      if (tool.kind === 'line') {
        const x2 = m[4] !== undefined ? Number(m[4]) : x1 + 75;
        const y2 = m[5] !== undefined ? Number(m[5]) : y1;
        const cl = clampToolLine(x1, y1, x2, y2, tool.maxLen);
        parts.push({ type: code, ...cl });
      } else {
        const [x, y] = clampArenaPt(x1, y1);
        parts.push({ type: code, x, y });
      }
    }
    return parts;
  }

  function serializeSol(parts) {
    if (!Array.isArray(parts) || !parts.length) return '';
    return parts.map(p =>
      p.x1 !== undefined
        ? `${p.type}:${Math.round(p.x1)},${Math.round(p.y1)},${Math.round(p.x2)},${Math.round(p.y2)}`
        : `${p.type}:${Math.round(p.x)},${Math.round(p.y)}`
    ).join(';');
  }

  // =========================================================================
  // Core Colony & Sidewalk Physics Simulation
  // =========================================================================
  function initState(level, rawParts) {
    const sup = level.supply;
    const used = { C: 0, H: 0, M: 0, T: 0 };
    const chalks = [], honeys = [], mints = [], bridges = [];
    for (const p of (rawParts || [])) {
      const code = p.type === 'S' ? 'H' : p.type;
      if (!TOOL_MAP[code] || used[code] >= (sup[code] || 0)) continue;
      used[code]++;
      if (code === 'C') chalks.push(clampToolLine(p.x1, p.y1, p.x2, p.y2, TOOL_MAP.C.maxLen));
      else if (code === 'T') bridges.push(clampToolLine(p.x1, p.y1, p.x2, p.y2, TOOL_MAP.T.maxLen));
      else if (code === 'H') { const [x, y] = clampArenaPt(p.x, p.y); honeys.push({ x, y, sips: 38, maxSips: 38 }); }
      else if (code === 'M') { const [x, y] = clampArenaPt(p.x, p.y); mints.push({ x, y }); }
    }

    const PW = 88, PH = 52;
    return {
      tick: 0,
      PW, PH,
      foodPhero: new Float32Array(PW * PH),
      homePhero: new Float32Array(PW * PH),
      chalks, honeys, mints, bridges, used,
      ants: [],
      ripples: [],
      crumbsDelivered: 0,
      foodCounts: (level.foods || []).map(() => 0),
      bugs: (level.bugs || []).map(b => ({ ...b, curl: 0 })),
      berries: (level.berries || []).map(b => ({ ...b, vx: 0, vy: 0, angle: 0, parked: false, pushers: 0, track: [] })),
      popups: [],
      splashes: [],
      nestPulse: 0,
      sunPos: level.sunbeam ? { x: level.sunbeam.cx, y: level.sunbeam.cy } : null,
      sprinklerOn: false,
      rng: makeRng(4099 + level.num * 137),
      events: [], // consumed by WebAudio/particles in UI ('crumb', 'sip', 'splash', 'win')
      solved: false,
      stars: 0,
      closestDist: 300,
      progressPct: 0,
      statusText: ''
    };
  }

  function isPointOverHazard(x, y, level) {
    for (const p of level.puddles) if (ptInRect(x, y, p, 0)) return 'puddle';
    for (const c of level.cracks) if (ptInRect(x, y, c, 0)) return 'crack';
    for (const s of level.stones) if (ptInRect(x, y, s, 2)) return 'stone';
    return null;
  }

  function isValidBridgeTip(x, y, level, bridges, ignoreIdx = -1) {
    if (!isPointOverHazard(x, y, level)) return true;
    for (let i = 0; i < (bridges || []).length; i++) {
      if (i === ignoreIdx) continue;
      const ob = bridges[i];
      if (hypot(x - ob.x1, y - ob.y1) < 26 || hypot(x - ob.x2, y - ob.y2) < 26) return true;
    }
    return false;
  }

  function step(st, level) {
    if (st.solved) return;
    st.tick++;
    st.events.length = 0;
    const { PW, PH, foodPhero, homePhero } = st;

    // 1. Spawn up to 96 articulated ants smoothly across nests
    if (st.ants.length < 96 && st.tick % 2 === 1) {
      const ni = (st.ants.length) % level.nests.length;
      const nest = level.nests[ni];
      const ang = (st.rng() - 0.5) * 2.1;
      st.ants.push({
        x: nest.x + (st.rng() - 0.5) * 8,
        y: nest.y + (st.rng() - 0.5) * 8,
        vx: Math.cos(ang) * 2.0,
        vy: Math.sin(ang) * 2.0,
        heading: ang,
        wander: 0,
        nestIdx: ni,
        carrying: -1,
        crumbColor: '#fb7185',
        rush: 0,
        stuck: 0,
        onBridge: -1,
        bridgeCd: 0,
        lastHoney: -1,
        gait: st.rng() * 10,
        alert: 0
      });
    }

    // 2. Pheromone evaporation
    if (st.tick % 3 === 0) {
      for (let i = 0; i < foodPhero.length; i++) {
        foodPhero[i] *= 0.968;
        homePhero[i] *= 0.978;
      }
    }

    // 3. Dynamic world elements: Pillbugs, Sunbeam, Lawn Sprinkler
    for (const bug of st.bugs) {
      if (bug.curl > 0) { bug.curl--; continue; }
      bug.x += bug.vx; bug.y += bug.vy;
      if (bug.vy !== 0 && (bug.y < bug.minY || bug.y > bug.maxY)) bug.vy = -bug.vy;
      if (bug.vx !== 0 && (bug.x < bug.minX || bug.x > bug.maxX)) bug.vx = -bug.vx;
    }
    if (level.sunbeam && st.sunPos) {
      const sb = level.sunbeam;
      const t = st.tick * sb.speed;
      st.sunPos.x = sb.cx + Math.sin(t) * sb.rx;
      st.sunPos.y = sb.cy + Math.sin(t * 2) * (sb.ry * 0.65);
    }
    if (level.sprinkler) {
      const ph = st.tick % level.sprinkler.period;
      st.sprinklerOn = ph >= (level.sprinkler.period - level.sprinkler.activeLen);
    }
    for (let i = st.ripples.length - 1; i >= 0; i--) {
      st.ripples[i].r += 0.9;
      st.ripples[i].a -= 0.035;
      if (st.ripples[i].a <= 0) st.ripples.splice(i, 1);
    }
    for (let i = st.popups.length - 1; i >= 0; i--) {
      st.popups[i].y -= 0.55;
      st.popups[i].a -= 0.024;
      if (st.popups[i].a <= 0) st.popups.splice(i, 1);
    }
    for (let i = st.splashes.length - 1; i >= 0; i--) {
      const sp = st.splashes[i];
      sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.12; sp.a -= 0.045;
      if (sp.a <= 0) st.splashes.splice(i, 1);
    }
    if (st.nestPulse > 0) st.nestPulse -= 0.06;
    for (const b of st.berries) b.pushers = 0;

    // 4. Step all Ants
    const CRUMB_COLORS = {
      donut: '#fb7185', waffle: '#eab308', icecream: '#38bdf8', watermelon: '#ef4444',
      pretzel: '#b45309', cookie: '#d97706', strawberry: '#e11d48', lollipop: '#a855f7',
      cupcake: '#ec4899', tart: '#f43f5e'
    };

    for (const a of st.ants) {
      if (a.rush > 0) a.rush--;
      if (a.alert > 0) a.alert--;
      if (a.bridgeCd > 0) a.bridgeCd--;
      if (a.stuck > 0) {
        a.stuck--;
        a.gait += 0.5;
        continue;
      }

      const home = level.nests[a.nestIdx];
      const gx = clamp((a.x / 10) | 0, 1, PW - 2);
      const gy = clamp((a.y / 10) | 0, 1, PH - 2);

      // Smooth correlated antennae wander (curves organically instead of twitchy jitter)
      a.wander = a.wander * 0.88 + (st.rng() - 0.5) * 0.32;
      const curSp = hypot(a.vx, a.vy) || 1;
      const nxW = a.vx / curSp, nyW = a.vy / curSp;
      a.vx += -nyW * a.wander * 0.14;
      a.vy += nxW * a.wander * 0.14;

      if (a.carrying >= 0) {
        // Returning home with a crumb!
        const srcFood = level.foods[a.carrying];
        const stillNeeded = !level.multiQuota || (srcFood && st.foodCounts[a.carrying] < srcFood.quota);
        if (stillNeeded) foodPhero[gy * PW + gx] = Math.min(15, foodPhero[gy * PW + gx] + 1.65);

        // Follow dry homePhero gradient (leads right back over Popsicle Bridges too!)
        const hE = homePhero[gy * PW + (gx + 1)], hW = homePhero[gy * PW + (gx - 1)];
        const hS = homePhero[(gy + 1) * PW + gx], hN = homePhero[(gy - 1) * PW + gx];
        a.vx += clamp(hE - hW, -1.2, 1.2) * 0.24;
        a.vy += clamp(hS - hN, -1.2, 1.2) * 0.24;

        // If on right side of a crack/puddle, steer toward nearest Popsicle Bridge east entrance!
        if (a.onBridge < 0) {
          for (const br of st.bridges) {
            const eastX = br.x1 > br.x2 ? br.x1 : br.x2;
            const eastY = br.x1 > br.x2 ? br.y1 : br.y2;
            if (a.x > eastX - 20) {
              const bd = hypot(eastX - a.x, eastY - a.y);
              if (bd < 175 && bd > 8) {
                a.vx += ((eastX - a.x) / bd) * 0.26;
                a.vy += ((eastY - a.y) / bd) * 0.26;
              }
            }
          }
        }

        // Pull toward closest sister anthill
        let bestNest = home, bestND = hypot(home.x - a.x, home.y - a.y);
        for (const n of level.nests) {
          const nd = hypot(n.x - a.x, n.y - a.y);
          if (nd < bestND) { bestND = nd; bestNest = n; }
        }
        a.vx += ((bestNest.x - a.x) / (bestND || 1)) * 0.21;
        a.vy += ((bestNest.y - a.y) / (bestND || 1)) * 0.21;

        if (bestND < 25) {
          st.crumbsDelivered++;
          st.foodCounts[a.carrying] = (st.foodCounts[a.carrying] || 0) + 1;
          if (st.popups.length < 16) st.popups.push({ x: bestNest.x + (st.rng() - 0.5) * 12, y: bestNest.y - 18, text: '+1', color: a.crumbColor, a: 1 });
          st.nestPulse = 1;
          a.carrying = -1;
          a.lastHoney = -1;
          a.onBridge = -1;
          a.vx = -a.vx; a.vy = -a.vy;
          st.events.push('crumb');
        }
      } else {
        // Outbound foraging: deposit dry Home-Pheromone (including along bridges!)
        let minND = 999;
        for (const n of level.nests) minND = Math.min(minND, hypot(n.x - a.x, n.y - a.y));
        homePhero[gy * PW + gx] = Math.max(homePhero[gy * PW + gx], Math.max(0.4, 15 - minND * 0.018));

        let lockedTarget = false;
        // Direct sight/smell of Food snacks
        for (let fi = 0; fi < level.foods.length; fi++) {
          const f = level.foods[fi];
          if (level.multiQuota && st.foodCounts[fi] >= f.quota + 1) continue;
          const dx = f.x - a.x, dy = f.y - a.y;
          const d = hypot(dx, dy);
          if (d < f.r + 5 && a.onBridge < 0) {
            a.carrying = fi;
            a.crumbColor = CRUMB_COLORS[f.kind] || '#fb7185';
            a.vx = -a.vx * 0.85; a.vy = -a.vy * 0.85;
            a.rush = Math.max(a.rush, 55);
            lockedTarget = true;
            break;
          } else if (d < 175) {
            a.vx += (dx / d) * 0.28;
            a.vy += (dy / d) * 0.28;
            lockedTarget = true;
          }
        }

        // Clover Honey aroma attraction & Sugar-Rush sip!
        let bestH = null, bestHD = 225;
        for (let hi = 0; hi < st.honeys.length; hi++) {
          const h = st.honeys[hi];
          if (h.sips <= 0) continue;
          const d = hypot(h.x - a.x, h.y - a.y);
          if (d < 19 && a.onBridge < 0) {
            if (a.lastHoney !== hi) {
              h.sips = Math.max(0, h.sips - 1);
              a.rush = 160;
              a.alert = 14;
              a.lastHoney = hi;
              st.events.push('sip');
            }
          } else if (hi !== a.lastHoney && a.rush < 70 && d < bestHD) {
            bestHD = d; bestH = h;
          }
        }
        if (bestH && !lockedTarget) {
          a.vx += ((bestH.x - a.x) / bestHD) * 0.29;
          a.vy += ((bestH.y - a.y) / bestHD) * 0.29;
        }

        // Curious bridge approach when outbound ants spot a Popsicle Bridge entrance ahead
        if (a.onBridge < 0 && !lockedTarget) {
          for (const br of st.bridges) {
            const westX = br.x1 <= br.x2 ? br.x1 : br.x2;
            const westY = br.x1 <= br.x2 ? br.y1 : br.y2;
            if (a.x < westX + 25) {
              const bd = hypot(westX - a.x, westY - a.y);
              if (bd < 135 && bd > 8) {
                a.vx += ((westX - a.x) / bd) * 0.20;
                a.vy += ((westY - a.y) / bd) * 0.20;
              }
            }
          }
        }

        // Follow Food-Pheromone gradient
        const fE = foodPhero[gy * PW + (gx + 1)], fW = foodPhero[gy * PW + (gx - 1)];
        const fS = foodPhero[(gy + 1) * PW + gx], fN = foodPhero[(gy - 1) * PW + gx];
        const fx = fE - fW, fy = fS - fN;
        if (Math.abs(fx) + Math.abs(fy) > 0.05) {
          a.vx += clamp(fx, -1.2, 1.2) * 0.22;
          a.vy += clamp(fy, -1.2, 1.2) * 0.22;
        }
      }

      // Peppermint Leaf gentle shooing (affects ground ants)
      if (a.onBridge < 0) {
        for (const m of st.mints) {
          const dx = a.x - m.x, dy = a.y - m.y;
          const d = hypot(dx, dy);
          if (d < 68 && d > 0) {
            const push = ((68 - d) / 68) * 0.72;
            a.vx += (dx / d) * push;
            a.vy += (dy / d) * push;
          }
        }
      }

      // Speed clamp (brisk, lively sidewalk ant trot + 1.55x Sugar-Rush!)
      const maxSp = a.rush > 0 ? 3.55 : (a.onBridge >= 0 ? 2.68 : 2.38);
      const sp = hypot(a.vx, a.vy) || 1;
      if (sp > maxSp) { a.vx = (a.vx / sp) * maxSp; a.vy = (a.vy / sp) * maxSp; }
      else if (sp < 1.3) { a.vx = (a.vx / sp) * 1.3; a.vy = (a.vy / sp) * 1.3; }

      a.x += a.vx;
      a.y += a.vy;
      a.gait += hypot(a.vx, a.vy) * 0.35;

      // Popsicle Stick Bridge boarding, traversal & bridge-to-bridge chaining!
      if (a.onBridge >= 0) {
        const br = st.bridges[a.onBridge];
        if (!br) { a.onBridge = -1; }
        else {
          const seg = distToSegment(a.x, a.y, br.x1, br.y1, br.x2, br.y2);
          const len = hypot(br.x2 - br.x1, br.y2 - br.y1) || 1;
          const tx = (br.x2 - br.x1) / len, ty = (br.y2 - br.y1) / len;
          // Guide along wooden plank centerline
          a.x = seg.cx + (a.x - seg.cx) * 0.65;
          a.y = seg.cy + (a.y - seg.cy) * 0.65;
          const dir = (a.vx * tx + a.vy * ty) >= 0 ? 1 : -1;
          a.vx = a.vx * 0.75 + tx * dir * 0.75;
          a.vy = a.vy * 0.75 + ty * dir * 0.75;

          // Step off end of plank (or chain straight onto an overlapping second Popsicle Bridge!)
          if (seg.t <= 0.02 && dir < 0 || seg.t >= 0.98 && dir > 0) {
            let chained = -1;
            for (let bi = 0; bi < st.bridges.length; bi++) {
              if (bi === a.onBridge) continue;
              const ob = st.bridges[bi];
              if (hypot(a.x - ob.x1, a.y - ob.y1) < 26 || hypot(a.x - ob.x2, a.y - ob.y2) < 26) {
                chained = bi; break;
              }
            }
            a.onBridge = chained;
            if (chained < 0) a.bridgeCd = 16;
          }
        }
      } else if (a.bridgeCd === 0) {
        // Check if stepping onto dry entrance tip of any Popsicle Stick
        for (let bi = 0; bi < st.bridges.length; bi++) {
          const br = st.bridges[bi];
          const len = hypot(br.x2 - br.x1, br.y2 - br.y1) || 1;
          const tx = (br.x2 - br.x1) / len, ty = (br.y2 - br.y1) / len;
          if (hypot(a.x - br.x1, a.y - br.y1) < 23 && !isPointOverHazard(br.x1, br.y1, level)) {
            if (a.vx * tx + a.vy * ty > -0.3) { a.onBridge = bi; break; }
          }
          if (hypot(a.x - br.x2, a.y - br.y2) < 23 && !isPointOverHazard(br.x2, br.y2, level)) {
            if (-(a.vx * tx + a.vy * ty) > -0.3) { a.onBridge = bi; break; }
          }
        }
      }

      // Ground-level collisions & hazards (SKIPPED when elevated on a Popsicle Bridge!)
      if (a.onBridge < 0) {
        for (const c of st.chalks) slideAlongLine(a, c, 9.5, 0.27, 0.1);
        for (const s of level.stones) resolveCircleRect(a, 5.5, s, 0.45);

        // Deep Sidewalk Cracks: ants skitter back from the dark lip instead of crossing!
        for (const cr of level.cracks) {
          resolveCircleRect(a, 5.5, cr, 0.65);
        }

        // Water Puddles: splash droplets + wash careless ants back to their home nest!
        for (const pd of level.puddles) {
          if (ptInRect(a.x, a.y, pd, 0)) {
            const sx = clamp(a.x, pd.x + 6, pd.x + pd.w - 6), sy = clamp(a.y, pd.y + 6, pd.y + pd.h - 6);
            if (st.ripples.length < 18) st.ripples.push({ x: sx, y: sy, r: 3, a: 0.78 });
            for (let k = 0; k < 4 && st.splashes.length < 28; k++) {
              st.splashes.push({ x: sx, y: sy, vx: (k - 1.5) * 0.9, vy: -1.4 - (k % 2) * 0.6, a: 0.9 });
            }
            st.events.push('splash');
            a.carrying = -1;
            a.x = home.x; a.y = home.y;
            a.vx = 1.6; a.vy = (st.rng() - 0.5) * 2;
          }
        }

        // Sticky Bubblegum: traps ants briefly & drops their crumb!
        for (const gm of level.gums) {
          const d = hypot(a.x - gm.x, a.y - gm.y);
          if (d < gm.r - 3) {
            a.carrying = -1;
            a.stuck = 55;
            const nx = (a.x - gm.x) / (d || 1), ny = (a.y - gm.y) / (d || 1);
            a.x = gm.x + nx * (gm.r + 3);
            a.y = gm.y + ny * (gm.r + 3);
            a.vx = nx * 1.8; a.vy = ny * 1.8;
          }
        }

        // Patrolling Roly-Poly Pillbugs bump ground ants
        for (const bug of st.bugs) {
          const dx = a.x - bug.x, dy = a.y - bug.y;
          const d = hypot(dx, dy);
          if (d < bug.r + 5 && d > 0) {
            a.carrying = -1;
            a.vx = (dx / d) * 3.0; a.vy = (dy / d) * 3.0;
            a.x = bug.x + (dx / d) * (bug.r + 6);
            a.y = bug.y + (dy / d) * (bug.r + 6);
          }
        }

        // Dazzling Magnifying-Glass Sunspot scatters ants
        if (st.sunPos && level.sunbeam) {
          const dx = a.x - st.sunPos.x, dy = a.y - st.sunPos.y;
          const d = hypot(dx, dy);
          if (d < level.sunbeam.r && d > 0) {
            a.carrying = -1;
            a.vx += (dx / d) * 1.5; a.vy += (dy / d) * 1.5;
          }
        }

        // Pulsing Backyard Sprinkler splash
        if (st.sprinklerOn && level.sprinkler) {
          const spk = level.sprinkler;
          if (hypot(a.x - spk.x, a.y - spk.y) < spk.r) {
            a.carrying = -1;
            a.vy -= 1.4;
            a.x = home.x; a.y = home.y;
          }
        }
      }

      // Cooperative Heavy Fruit Pushing (Sugar-Rushed ants push 2.4x harder!)
      for (const b of st.berries) {
        if (b.parked) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = hypot(dx, dy);
        if (d < b.r + 5.5 && d > 0) {
          const nx = dx / d, ny = dy / d;
          const muscle = a.rush > 0 ? 0.115 : 0.052;
          b.vx += nx * muscle + a.vx * 0.018;
          b.vy += ny * muscle + a.vy * 0.018;
          b.pushers = (b.pushers || 0) + 1;
          a.x = b.x - nx * (b.r + 5.8);
          a.y = b.y - ny * (b.r + 5.8);
        }
      }

      // Sidewalk turf borders
      if (a.x < 20 || a.x > W - 20) { a.vx = -a.vx; a.x = clamp(a.x, 20, W - 20); }
      if (a.y < 42 || a.y > H - 42) { a.vy = -a.vy; a.y = clamp(a.y, 42, H - 42); }

      // Smooth heading interpolation so ant bodies turn silkily without frame-to-frame snapping
      const targetHeading = Math.atan2(a.vy, a.vx);
      const hDiff = ((targetHeading - a.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      a.heading += hDiff * 0.24;
    }

    // 5. Step Rolling Berries / Jellybeans (can roll along Chalk gutters AND across Popsicle Bridges!)
    for (const b of st.berries) {
      if (b.parked) continue;
      b.vx *= 0.945; b.vy *= 0.945;
      b.x += b.vx; b.y += b.vy;
      const bSpd = hypot(b.vx, b.vy);
      b.angle += bSpd * 0.05;
      if (bSpd > 0.28 && st.tick % 4 === 0) {
        b.track.push([b.x, b.y]);
        if (b.track.length > 36) b.track.shift();
      }
      b.x = clamp(b.x, 36, W - 36);
      b.y = clamp(b.y, 58, H - 58);

      // Check if berry is supported by any Popsicle Bridge (smoothly rail-guides rolling fruit across plank!)
      let bridged = false;
      for (const br of st.bridges) {
        const seg = distToSegment(b.x, b.y, br.x1, br.y1, br.x2, br.y2);
        if (seg.d < 30) {
          bridged = true;
          b.x += (seg.cx - b.x) * 0.14;
          b.y += (seg.cy - b.y) * 0.14;
          break;
        }
      }
      if (!bridged) {
        for (const c of st.chalks) slideAlongLine(b, c, b.r + 3, 0.06, 0.25);
        for (const s of level.stones) resolveCircleRect(b, b.r, s, 0.4);
        for (const cr of level.cracks) resolveCircleRect(b, b.r, cr, 0.3);
        for (const pd of level.puddles) resolveCircleRect(b, b.r, pd, 0.3);
      }
      if (level.chalkGoal && hypot(b.x - level.chalkGoal.x, b.y - level.chalkGoal.y) <= level.chalkGoal.r - 8) {
        b.parked = true;
        b.x = level.chalkGoal.x + (st.rng() - 0.5) * 10;
        b.y = level.chalkGoal.y + (st.rng() - 0.5) * 10;
        b.vx = 0; b.vy = 0;
        st.events.push('crumb');
      }
    }
    // Berry-to-berry gentle billiard collision
    if (st.berries.length === 2 && !st.berries[0].parked && !st.berries[1].parked) {
      const b0 = st.berries[0], b1 = st.berries[1];
      const dx = b1.x - b0.x, dy = b1.y - b0.y;
      const d = hypot(dx, dy);
      if (d < b0.r + b1.r && d > 0) {
        const nx = dx / d, ny = dy / d, ov = (b0.r + b1.r - d) * 0.5;
        b0.x -= nx * ov; b0.y -= ny * ov;
        b1.x += nx * ov; b1.y += ny * ov;
      }
    }

    // 6. Evaluate Level Objective, Smooth Solver Distance Heuristic & Progress
    let remDist = 0;
    const statusParts = [];

    if (level.foods.length > 0) {
      if (level.multiQuota) {
        let needCrumbs = 0, gotCrumbs = 0, approach = 0;
        level.foods.forEach((f, fi) => {
          needCrumbs += f.quota;
          const got = Math.min(f.quota, st.foodCounts[fi]);
          gotCrumbs += got;
          statusParts.push(`${f.kind[0].toUpperCase() + f.kind.slice(1)} ${st.foodCounts[fi]}/${f.quota}`);
          if (got < f.quota) {
            let md = 500;
            for (const a of st.ants) md = Math.min(md, hypot(a.x - f.x, a.y - f.y));
            approach += md * 0.03;
          }
        });
        remDist += (needCrumbs - gotCrumbs) * 10 + approach;
      } else {
        const f = level.foods[0];
        const rem = Math.max(0, f.quota - st.crumbsDelivered);
        statusParts.push(`Crumbs ${st.crumbsDelivered}/${f.quota}`);
        if (rem > 0) {
          let bestAnt = 600;
          for (const a of st.ants) {
            const d = a.carrying >= 0
              ? hypot(a.x - level.nests[a.nestIdx].x, a.y - level.nests[a.nestIdx].y) * 0.35
              : hypot(a.x - f.x, a.y - f.y) * 0.5 + 40;
            if (d < bestAnt) bestAnt = d;
          }
          remDist += rem * 8 + (st.crumbsDelivered > 0 ? 0 : bestAnt * 0.12);
        }
      }
    }

    if (st.berries.length > 0 && level.chalkGoal) {
      let parkedCnt = 0;
      for (const b of st.berries) {
        if (b.parked) parkedCnt++;
        else {
          const gd = hypot(b.x - level.chalkGoal.x, b.y - level.chalkGoal.y);
          // Also reward ants getting close to the berry so AI solver learns to rally ants onto it!
          let antNear = 300;
          for (const a of st.ants) antNear = Math.min(antNear, hypot(a.x - b.x, a.y - b.y));
          remDist += gd * 0.5 + antNear * 0.08;
        }
      }
      statusParts.push(`Fruit ${parkedCnt}/${st.berries.length}`);
    }

    st.statusText = statusParts.join(' · ');
    if (remDist < st.closestDist) st.closestDist = remDist;

    const foodsDone = level.foods.length === 0 || (level.multiQuota
      ? level.foods.every((f, fi) => st.foodCounts[fi] >= f.quota)
      : st.crumbsDelivered >= level.foods[0].quota);
    const berriesDone = st.berries.length === 0 || st.berries.every(b => b.parked);

    const totalParts = st.chalks.length + st.honeys.length + st.mints.length + st.bridges.length;
    if (totalParts > 0 && foodsDone && berriesDone) {
      st.solved = true;
      st.closestDist = 0;
      st.stars = (totalParts <= level.parParts && st.tick <= level.parTicks) ? 3
        : (totalParts <= level.parParts + 1 ? 2 : 1);
      st.events.push('win');
    }
  }

  // =========================================================================
  // Headless Deterministic Runner & Evolutionary AI URL Solver
  // =========================================================================
  function simulate(levelNumOrIdx, solOrParts, isOneBased = false, maxTicksOverride = 0) {
    const idx = clamp(isOneBased ? Number(levelNumOrIdx) - 1 : Number(levelNumOrIdx) || 0, 0, LEVELS.length - 1);
    const level = LEVELS[idx];
    const parts = typeof solOrParts === 'string' ? parseSol(solOrParts, level) : (solOrParts || []);
    const st = initState(level, parts);
    const cleanParts = [
      ...st.chalks.map(c => ({ type: 'C', ...c })),
      ...st.honeys.map(h => ({ type: 'H', x: h.x, y: h.y })),
      ...st.mints.map(m => ({ type: 'M', x: m.x, y: m.y })),
      ...st.bridges.map(b => ({ type: 'T', ...b }))
    ];
    const tickLimit = maxTicksOverride > 0 ? maxTicksOverride : level.maxTicks;
    while (st.tick < tickLimit && !st.solved) {
      step(st, level);
    }
    return {
      level: level.num,
      title: level.title,
      solved: Boolean(st.solved),
      stars: st.stars,
      ticks: st.tick,
      partsCount: cleanParts.length,
      closestDist: Math.round(st.closestDist * 10) / 10,
      statusText: st.statusText,
      sol: serializeSol(cleanParts)
    };
  }

  function getLevelSpec(levelIdx) {
    const lv = LEVELS[clamp(Number(levelIdx) || 0, 0, LEVELS.length - 1)];
    return {
      game: 'crumb-trail',
      level: lv.num,
      title: lv.title,
      objective: lv.objective,
      arena: { width: W, height: H },
      supply: lv.supply,
      par: { parts: lv.parParts, ticks: lv.parTicks, maxTicks: lv.maxTicks },
      nests: lv.nests,
      foods: lv.foods,
      berries: lv.berries,
      chalkGoal: lv.chalkGoal || null,
      hazards: {
        puddles: lv.puddles,
        cracks: lv.cracks,
        stones: lv.stones,
        gums: lv.gums,
        bugs: lv.bugs,
        sunbeam: lv.sunbeam || null,
        sprinkler: lv.sprinkler || null
      },
      tools: TOOLS.filter(t => (lv.supply[t.code] || 0) > 0).map(t => ({
        code: t.code,
        name: t.name,
        maxCount: lv.supply[t.code],
        syntax: t.kind === 'line' ? `${t.code}:x1,y1,x2,y2` : `${t.code}:x,y`,
        desc: t.desc
      })),
      urlTemplate: `?level=${lv.num}&sol=<PARTS_SEPARATED_BY_SEMICOLON>&run=1`
    };
  }

  function randomAllowedPart(level, currentParts, rng) {
    const counts = { C: 0, H: 0, M: 0, T: 0 };
    for (const p of currentParts) counts[p.type] = (counts[p.type] || 0) + 1;
    const avail = TOOLS.filter(t => (counts[t.code] || 0) < (level.supply[t.code] || 0));
    if (!avail.length) return null;
    const t = avail[Math.floor(rng() * avail.length)];
    const rx = () => Math.round(55 + rng() * (W - 110));
    const ry = () => Math.round(62 + rng() * (H - 124));
    if (t.kind === 'point') return { type: t.code, x: rx(), y: ry() };
    const x1 = rx(), y1 = ry();
    const ang = (rng() - 0.5) * Math.PI * 1.4;
    const len = 85 + rng() * (t.maxLen - 85);
    return { type: t.code, ...clampToolLine(x1, y1, x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len, t.maxLen) };
  }

  function mutateParts(level, base, rng, scale = 60) {
    const next = base.map(p => ({ ...p }));
    const op = rng();
    if ((op < 0.28 || next.length === 0) && next.length < 8) {
      const np = randomAllowedPart(level, next, rng);
      if (np) next.push(np);
    } else if (op < 0.44 && next.length > 1) {
      next.splice(Math.floor(rng() * next.length), 1);
    } else if (next.length > 0) {
      const idx = Math.floor(rng() * next.length);
      const p = next[idx];
      const j = () => Math.round((rng() - 0.5) * 2 * scale);
      if (p.x1 !== undefined) {
        const maxL = TOOL_MAP[p.type].maxLen;
        Object.assign(p, clampToolLine(p.x1 + j(), p.y1 + j(), p.x2 + j(), p.y2 + j(), maxL));
      } else {
        const [nx, ny] = clampArenaPt(p.x + j(), p.y + j());
        p.x = nx; p.y = ny;
      }
    }
    return next;
  }

  function aiSolveStepGen(levelIdx, pop, rng) {
    const level = LEVELS[clamp(Number(levelIdx) || 0, 0, LEVELS.length - 1)];
    const searchMaxTicks = Math.min(level.maxTicks, 1000);
    if (!pop || !pop.length) {
      pop = [];
      for (let i = 0; i < 18; i++) {
        const cnt = 2 + Math.floor(rng() * 4);
        const pts = [];
        for (let k = 0; k < cnt; k++) {
          const np = randomAllowedPart(level, pts, rng);
          if (np) pts.push(np);
        }
        pop.push({ pts, res: simulate(levelIdx, pts, false, searchMaxTicks) });
      }
    } else {
      const kids = [];
      for (let i = 0; i < 5; i++) {
        const parent = pop[i % Math.min(4, pop.length)];
        for (let c = 0; c < 2; c++) {
          const pts = mutateParts(level, parent.pts, rng, c === 0 ? 26 : 75);
          kids.push({ pts, res: simulate(levelIdx, pts, false, searchMaxTicks) });
        }
      }
      for (let i = 0; i < 3; i++) {
        const cnt = 2 + Math.floor(rng() * 4);
        const pts = [];
        for (let k = 0; k < cnt; k++) {
          const np = randomAllowedPart(level, pts, rng);
          if (np) pts.push(np);
        }
        kids.push({ pts, res: simulate(levelIdx, pts, false, searchMaxTicks) });
      }
      pop = pop.concat(kids);
    }
    pop.sort((a, b) => {
      if (a.res.solved !== b.res.solved) return a.res.solved ? -1 : 1;
      if (a.res.solved) return (a.res.partsCount * 18 + a.res.ticks) - (b.res.partsCount * 18 + b.res.ticks);
      return a.res.closestDist - b.res.closestDist;
    });
    return pop.slice(0, 8);
  }

  return { W, H, TOOLS, TOOL_MAP, LEVELS, parseSol, serializeSol, initState, step, simulate, getLevelSpec, aiSolveStepGen, makeRng, isPointOverHazard, isValidBridgeTip };
});
