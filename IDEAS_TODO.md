# Dragon Hoard MR — Ideas / TODO parking lot

Not committed. Michael picks what gets built; Kit doesn't start
anything here unasked. Created 2026-12-27 at the v2.0 milestone.
Current game state: GAME_DESIGN.md. History: CHANGELOG.md.

## Sub-deploy system (designed 2026-12-27, NOT built — finish
## collider debugging first; Michael: don't switch context)

Parallel work (e.g. an animations side chat) needs deployment
without branch-flipping Pages or racing main. Agreed design:

- `builds/<branch>/index.html` — one rolling build per branch
  (e.g. `builds/animations/`), overwritten per sub-deploy. No
  version subfolders (size discipline; each index.html is 1.5MB).
- `builds/main-vX.0/index.html` — snapshot of main only on major
  version bumps, as milestone backups.
- `builds/manifest.json` — one entry per build: branch, path,
  date, based-on main version, one-line note. Root game fetches it
  (relative path, works from root or inside a build folder) and
  renders a build picker on the 2D start screen; picking one
  navigates. Fully dynamic: no root index.html edits per deploy.
  (GitHub API listing rejected: rate-limited, slower.)
- Commit hygiene (decoupling is the point):
  - Main build: `vX.Y: <change>` — root index.html + docs.
  - Sub-deploy: `Sub-deploy: <branch> — <change>` — touches ONLY
    `builds/<branch>/` + manifest. Root game untouched; a branch
    can never break the live game; main history stays readable.
  - Snapshot: `Snapshot: main vX.0` — only `builds/main-vX.0/` +
    manifest.
- Branch version labels distinct (e.g. `v2.8-anim.1`) so the
  version plate shows which build you're in and what main version
  it forked from. Periodic re-sync of branch onto latest main
  (copy main down, re-apply branch diff) keeps eventual merge
  clean; manifest "based on" makes drift visible. Merge = port
  branch diff into main as a normal versioned build, delete folder.
- Cost: ~1.5MB per active branch + per major snapshot. Pages
  limits (~1GB site, ~100GB/mo) are non-issues at our pace.
- First step when built: manifest + picker UI as a normal main
  version, plus `builds/main-v2.0` snapshot (v2.0 = relabeled
  v1.14; code in history / `v2` branch is pre-relabel snapshot).
- Animations is the motivating parallel task (decoupled from
  geometry/placement code; own side chat briefed from repo docs).

## Open design questions / known gaps

- Death presentation rethink (Michael's call; longer fade experiment
  was reverted in v1.3, deaths are instant vaporize for now).
- Mesh-as-truth steering + verticality (parked branch
  `option1-mesh-steering`, ~10fps in room two; needs perf work and
  ground-truth verification before any merge).
