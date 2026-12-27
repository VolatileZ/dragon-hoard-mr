# Dragon Hoard MR — Design & State

Last updated: 2026-12-26 (late evening, main reset to v0 + hoard 40% fix; read this first in any new thread)

## The game

Quest 3 WebXR mixed-reality shooting gallery. The player is a dragon defending
~30 individual gold pieces in their real room from small fantasy invaders
(knights, wizards, cutpurses, dwarves) who emerge from two shielded portal
domes (far-left / far-right, anti-spawn-camp), steal gold, and carry it back
to a portal to escape. Invaders do not attack the player. Dropped gold stays
in play.

- One trigger: tap = near-instant flame spurt; hold ~500ms = fireball arc
  preview, release launches arcing AoE fireball that pushes survivors.
  Fireball must land on the same spot flame would have hit.
- Projectiles originate from the controller ("holding a dragon").
- Generous shared breath pool; dynamic collision stuns.
- Sizes mostly 5–8in, rare 3–4in scouts, 10–12in brutes; normally 15–25
  active, up to ~50 peak (proposed numbers, not explicitly confirmed).

## Delivery

- Muse published Space links embed the game in an iframe without
  `xr-spatial-tracking`, so MR cannot start there. Muse app on Quest also
  lacks `immersive-ar`. MR only works top-level.
- Live build: GitHub Pages, https://volatilez.github.io/dragon-hoard-mr/
  (repo VolatileZ/dragon-hoard-mr, public — approved by Michael for this game).
  Pages serves the branch selected in repo Settings → Pages (currently main).
  After switching branches, wait for deploy, reload, add `?v=N` if cached.
- No developer accounts, no sideloading, no VR fallback (Michael, firm).

## Branches

- `v0` — milestone Michael called "great" in room one (commit 1a9614c).
  Branch, not a git tag (connector has no tag tool).
- `main` — reset to v0 content at 96da575 (plus this doc), then one
  change on top: hoard placed at 40% of center->player with debug
  visuals (cyan center, white center->player line, white sphere at
  expected hoard). Michael then reported the cyan center outside the
  green floor fill: center had been computed from layout.floorPoly
  (which can be a global-mesh AABB rectangle, a stale outline, or a
  pre-floor pose fallback), not from the rendered floor plane(s).
  Fixed: center from the floor plane containing the player (else
  largest), stale outlines cleared, layout re-placed if refined
  geometry leaves the stored center outside the green; lime outline
  = placement floor outline, green fill = floor plane(s).
  Next report: center correct, coins missing, portals nowhere —
  coins/portals still used other room outline (largest floor plane)
  while center used player's plane; reproduced offline (expected
  spot in current room, pile resolved to other room's center).
  Fix prepared, awaiting Michael's go-ahead per process rule:
  placement outline = player's active floor plane everywhere
  (compute + rebuild), through-wall debug beacons for portals
  (cyan/violet) and actual hoard (yellow), panel portal coords /
  distance / in-green.
  Michael testing; focus is main-from-v0 only,
  driven by his feedback. The da03f2f convergence build (world moved
  with head) and 61d0399 audited build are history, not deployed.
- `option1-mesh-steering` — raw-mesh collision/placement/steering + FPS meter,
  no verticality. Deployed once: broken in room two at ~10fps. Parked.
- `portal-diorama` — forest portal windows, per-portal gold piles, unit
  recycling. Preview black-portal bug fixed; Michael's retest pending.

## Michael's reported issues (acceptance criteria, his words/paraphrase)

1. Portals spawned outside room / in closet / at an angle on furniture.
   Must be in bounds, on a wall, correctly oriented.
2. Hoard outside room. Must be inside, at 40% from room center toward
   player (debug white ball showed correct spot; actual hoard differed).
3. Log said player outside room while debug center/line were correct —
   debug info and used info must not diverge.
4. World objects moving with head movement — never acceptable.
5. Portal logic must not use white-mesh/mesh-collider checks — walls only.
6. White mesh not shown in debug; surfaces labeled by type, portal-allowed
   surfaces explicitly marked (PORTAL OK / no).
7. Log only when debug enabled; no origin display; starting UI unobstructed.
8. Emergency fallback must be verified inside, never outside.

## Confirmed facts (from Michael's headset)

- v0 worked in room one; failed in room two even after rescan/restart.
- Debug geometry (walls/closet outline) looked correct while portals were
  wrong; EMERGENCY logs: no candidate found for each portal.
- Room center + center→player debug line correct; hoard still outside.
- Audited build 61d0399: world locked, placement still broken.
- Convergence build da03f2f: world moves with head again.
- Option 1 mesh build: ~10fps in room two.
- Portal diorama preview: portal interior black (fixed, unretested).

## Root causes actually established

- Furniture box faces classified as walls → every portal candidate vetoed
  in furnished room two (reproduced headlessly: 1,034 tested, 0 accepted).
- Hoard was player+facing×distance, not center-based; tabletop snap had
  no inside/wall check. Fixed on main-from-v0: center = floor-outline
  area centroid (pulled inside if concave), expected hoard =
  center + 40% toward player, actual pile = expected unless a table
  is right there (validated inside/no-wall) or it is blocked (nearest
  clear inside spot, no wall crossing). Debug draws the stored
  placement snapshot, never live values.
- Debug used live pose; placement used stale captured pose → divergence.
- Re-placement from live pose on geometry rebuilds → world moves with head.
- Layout placed on partial geometry/unsettled pose, correction window
  closed, frozen anchor prevented recovery.
- Floor outline spans closet; closet front (door/other label) not a hard
  occluder → closet portals passed as legitimate.

## Hypotheses NOT yet verified in-headset

- Exact label/orientation values Quest gives for Michael's rooms.
- Whether convergence lock timing feels right / fixes placement.
- Mesh build 10fps cause (index rebuilds vs query cost vs bad room data).
- Diorama mono-interior acceptability, FPS cost.

## Geometry model (current main line)

- Planes do gameplay work: floor outline, wall segments, furniture
  colliders. Object meshes contribute bounding-box colliders only;
  global white mesh is display-only (now hidden in debug).
- Portal placement: floor outline + hard wall segments only (walls-only).
- Debug: squeeze or Room debug button toggles; FPS meter always visible;
  geometry capture (debug on → Capture / C / double-squeeze) dumps JSON.

## Future features discussed (not committed)

- Portal dioramas (branch exists): shared still forest, independent gold
  piles, returned units deposit and head back out, no shooting in.
- Mesh as source of truth + steering (Option 1 branch): beeline + probe
  rays; verticality later (climb/jump, cat tube loop as terrain).
- Post-v0 changes Michael may or may not want: 10% smaller world, half-size
  portals, scorch/ash marks, burning deaths, MR end panel, hoard at 40%.

## Process rules (Michael, 2026-12-26 — binding)

- Stability first. Quality over speed. Take time, audit carefully.
- No deploys without Michael's explicit approval of the specific build.
- Tell Michael what you are about to do before doing it. No silent actions.
- No fix claims verified only against simulated rooms. Capture Michael's
  actual room geometry and reproduce offline before shipping placement fixes.
- One change at a time. Do not regress world-locked, ever.
- Michael flips Pages source branch himself; no subfolder deploys on main.
- Before any commit/push permission request, first send Michael a
  message listing what changed and what is in the build, and wait for
  his go-ahead; only then trigger the push (and its permission card).
