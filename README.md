# Crumb Trail — A Sidewalk Ant Puzzle

Kneel on a sunlit summer sidewalk with chalk, clover honey, fresh peppermint leaves, and wooden popsicle sticks. Coax a bustling colony of 96 articulated ants across cracks, around garden-hose puddles, past patrolling pillbugs, and onto giant blueberries across **10 handcrafted levels**.

## Core Pillars
- **Tactile Live Sidewalk Sandbox:** Draw dusty chalk curves, bridge cracks with wooden craft sticks, and drop finite sips of golden honey *while* the colony walks—with 1x / 2x / 4x turbo speed and synthesized WebAudio foley.
- **Fantastic Contraption Design DNA:** 4 intuitive pocket tools, forgiving placement, finite per-level pocket loadouts (anti-spam), 3-star minimalist mastery pars, and emergent multi-solution replays.
- **URL-Solvable & AI-Playable:** Every trail serializes into `?level=N&sol=C:x1,y1,x2,y2;H:x,y;T:x1,y1,x2,y2&run=1`, updating `document.title`, `#ai-telemetry`, and `window.CRUMB_AI` deterministically on load.

```bash
node test_campaign.js
node test_campaign.js --verify "?level=1&sol=C:589,147,592,262;H:564,108;H:294,170"
```