- Scorch/ash marks and burning deaths.
- Other-room furniture colliders not filtered (known gap; their
  coordinates normally don't overlap the active room).

## Michael's list (2026-12-27)

- Fireball graphics (after-FX, enemy dying).
- New unit types: shield-providing wizard, flying gryphon, …
- Fix: your own gold pile getting blown away by your own secondary
  fire (fireball blast scattering hoard gold).
- Verticality (climbing, jumping down, cat tube as terrain, flying
  units interacting with furniture heights). NOTE (2026-12-27):
  current movement is floor-plane only — units steer/collide in XZ,
  y is a single ground height per XZ (floor, or obstacle top when
  already up there; gravity handles falling off). Footprint-polygon
  colliders (v2.3) are solid prisms bottom..top with one height per
  XZ: no ledges, no under-vs-on-top distinction, no climbable
  surfaces or nav graph. Verticality means revisiting this system,
  not just adding a climb animation.
- More levels (beyond the current 6 waves).
- Unit overview UI (roster/encyclopedia of invader types).
- Enemy win celebrations (raiders celebrate when the hoard is empty).
- Ability to push coins with primary fire (flame nudges loose gold).
- Other weapons (beyond flame spurt + charged fireball).

## Frame metrics — implementation plan (for Michael's review, 2026-12-27)

Status: placeholder window shipped in v2.1 (Debug > Frame metrics;
ten colored lines, measures nothing). This plan is the side-quest
Michael asked for before any real implementation, because it touches
the frame loop. Nothing here is built until he approves it.

### What to measure, and why these stages

CPU stages (performance.now() around existing blocks in animate();
no logic moves, only timestamps):

1. **Frame total + headroom** — wall time between animate() calls
   vs the 11.1ms budget at 90Hz (13.9ms at 72Hz). The only number
   that says whether we held refresh rate; everything else explains it.
2. **Room mapping** — processRoomMapping(): plane/mesh record
   upkeep. Usually near zero; spikes when geometry changes, and
   rebuildRoomModel() inside it can spike hard. Worth isolating so
   a geometry spike is never mistaken for a gameplay cost.
3. **Sim ticks** — the fixed-step loop (count + total ms). Scales
   with active raiders; the number to watch in late waves.
4. **Pose + instancing** — poseUnit/poseGold/beams/particles/
   bubbles + instanceMatrix uploads. Pure per-frame CPU that grows
   with unit count and particle load.
5. **Portal dioramas (CPU submit)** — syncPortalAttrs + the up-to-4
   render-target renders' CPU side. Pairs with the v2.1 diorama
   toggle: toggle off, this line and the GPU line should collapse.
6. **Main render submit** — renderer.render(scene, camera) CPU
   time. Submit only; the GPU may still be busy after it returns.
7. **HUD + debug UI** — canvas redraws (world HUD, log, menu).
   Guards against the tooling itself becoming the cost; log/menu
   redraws are already change-only, this proves it.
8. **Audio** — synth scheduling, expected ~0; included so "free"
   is measured, not assumed.
9. **Unaccounted** — frame total minus the stages above. If this
   grows, a stage is missing; keeps the table honest.

GPU stages (EXT_disjoint_timer_query_webgl2, if Quest Browser
exposes it; results arrive a few frames late, shown as such):

10. **GPU dioramas** — timer queries around the render-target
    passes, summed. The real diorama cost (768² × up to 4 + MSAA
    resolve), which CPU submit time understates.
11. **GPU main** — query around the main render. Passthrough
    compositing happens outside our queries and stays unmeasured;
    the line must say so.

Cheap counters alongside (renderer.info, already maintained):
draw calls, triangles, programs. Catches "cost went up because
draw calls doubled" without any timing.

### How to time without distorting

- Timestamps only; no allocations in the loop (preallocated
  Float64Array ring buffers, ~120 frames = ~1.3s at 90Hz).
- Show EMA (fast reaction) and window max/p95 (spikes are what
  drop frames; an average alone hides them).
- Redraw the metrics plate at 4Hz, not per frame; its own redraw
  cost lands in the HUD/debug line.
- Timer queries: small pool, never block waiting for a result,
  drop results flagged disjoint. If the extension is absent, GPU
  lines read "n/a" — no fallback fakery.
- Measuring only while the toggle is on; off = zero timestamps,
  so the tool never taxes the game it measures. (One branch per
  stage when off.)
- Known distortion: performance.now() resolution/coarsening, and
  CPU submit ≠ GPU completion. The plate labels CPU vs GPU so the
  two are never added together as if they were one timeline.

### Colors (proposed thresholds, 90Hz budget = 11.1ms)

Per-stage CPU lines (each stage should be a small slice):
green < 0.5ms · orange 0.5–2ms · red > 2ms.
Exceptions, because their honest scale differs:
- Frame total: green < 9ms · orange 9–11.1ms · red > 11.1ms
  (missed 90Hz; at 72Hz the red line moves to 13.9ms).
- GPU dioramas (sum): green < 1.5ms · orange 1.5–3ms · red > 3ms.
- GPU main: green < 5ms · orange 5–8ms · red > 8ms.
- Unaccounted: green < 1ms · orange 1–3ms · red > 3ms
  (red means "our stage list is lying", not "game is slow").
Color follows the EMA; a separate marker (e.g. ▲) when the window
max crosses into red, so spikes show without the line strobing.

### Risks / open questions for Michael

- Touches animate() in ~10 places. Mitigation: one small
  mark(stage) helper, timestamps behind the toggle, tests assert
  stage order/coverage; no behavior change when off.
- Does Quest Browser expose EXT_disjoint_timer_query_webgl2 in
  immersive-ar? Unknown until probed on headset; plan degrades to
  CPU-only + counters if not.
- 90Hz vs 72Hz: read the session refresh rate if exposed, else
  assume 90 and label it.
- Where do layout rebuilds / wave spawns (rare spikes) belong:
  room-mapping line with a spike marker, or their own line?
  Kit's lean: same line, spike marker shows it.
