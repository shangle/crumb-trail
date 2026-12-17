// Headless 10-Level Campaign Verifier & AI URL-Solver Benchmark for Crumb Trail
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('./engine.js');

if (process.argv[2] === '--verify') {
  const raw = process.argv[3] || '';
  const q = raw.includes('?') ? raw.slice(raw.indexOf('?')) : (raw.startsWith('level=') ? '?' + raw : raw);
  const params = new URLSearchParams(q);
  const level = Math.max(1, Number(params.get('level') || 1));
  const sol = params.get('sol') || '';
  const res = E.simulate(level, sol, true);
  console.log(JSON.stringify(res));
  process.exit(res.solved ? 0 : 1);
}

const t0 = Date.now();
let failures = 0;
const records = [];

for (let li = 0; li < E.LEVELS.length; li++) {
  const lv = E.LEVELS[li];
  const lt = Date.now();
  const empty = E.simulate(li, '');
  if (empty.solved) {
    console.error(`[FAIL-EMPTY] L${lv.num} (${lv.title}) solved with NO input! [${empty.statusText}]`);
    failures++;
  }

  let best = null;
  for (let s = 0; s < 4; s++) {
    const rng = E.makeRng(3301 + li * 199 + s * 6151);
    let pop = null;
    for (let g = 0; g < 32; g++) {
      pop = E.aiSolveStepGen(li, pop, rng);
      if (pop[0].res.solved && pop[0].res.stars >= 2 && g > 8) break;
      if (pop[0].res.solved && g > 14) break;
    }
    if (!best || (pop[0].res.solved && !best.solved) ||
        (pop[0].res.solved && (pop[0].res.partsCount * 15 + pop[0].res.ticks < best.partsCount * 15 + best.ticks))) {
      best = pop[0].res;
    }
    if (best.solved && best.stars >= 2) break;
  }

  const replay = E.simulate(li, best.sol);
  if (replay.solved !== best.solved || replay.ticks !== best.ticks) {
    console.error(`[FAIL-DETERMINISM] L${lv.num}`, best, replay);
    failures++;
  }

  const ms = Date.now() - lt;
  if (!best.solved) {
    console.log(`[UNSOLVED] L${String(lv.num).padEnd(2)} ${lv.title.padEnd(22)} (${String(ms).padStart(4)}ms) -> dist=${best.closestDist} [${best.statusText}] sol=${best.sol}`);
    failures++;
  } else {
    console.log(`[SOLVED]   L${String(lv.num).padEnd(2)} ${lv.title.padEnd(22)} (${String(ms).padStart(4)}ms) -> ${'★'.repeat(best.stars).padEnd(3)} | ${best.ticks}t | ${best.partsCount}p | [${best.statusText}] | sol=${best.sol}`);
    records.push({
      level: lv.num,
      player: 'ChalkKid',
      stars: best.stars,
      ticks: best.ticks,
      parts: best.partsCount,
      sol: best.sol,
      verifiedAt: '2026-12-16T07:15:00Z'
    });
  }
}

console.log(`\nCompleted 10 levels in ${Date.now() - t0}ms | Failures: ${failures}`);
if (failures === 0) {
  fs.writeFileSync(path.join(__dirname, 'crumb_leaderboard.json'), JSON.stringify(records, null, 2));
}
process.exit(failures ? 1 : 0);
