# Dragon Hoard MR — Design (current state)

Last updated: 2026-12-27 (v3.6: split controls —
trigger rapid flame, squeeze charged fireball). This file describes the game as it
currently is. History lives in CHANGELOG.md; how we work on it lives in
DEVELOPMENT.md. Read this first in any new thread.

## The game

Quest 3 WebXR mixed-reality shooting gallery. The player is a dragon
defending 30 individual gold pieces in their real room from small fantasy
invaders who emerge from two shielded portal domes, steal gold, and carry
it back to a portal to escape. Invaders never attack the player; the
pressure is purely theft. Dropped gold stays in play where it fell. A gold piece is drawn as
a faceted nugget on a flat coin disc (same pair in the hoard,
carried, dropped, and in portal piles; purely cosmetic).
Targeting: each piece has one primary claimant, but claims are
shared when needed — if every piece is claimed, raiders race for a
claimed piece rather than bouncing back out empty-handed, and when
a piece is picked up everyone targeting it re-evaluates at once
(v1.13; exclusive claims caused the turn-back-around bug).

- **Win:** final wave's queue empty and every raider dead, with at
  least one coin kept. Raiders recycle through the portals without
  limit and retain HP, so waves carry over: a wave ends when its
  spawn queue empties (banner + breath refill), and survivors keep
  raiding into the next wave. If you don't kill the last raider, it
  can steal everything.
  **Lose:** all 30 coins carried through the portals.
- **One trigger:** tap = near-instant flame spurt; hold ~500ms =
  fireball arc preview, release launches an arcing AoE fireball that
  damages and pushes survivors. The fireball must land on the same spot
  the flame would have hit.
- Projectiles originate from the controller ("holding a dragon").
- Shared breath pool (100; flame 3, fireball 20, regen 26/s) — generous
  by design, pacing rather than a hard limiter.
- Deaths are an instant vaporize (gold drop + flame/smoke burst).
  Death presentation is an open design question Michael wants to
  rethink; a fade experiment was reverted (see CHANGELOG v1.3).

## Invaders

All heights have slight per-unit jitter (±~10%). Size differences that
look meaningful must be meaningful — that is a design rule, learned
from the removed tiny-cutpurse variant.

| Type | Height | HP | Role |
|---|---|---|---|
| Cutpurse (green) | ~10cm | 1 | Fast basic thief. |
| Knight | ~15cm | 3 | Shield blocks flame head-on; flank or fireball. Armor darkens and shield cracks accumulate per point of damage. |
| Knight brute (15% of knights) | 19–24cm | 5 | +2 HP, 20% slower. Size signals toughness. |
| Wizard | ~14cm | 2 | Support: hastes allies (+55% speed, 3.6s; tight sparkles + 3 bright motes orbiting the buffed unit + beam); levitates gold out personally if nobody to buff. Yellow staff, blue orb. |
| Dwarf | ~11cm | 2 | Hauler: carries 2 coins (slower when loaded), prefers dropped gold, relay-throws coins to teammates. |

All invaders have eyes (knights: dots on the helm front). Waves: 6 total, composition escalates (cutpurses from wave 1, knights
2+, dwarves 3+, wizards 4+, surge at 5–6). Active cap rises 18 → 48.
Spawn director favors the portal the player isn't covering and
sometimes splits groups across both. A 30s stall failsafe sends
stragglers fleeing so a wave can never soft-lock.

## Portals and hoard placement

- Two portal domes (radius 0.272m) on walls (far-left/right
  preference removed v3.2; separation + quality pool spread them),
  whole footprint inside the
  room. Placement shifts along walls until the dome/exit is clear of
  furniture — an unblocked candidate always beats a blocked one; the
  old best-score placement is only the fallback if every candidate is
  blocked. Variety (v3.1): clear candidates within 0.6 score of
  the best form a quality pool, picked uniformly at random (always,
  including first game); restart re-places portals with a soft
  distance penalty near last game's spots. Sightlines: wall
  crossing is a hard test, furniture occlusion counts as blocked;
  no head-facing LoS check (world-locked by design). The dome
  interior is shielded: raiders inside can't be shot;
  carriers must cross the dome to the wall face to escape.
