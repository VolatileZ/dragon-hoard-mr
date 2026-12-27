# Dragon Hoard MR — Design & State

Last updated: 2026-12-26 (night, v1.5 prepared, awaiting Michael's push approval; read this first in any new thread)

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
- Sizes mostly 4–7in, rare 8–9in knight brutes (units 10%
  smaller than v1; speeds unchanged); normally 15–25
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
- `v1` — 8eaf119, tagged 2026-12-26 after Michael retested in the
  problem room: "much better", walls factored in, white mesh ignored
  for placement/collision. Branch, not a git tag (same as v0).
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
  Fix deployed as 8eaf119 after pre-push summary + go-ahead;
  placement outline = player's active floor plane everywhere
  (compute + rebuild), through-wall debug beacons for portals
  (cyan/violet) and actual hoard (yellow), panel portal coords /
  distance / in-green.
  Michael retested 8eaf119: "much better" → tagged v1 (above).
  Focus remains main only, driven by his feedback. The da03f2f convergence build (world moved
  with head) and 61d0399 audited build are history, not deployed.
- `option1-mesh-steering` — raw-mesh collision/placement/steering + FPS meter,
  no verticality. Deployed once: broken in room two at ~10fps. Parked.
- `portal-diorama` — forest portal windows, per-portal gold piles, unit
  recycling. Preview black-portal bug fixed; Michael's retest pending.

## Michael's reported issues (acceptance criteria, his words/paraphrase)

1. Portals spawned outside room / in closet / at an angle on furniture.
   Must be in bounds, on a wall, correctly oriented.
2. Hoard outside room. Must be inside, between room center and player
   (debug white ball showed correct spot; actual hoard differed).
   Current rule (2026-12-26 night): 30% of center->player, at least
   2ft from the player, else default to the room center.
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
  center + 30% toward player (2ft minimum from player, else center;
  was 40% in the 9f7c4e0–8eaf119 builds), actual pile = expected
  unless a table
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
  colliders. Object meshes contribute bounding-box colliders only.
  White/global mesh is ignored for placement, pathing and collision
  decisions and, since v1.4, does not occlude either (debug overlay
  + AABB fallback only). Labeled object meshes still occlude
  (depth-only, raiders hidden behind real furniture) and are one
  source of furniture bounding boxes; wall/furniture-top plane
  polygons also occlude. Michael directed this split 2026-12-26.
- The headset may hand the page geometry from multiple scanned rooms
  (Space Setup keeps up to 15; WebXR exposes no room ID / active-room
  flag). Filter by player containment: center AND placement outline
  come from the floor plane containing the player. Furniture colliders
  from other rooms are not yet filtered (coordinates normally don't
  overlap the active room; known gap, same bug class).
- Portal placement: floor outline + hard wall segments only (walls-only).
- Debug: squeeze or Room debug button toggles; FPS meter always visible;
  geometry capture (debug on → Capture / C / double-squeeze) dumps JSON.

## Future features discussed (not committed)

- Portal dioramas (branch exists): shared still forest, independent gold
  piles, returned units deposit and head back out, no shooting in.
- Mesh as source of truth + steering (Option 1 branch): beeline + probe
  rays; verticality later (climb/jump, cat tube loop as terrain).
- Scorch/ash marks and burning deaths (post-v0 attempts; not on main,
  not re-requested).

## Post-v1 updates (pushed 2026-12-26 night as d48f32f, live verified)

Michael requested, Kit implemented on top of v1, pushed after his
go-ahead, live Pages hash verified:

1. Units 10% smaller (heights, special scout/brute ranges, collision
   radii; speeds unchanged).
2. Gold at 30% of center->player, minimum 2ft (0.6096m) from player,
   else room center. Table/nudge resolution also respects the 2ft
   minimum unless the expected spot is already the center default.
   Edge case: 30% spot is 0.7x center-distance from the player, so if
   the player stands within ~0.87m of the center, gold defaults to
   the center (which may itself be within 2ft — specified default).
3. MR end-of-game summary panel: same title/score/text as the DOM end
   card, mid-room at the room center facing the player (pushed out to
   0.9m if the player stands near the center), "pull trigger to
   defend again", 1.5s restart guard against accidental instant
   restart. Hidden on start/menu/XR exit.
4. Portals 50% smaller: dome radius 0.495m -> 0.2475m; staging,
   exit, mouth-probe and wall-clear offsets scaled with it. Escape
   trigger radius kept at 0.18m (now a larger fraction of the dome,
   so escaping is no harder). Units (~0.10-0.15m) still fit staging.
5. Normal projectiles are crisp mini-fireballs: solid pale core,
   animated shader shell, two tight trailing flame cones, small faint
   glow; oriented along travel; shorter/tighter ember trail. Hit
   radius unchanged (0.036 pad), charged fireball unchanged.
6. Deaths faded in place over ~1.15s (shrink/sink/slump + sparkles).
   REVERTED in v1.3 at Michael's request — he wants to rethink death
   presentation and compare against the original instant vaporize.

Offline verification: JS syntax check; extracted-logic tests for
two-room center/30%/center-default, 30% spot, blocked-nudge 2ft
minimum, tabletop pile.

## v1.3 (2026-12-26 10:00 PM ET, pushed as 96fd242, live verified)

1. Portals 10% bigger than d48f32f: dome radius 0.2475m -> 0.27225m
   (still ~45% smaller than v1's 0.495m); staging, exit, mouth-probe,
   snap/wall-clear/route offsets and debug beacon scaled x1.1.
   Escape trigger radius unchanged at 0.18m.
2. Death fade reverted to the original v1 instant vaporize (gold
   drop, flame+smoke burst, immediate deactivation). All dying-state
   code removed; Michael to rethink death presentation.
3. FPS counter always visible upper-right (menu and gameplay): DOM
   plate in 2D, head-locked twin in XR. Replaces the old in-HUD fps
   readout (which also showed raider count; the counter is fps only).
4. Build label always visible upper-left, below the Room debug
   button: "v1.3 · 2026-12-26 10:00 PM ET" (DOM + head-locked XR
   twin). Debug panel shifted down in both so it cannot cover it.

Versioning (Michael, 2026-12-26): bump the minor version with every
commit; bump the major version only when he says so. Each build's
label carries its build timestamp in Eastern Time.

## v1.4 (2026-12-26 10:07 PM ET, pushed as 5dfc4de, live verified)

- Global white mesh no longer occludes: detected meshes labeled
  "global mesh" get no depth-only occluder. Labeled object meshes
  (and any non-global object mesh) still occlude; wall/furniture-top
  plane occluders unchanged. Global mesh still feeds the debug
  overlay and the no-floor-plane AABB fallback. Placement, pathing
  and collision unchanged. Expected effect: raiders/gold visible
  through geometry only the global mesh covered; slight GPU saving.

## v1.5 (prepared 2026-12-26 10:18 PM ET, NOT yet pushed)

Batch of Michael's tweaks after testing v1.3/v1.4:

1. Tiny cutpurse variant removed (was 12% at 6.7-8.1cm, same stats,
   read as confusing). All cutpurses now normal size 9.5-11.3cm;
   slight per-unit height jitter retained for all types.
2. Big knight brutes (15%, 19.4-23.5cm) are now functionally
   distinct: +2 HP (5 total) and 20% slower, carrying or not.
   Size now signals toughness.
3. Wizard staff body recolored brown -> uniform yellow (0xf2c94c,
   same as belt/trim); blue orb unchanged.
4. Speed-buff (haste) sparkles on the buffed unit doubled
   (~14/s -> ~28/s, longer-lived, brighter mix) and the cast-complete
   burst enlarged 12 -> 20, so a buffed raider reads at a glance.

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
- Versioning: minor bump every commit, major bump only when Michael
  says so; build label (upper-left) shows version + ET timestamp.