- Portal dioramas (v1.7): each portal semicircle is a window into a
  small, completely still grass-clearing diorama (same diorama reused for
  both portals; no per-portal tints — cyan/violet remain debug-only
  labels). Both portal domes/outlines are the same blue, kept light
  and fairly transparent so the dome doesn't blow out the clearing
  (alpha halfway between original and the v1.9 cut). A framed
  counter plaque above each portal shows gold collected there.
  No trees, no fog (both removed v1.11: trees weren't noticeable
  through the low window; fog washed raiders white). The clearing
  is grass, a dirt path, bushes, rocks, flowers and grass tufts
  on the green only, never on the path, with extra density right
  by the entrance. No unit shadows anywhere. Rendered in stereo: per portal and per eye from a virtual
  camera at that eye's pose, sampled projectively by the disc, so
  parallax and binocular depth are real. Raiders spawn in the
  clearing (~0.7-0.9m deep), visible staging through the window,
  walk out, raid,
  return, deposit on that portal's tight gold pile by the portal
  edge (the gold pieces themselves, growing per coin; no mound or
  other graphic; piles independent per portal), then head back out
  — unlimited trips, HP retained, empty-handed fleers recycle too.
  Crossing slices seamlessly at the portal plane (per-instance clip
  attributes; no boundary graphics). No shooting into their world:
  clearing-side/crossing raiders are unreachable by flame, blast and
  fireball. Perf: 768x768 targets with 2x MSAA (640/no-MSAA shimmered),
  portals behind the head skipped,
  half-rate dioramas at the lowest quality level. Diorama renders
  Stereo is a hard requirement (Michael: "that's the whole magic
  of MR/VR"); mono was rejected. Why render-to-texture instead of
  building the clearing in the room: the passthrough wall isn't
  rendered geometry to occlude with (in-world forest would leak
  without a stencil mask), one diorama with two orientations and
  independent pile/unit state is natural in texture space, and cost
  is bounded/isolated from collision and raycasts. Stencil-masked
  in-world is the fallback if per-eye texture selection ever fails
  on the headset. Diorama renders
  must run with `renderer.xr.enabled = false`: while presenting,
  three.js `render()` substitutes the XR eye cameras for the
  passed camera, which rendered the clearing from the player's head
  (solid green disc, v1.7 bug).
- Hoard: 30% of the way from room center toward the player, at least
  2ft from the player, else the room center. If a suitable table/desk
  top is right at that spot the pile goes on it; if blocked, nearest
  clear inside spot reachable without crossing a wall. Edge case:
  player within ~0.87m of center → gold defaults to center even if
  that's inside 2ft (specified default, not yet revisited).

## Room geometry: what the Quest gives us, and what we use it for

The session requests `local-floor`, `plane-detection` and
`mesh-detection` as required features, with a fallback ladder (planes
required → all optional → floor only → bare) because optional features
can be silently dropped, and requesting unused features (anchors,
depth-sensing, bounded-floor) makes Quest Browser reject the request.

Two kinds of geometry arrive per frame:

**Detected planes** — flat polygons with a semantic label and
orientation. This is what gameplay runs on:
- `floor` planes → the placement outline, room center, hoard spot.
- `wall` / `door` / `window` planes (and unlabeled verticals) → wall
  segments: portal placement, line-of-sight/wall-crossing checks.
- Horizontal planes at furniture height → furniture surface boxes:
  colliders, tabletop hoard, gold landing, occlusion.
- `ceiling` → recognized, unused for gameplay.
- Labels can be missing; classification falls back to orientation and
  height (horizontal low = floor, high = ceiling, mid = furniture).

**Detected meshes** — triangle meshes with a semantic label:
- **Global mesh** ("white mesh"): one mesh of the whole room. Ignored
  for placement, pathing and collision; since v1.4 it does not occlude
  either. Kept only for the debug overlay and as a no-floor-plane
  bounding-box fallback.
- **Object meshes** (table, couch, desk, …): contribute footprint-
  polygon colliders (convex hull of projected sampled vertices;
  furniture planes contribute their polygon as drawn) and depth-only
  occlusion, so raiders are hidden behind real furniture. Until
  v2.3 colliders were AABBs in reference-space axes, whose yaw
  follows head orientation at session start — start facing a corner
  and every collider inflated/rotated vs the furniture (Michael's
  yellow-box bug). Gameplay queries the footprint polygon (point,
  push-out, segment, ray-vs-prism); raw triangles are touched only
  once at geometry rebuild. An object that exists only in the
  global mesh (no label, no furniture plane) gets no collider —
  known gap.

**Monotonic entity merge (v2.9):** WebXR plane/mesh detection is a
live perception stream, not a static dump — records appear, merge,
split and relabel based on gaze/tracking, and there is no static
scene-query API on the web (native MRUK only). So furniture records
merge into persistent multi-part entities that only grow: top plane
+ body mesh become parts of one entity (each part keeps its own
footprint + top; identity errors are cosmetic, geometry stays
exact), never deleted on disappearance, growth-guarded, walls
unioned. Tall furniture (shelf/storage to 2.45m) is furniture by
label, not ceiling by height (v2.10). Known gaps: steering and
tabletop-hoard use the largest part; floor outline not yet
monotonic; small-on-top objects (monitor on desk) merge into the
host entity — workaround is deleting the monitor in Space Setup
(the v2.11 area-ratio guard broke desk merging and was reverted).

**Multiple rooms:** Space Setup persists up to 15 scanned rooms and may
hand the page geometry from more than the active one. WebXR exposes no
room ID or active-room flag, so everything placement-related filters by
player containment: the active floor plane is the one containing the
player, and room center + placement outline both come from it. Known
gap: furniture colliders from other rooms are not yet filtered (their
coordinates normally don't overlap the active room).

**Invariants** (each bought with a real bug; do not regress):
- World-locked always: placed things never move with head movement;
  re-placement uses the stored placement snapshot, never live pose.
- Debug visuals draw the same stored values placement used — debug and
  reality must not diverge.
- Portal placement uses floor outline + hard wall segments only.
  Furniture faces are not walls and must not veto candidates.
- Any emergency/fallback placement is verified inside the room first.
- The page retains no geometry across restarts; stale geometry is a
  within-session problem, other-room geometry is a Quest-side fact.

## UI and debug

- Always visible: FPS counter (upper-right), build label
  "vX.Y · timestamp ET" (upper-left, below Room debug button). DOM
  plates in 2D, head-locked twins in MR.
- Unified wall panel in MR (v2.15): one panel mounted on the wall
  in front of the player carries every state — loading (spinner
  while geometry collects; floats provisionally until placement,
  wall unknown), ready (game UI + "Pull the trigger to begin"
  under it; gold/portals already loaded, look around first),
  playing (wave/gold/breath), and end summary (score two lines,
  auto-fit text; trigger returns to ready, not straight into a
  restart). Placement waits for the geometry stream to settle
  (min 2.5s, counts stable 300ms, 6s timeout, trigger skips).
- Room debug (upper-left button, D key, or the top face button —
  B on the right controller, Y on the left; squeeze was removed in
  v2.1, too easy to hit by accident): transparent labeled geometry
  overlays (green = floor planes, lime = placement outline, orange =
  walls, cyan = room center, white sphere = expected hoard, white
  line = center→player, through-wall beacons for portals/hoard).
  Geometry capture dumps JSON for offline repro. Starting UI stays
  unobstructed.
- Debug toggle menu (v2.1, right side under the FPS counter, only
  visible in debug mode; DOM in 2D, head-locked canvas twin in MR,
  point at a row + trigger): two sections.
  - **Game** — features toggled to measure their FPS cost; the
    effect persists after exiting debug mode. Currently only
    *Portal dioramas* (default on): off swaps each portal disc to
    flat black (v1 look) and skips all diorama render-target
    passes. Rendering only — game logic, spawning, recycling and
    crossing are untouched, and the crossing-clip attributes still
    sync (the main scene reads them). Gold counters still update.
  - **Debug** — what debug mode displays, hidden with it:
    *Log panel* (diagnostics panel, default off), *Game objects*
    (portal/hoard/center/player markers + per-object labels:
    Quest label, source, bbox cm, COLLIDER/FILTERED verdict,
    active room only; default off — labels moved here v2.13 so
    Room geometry stays uncluttered), *Portal
    candidates* (every candidate sampled at placement, colored by
    outcome: green clear, orange furniture-blocked, grey rejected
    by a hard test, white chosen; default off), *White mesh* (global-mesh overlay, drawn white,
    default off), *Room geometry* (floor/walls/doors/objects
    overlays, default on), *Frame metrics* (default off;
    placeholder window with ten green/orange/red lines, not
    measuring anything yet — it sits under the log panel when the
    log is shown, in its spot when not; real implementation is a
    plan in IDEAS_TODO.md).
  Entering debug therefore shows room geometry + menu only.
  A white hover ring marks where the controller ray intersects
  the menu and the hovered row highlights (v2.2; aiming blind was
  too hard). Menu, build-label and metrics plates are 20% larger
  than v2.1, text included.
- White-mesh identification does not trust the semantic label
  alone (v2.2 fix: on Michael's Quest the label is not exactly
  "global mesh", so v2.1 routed its overlay into the object-mesh
  group and the Room geometry toggle controlled it). A mesh is
  the white mesh if its normalized label contains "global", or
  it is unlabeled/other and its AABB spans the room (≥2.2m wide,
  ≥2.2m deep, ≥1.6m tall). The log panel names the identified
  white mesh (label + size) for ground truth.

## Delivery

- Live: GitHub Pages, https://volatilez.github.io/dragon-hoard-mr/
  (repo VolatileZ/dragon-hoard-mr, public with Michael's approval;
  Pages serves the branch chosen in Settings → Pages, currently main).
- MR only works top-level: Muse published Space links embed the game
  in an iframe without `xr-spatial-tracking`, and the Muse app on
  Quest lacks `immersive-ar`. No developer accounts, no sideloading,
  no VR fallback (Michael, firm).
- Single self-contained `index.html`; audio is synthesized, no assets.
  A 2D mode exists for desktop/phone preview and testing.
- Branch-build hosting (v2.18): `builds/<branch>/index.html` rolling
  builds + `builds/manifest.json`; main menu "Builds" button opens a
  picker (hidden when manifest missing/empty, so branch builds show
  no button — their relative fetch 404s). Sub-deploy commits touch
  only `builds/<branch>/` + manifest. Main snapshots skipped
  (Michael, 2026-12-27). Test builds: test-size-small/big.

## Branches

- `main` — the game. All work happens here, driven by Michael's
  headset feedback. Currently v3.6 (v2.0 = the stable milestone
  reference point, 29a8c2d; a major bump resets the minor version
  to 0 — see DEVELOPMENT.md).
- `v0` (1a9614c), `v1` (8eaf119), `v2` (3a77b6e = v1.14 + doc sync,
  the pre-relabel snapshot of what is now v2.0 on main)
  — milestone rollback points. Branches,
  not git tags (the GitHub connector has no tag tool). Michael flips
  the Pages source branch himself if a rollback is ever needed.
- `option1-mesh-steering` — raw-mesh collision/placement/steering.
  Parked: broken in room two at ~10fps.
- `portal-diorama` — original mono experiment off v0. Superseded by
  the v1.7 stereo port on main (branch code was a hint, not merged).

## Future ideas

See IDEAS_TODO.md (parking lot; nothing there is committed).
