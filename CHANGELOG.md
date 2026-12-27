# Dragon Hoard MR — Changelog

Newest first. Versions: minor bump every game commit, major bump only
when Michael says so, and a major bump resets the minor version to 0
(see DEVELOPMENT.md). Doc-only commits don't bump
the game version. Commit hashes are on `main` unless noted.

## v3.10 — 2026-12-27 6:24 PM ET

- Own fireball blast damps 85% of velocity toward the player
  (units + loose gold); hoard gold no longer scatters.

## v3.9 — 2026-12-27 6:04 PM ET

- Unit separation steering: soft push within per-unit radius
  (0.34 x height, conservative), active from emerge (incl. portal
  shield), not while staging in the diorama.

## v3.8 — 2026-12-27 4:17 PM ET

- Primary 9/s -> 7.5/s; flame cost 3 -> 4.13 so continuous fire
  net-drains the 100 breath pool over ~20s (regen 26/s).

## v3.7 — 2026-12-27 2:32 PM ET

- Primary rapid fire 6/s -> 9/s; fireball charge 3s -> 2s.

## v3.6 — 2026-12-27 2:19 PM ET

- Controls split: trigger = rapid flame (6/s while held);
  squeeze/grip = charged fireball, 1/4 size growing to full over
  3s, cost 20 growing to 40 drained during the hold. Preview and
  breath bar reflect growth/drain. Blast visual is a floor dome.

## v3.5 — 2026-12-27 2:05 PM ET

- Portal candidates hard-rejected unless both diameter endpoints
  lie on the wall segment (outer-corner overhang fix).

## v3.4 — 2026-12-27 1:55 PM ET

- Portal scoring prefers farther portals.
- Raiders return to the portal they came from (was nearest).

## v3.3 — 2026-12-27 1:45 PM ET

- A/X button in ready state rerolls portal positions (current
  spots treated as last game's for the distance penalty).

## v3.2 — 2026-12-27 1:40 PM ET

- Fix re-place loop: opportunistic layout re-placement relied on
  deterministic placement; random pool made every geometry rebuild
  re-place portals mid-game. Only hard invalidity re-places now.
- Removed far-left/right portal preference; side walls can win.

## v3.1 — 2026-12-27 1:29 PM ET

- Portal placement variety: quality pool (clear candidates within
  0.6 of best score) picked at random; restart re-places portals
  with soft penalty near previous spots.

## v3.0 — 2026-12-27 12:26 PM ET

- Major milestone: monotonic multi-part room model (v2.9–v2.10),
  loading/ready flow + unified wall panel (v2.13–v2.17),
  branch-build hosting (v2.18). Audit pass: dead loading-plate/
  end-panel code removed, docs aligned (design/development/TODO),
  picker + panel-state test guards added (32 checks).

## v2.18 — 2026-12-27 12:14 PM ET

- Branch-build hosting core: builds/manifest.json + "Builds"
  button on main menu (hidden when manifest missing/empty, so
  branch builds under builds/<branch>/ show no button). Picker
  replaces menu content; selecting navigates to sub-URL.

## v2.17 — 2026-12-27 12:04 PM ET

- End score split into two lines (gold kept / raiders vaporized);
  fitCanvasText auto-shrinks font until line fits frame width.

## v2.16 — 2026-12-27 11:59 AM ET

- Wall panel canvas 512x256 -> 512x340 with respaced states;
  end-game summary text + prompt fit with buffer (was cut off).

## v2.15 — 2026-12-27 11:53 AM ET

- Unified wall panel: loading (provisional float until placement,
  wall unknown), ready (game UI + "Pull the trigger to begin"
  under it), playing, and end summary all on the wall HUD.
  Floating loading plate and separate end panel retired.

## v2.14 — 2026-12-27 11:38 AM ET

- Loading/ready plate restyled to match intro/end panels (dark
  brown, gold border, Georgia title), proper bottom padding.
- Ready -> trigger start no longer resets gold (pile stays as
  loaded). End-game trigger returns to the ready prompt (gold/
  portals reloaded, look around, trigger begins) for consistency.
- Workflow: build + docs in one push/one approval prompt; verify
  after (DEVELOPMENT.md).

## v2.13 — 2026-12-27 11:25 AM ET (ebd2ab7)

- Loading screen: head-locked "Loading…" plate with spinner while
  room geometry collects; gold pile + portals load in at
  placement, then "Press trigger to start" (new ready mode)
  instead of auto-starting.
- Stray gold during loading fixed: all pieces init stacked at the
  origin and showed as one piece; gold hidden until placement.
- Object debug labels moved from Room geometry toggle to Game
  objects toggle (room geometry on by default was too crowded).

## v2.12 — 2026-12-27 11:15 AM ET (fcdde25)

- Revert of v2.11 (small-on-top merge guard + Reset room model):
  headset test showed desk body no longer merging (missing
  collisions) and reset-as-toggle was awkward. Back to exact
  v2.10 behavior; Michael will delete the monitor in Space Setup
  as workaround for the monitor/desk merge.

## v2.11 — 2026-12-27 11:06 AM ET (fa51981)

- Small-on-top merge guard: centroid containment no longer merges
  when the smaller footprint is <25% of the larger's area and
  labels differ (monitor on desk becomes its own entity with its
  own height instead of making the desk monitor-tall).
- Debug > Reset room model: momentary action clearing
  records/entities/walls and re-running loading gate + placement
  inside the XR session (page reload would end XR).

## v2.10 — 2026-12-27 10:46 AM ET (3b5e5ca)

- Tall furniture fix (Michael's 2.04m shelf/storage unit was
  missing): mesh/plane top caps raised 1.9/1.6m -> 2.45m, and
  planeKind now treats furniture labels (table/desk/couch/sofa/
  chair/bed/shelf/storage/cabinet/wardrobe/dresser/bookshelf) as
  furniture at any height instead of classifying a >2.0m top
  plane as ceiling.
- Entity debug label height NaN fixed (entities store top/bottom,
  label read maxY/minY).

## v2.9 — 2026-12-27 10:18 AM ET (c231f14)

- Monotonic multi-part entity merge: furniture entities persist
  for the session and only gain parts/completeness; records
  disappearing from the plane/mesh stream never remove geometry.
  Entities hold multiple footprint parts with per-part heights
  (mesh body + plane top; wrongly-merged neighbors keep exact
  geometry, no union hull). Matching: centroid containment
  (+0.10m), overlap >0.35, centroid <0.35m + label compatibility,
  top<->body (area ratio 0.4-1.6, height within 0.20m). Growth
  guard rejects parts >2x entity area +1m2. Parts capped at 8.
  Wall segments monotonic union. Placement gate: min 2.5s
  (Meta's documented stream population window) + counts stable
  300ms, 6s timeout, trigger skips.
- Debug labels per entity (active room only; other rooms'
  labels filtered), red labels only for filtered/misclassified
  records. Yellow prisms drawn per part.

## v2.8 — 2026-12-27 9:13 AM ET (f287a3c)

- Debug object labels: every furniture-ish mesh/plane record gets
  a floating label — Quest label + source, bounding-box size in
  cm, and obstacle-derivation verdict (COLLIDER green; FILTERED
  with reason / DEDUPED / kind in red). v2.7 did not fix missing
  colliders (blue top surface, no yellow box); this makes the
  failing step visible in-headset.
- Portal candidates sample only active-room walls (midpoint inside
  the player's floor outline or within 0.35m); other rooms' walls
  no longer sampled/shown.

## v2.7 — 2026-12-27 3:23 AM ET (28daae3)

- Startup sequencing refactor (Michael's overnight brief: missing
  collisions + no yellow collider over some room objects, varying
  per load; Space Setup data is static, reload to edit).
  Root cause found: room-model rebuild was throttled with no
  trailing edge — a furniture record arriving within 200ms of the
  last rebuild, followed by quiet geometry, was never derived
  into the obstacle model (black occluder present, collider and
  collisions missing). Fixes:
  - Trailing-edge rebuild: record changes set room.modelDirty;
    rebuild runs <=200ms after the last change, never dropped.
  - flushRoomModel() before placement: placement never reads a
    stale floor/wall/obstacle model.
  - Placement waits for the record stream to finish (model clean
    + plane/mesh counts stable 300ms, 6s timeout, trigger skips)
    instead of a fixed quiet delay.
  - Mesh/plane pose drift (translation or rotation) recomputes
    baked world AABB/footprint/polygon; previously only overlay
    matrices were re-glued, leaving colliders at first-sight pose.
  - Log panel: obstacle derivation audit (records -> candidates,
    filtered, deduped, accepted, dirty flag).

## v2.6 — 2026-12-27 2:48 AM ET (e68390d)

- Revert of v2.5: geometry-settle wait removed, back to v2.4
  placement timing. Michael's headset test: candidate verdicts
  still flipped immediately (settle timing was not the cause)
  and the wait created other issues.

## v2.5 — 2026-12-27 2:45 AM ET (b47d2e4)

- Placement waits for geometry to settle: layout (hoard/portals)
  is placed only after plane/mesh changes have been quiet for
  1s (8s timeout; trigger still skips). Placing against a
  still-streaming room made portal candidate verdicts flip
  green/orange across reloads; furniture is critical to
  placement. Log panel shows last-geometry-change age and
  placement time; room note records settle time + collider count.

## v2.4 — 2026-12-27 2:33 AM ET (1dc5635)

- Debug > Portal candidates toggle (default off): every portal
  candidate sampled at placement (7cm along floor edges + wall
  segments, both portals) stored with its outcome and drawn as
  colored dots at dome-center height — green clear, orange
  furniture-blocked, grey rejected by a hard test, white chosen
  (raised). Log panel counts each outcome. Snapshot of the
  placement decision, not live geometry.

## v2.3 — 2026-12-27 2:11 AM ET (89eb7c2)

- Furniture colliders are footprint polygons instead of AABBs.
  AABBs were axis-aligned to the local-floor reference space,
  whose yaw follows head orientation at session start, so
  colliders inflated/rotated vs the furniture unless the player
  started facing a wall squarely (yellow-box bug, Michael).
  Mesh obstacles: convex hull of projected sampled vertices.
  Plane obstacles: the polygon as drawn in Space Setup. All
  consumers rewired to polygon math: point-in-obstacle, collision
  push-out (nearest-edge outward normal), steering avoidance,
  flame/guide ray vs footprint prism, ground height, hoard
  tabletop (footprint area + interior spot), debug draw (yellow
  footprint prism). AABB retained only for broad-phase rejection.
  Size filters moved from width/depth to footprint area/diameter;
  dedupe by centroid containment + overlap. 21 offline checks.

## v2.2 — 2026-12-27 1:43 AM ET (cf02f6e)

Headset feedback on v2.1 (Y toggles debug; diorama toggle works).

- Menu hover feedback: small white ring where the controller ray
  intersects the menu, hovered row highlighted — aiming at rows
  blind was too hard.
- Menu, build-label (version) plate and frame-metrics window are
  20% larger, text included (DOM and MR twins; canvas resolution
  scaled to match).
- Fixed: White mesh toggle did nothing and Room geometry
  controlled the white mesh. Cause: overlays were routed by
  semantic label === "global mesh", which is not the label Quest
  reports. Classification now uses normalized label ("global"
  anywhere) or, for unlabeled/other meshes, a room-spanning AABB
  (≥2.2×2.2×1.6m). Same classification drives the no-occlude rule,
  collider exclusion and the no-floor fallback. White mesh overlay
  is drawn white (was blue); the log panel identifies it by label
  and size for ground truth.

## v2.1 — 2026-12-27 1:02 AM ET (8b3db84)

Debug tooling refinement; no gameplay changes.

- Debug toggle moved from squeeze (too easy to hit by accident) to
  the top face button: B (right controller) / Y (left), polled
  edge-triggered. Point-at-button + trigger and the D key still work.
- Debug toggle menu on the right, under the FPS counter, visible
  only in debug mode (DOM in 2D; head-locked canvas twin in MR,
  point at a row + trigger). Two sections:
  - Game: Portal dioramas (default on). Off = flat black portal
    discs (v1 look) and no diorama render-target passes, to measure
    their FPS cost. Rendering only; logic/crossing untouched,
    crossing-clip attributes and gold counters still update. The
    effect persists after exiting debug mode.
  - Debug: Log panel (off), Game objects — portal/hoard/center/
    center→player/player markers (off), White mesh (off), Room
    geometry — floor/walls/doors/objects (on), Frame metrics (off).
- Frame metrics is a placeholder window (ten green/orange/red
  lines, drawn once, measures nothing), under the log panel when
  shown, in its spot when not. Real design: plan in IDEAS_TODO.md.
- Overlay groups split per toggle (room geometry / game objects /
  white mesh / object meshes) so each toggle is a visibility flag.
- Offline regression tests added: `tests/debug-menu.test.js`
  (menu layout/hit mapping, defaults, wiring guards).
- Fixed stale debug label: expected hoard is 30% center→player,
  not 40%.

## v2.0 — 2026-12-27 12:44 AM ET (29a8c2d)

- Stable milestone reference point. This is the v1.14 build
  relabeled v2.0 on `main`; no gameplay changes.
- Versioning rule clarified in DEVELOPMENT.md: a major bump resets
  the minor version to 0, so new changes after this are v2.1, v2.2,
  … — not v1.15 or v2.15.

## v1.14 — 2026-12-27 12:18 AM ET (fa82922; tagged v2 milestone, relabeled v2.0)

- Framed gold counter plaque above each portal showing how much
  gold that portal has collected.
- Dome alpha/brightness raised halfway back toward the original
  (between pre-v1.9 and the v1.9 cut).

## v1.13 — 2026-12-27 12:09 AM ET (a435e75; includes v1.12 prep)

- Diorama render targets 640x640/no-MSAA -> 768x768/2x MSAA
  against shimmer at the seam.
- Extra flowers/tufts right by the portal entrance; scatter now
  starts at the threshold.
- No unit shadows anywhere.
- Shared gold targeting: when every piece is claimed, raiders
  race for a claimed piece instead of bouncing back out; when a
  piece is picked up, everyone targeting it re-evaluates at once.

## v1.11 — 2026-12-26 11:54 PM ET (5fb2587)

- Solid-white raiders in the portal: diorama clones captured
  instanceColor=null at startup (created lazily by first
  setColorAt), so units rendered with bare white material color;
  gold was fine because its color is in the material. Clone
  instance colors now re-sync every diorama render.
- Trees removed (not noticeable through the low window); fog
  removed entirely. More flowers (90) plus grass tufts (150),
  scattered on the green only, never on the dirt path. Raiders
  spawn deeper (~0.66-0.88m) and empty-handed turnaround is
  deeper; path extended to match.

## v1.10 — 2026-12-26 11:46 PM ET (3650dc8)

- Whitish raiders inside the portal: the disc is opaque (no
  transparent layer); the wash was forest fog starting 1.6m from
  the virtual eye camera, i.e. right at the portal. Fog now starts
  0.85m beyond the disc, so staging raiders keep their colors.
- Portal placement audit: furniture probes now include the dome
  center strip; furniture blocking the player's sightline to the
  center counts as blocked (clear tier shifts along the wall);
  diameter ends tested strict at their actual position; interior
  fallback penalizes furniture-blocked/occluded spots.

## v1.9 — 2026-12-26 11:37 PM ET (2911c6a)

- Both portal domes/outlines now the same blue (cyan/violet remain
  debug-only beacon colors). Dome alpha roughly halved and additive
  brightness cut so it no longer blows out the forest rendering;
  ground ring and outline emissive softened to match.

## v1.8 — 2026-12-26 11:31 PM ET (177a7a1)

- Fix solid-green portal discs: while XR is presenting, three.js
  `renderer.render()` replaces the passed camera with the XR eye
  cameras, so diorama render targets were rendering the forest
  from the player's head in room coordinates. Diorama renders now
  run with `renderer.xr.enabled = false` (same as CubeCamera),
  restored after. Head-forward for the behind-head skip now comes
  from the eye camera.

## v1.7 — 2026-12-26 11:24 PM ET (603070a)

- Portal dioramas: each portal semicircle is now a stereo window
  into a still forest (same diorama both portals, no tints).
  Raiders spawn/stage in the forest, cross seamlessly (clipped at
  the portal plane, no boundary graphics), deposit stolen gold on
  a tight per-portal pile made of the gold pieces themselves, and
  head back out — unlimited trips, HP retained, empty-handed
  fleers recycle too. No shooting into their world.
- Wave carryover: a wave ends when its spawn queue empties
  (banner + breath refill); survivors keep raiding into the next
  wave. Victory = final queue empty and every raider dead.
- Ported fresh onto main from the parked `portal-diorama` branch
  idea (branch code treated as a hint); stereo per-eye renders
  (640x640, behind-head portals skipped, half-rate at lowest
  quality level) instead of the branch's mono texture.

## v1.6 — 2026-12-26 10:39 PM ET (161433b)

- Haste readability: sparkles tightened to the body; 3 bright motes
  now orbit the buffed unit.
- Knight armor shows damage: helm/body darken per point lost, dark
  crack slashes accumulate on the shield (up to 3). Subtle by design.
- All invaders have eyes (knights: on the helm front).
- Portal placement: furniture-unblocked candidates form a hard top
  tier — the portal shifts along walls until clear; previous
  best-score placement remains the fallback if all candidates are
  blocked. (Quarter-circle corner-cut domes considered, rejected as
  riskier geometry surgery.)

## v1.5 — 2026-12-26 10:18 PM ET (ee67e5b)

- Tiny cutpurse variant removed (was 12% at 6.7–8.1cm, same stats,
  read as confusing). All cutpurses normal size; slight per-unit
  height jitter retained for all types.
- Big knight brutes (15%, 19.4–23.5cm) now functionally distinct:
  +2 HP (5 total), 20% slower carrying or not.
- Wizard staff body recolored brown → uniform yellow; blue orb kept.
- Speed-buff sparkles on the buffed unit doubled (~14/s → ~28/s,
  longer-lived, brighter); cast-complete burst 12 → 20.

## v1.4 — 2026-12-26 10:07 PM ET (5dfc4de)

- Global white mesh no longer occludes. Labeled/all object meshes and
  wall/furniture-top planes still occlude. Global mesh kept for debug
  overlay + no-floor-plane fallback. Placement/pathing/collision
  unchanged.

## v1.3 — 2026-12-26 10:00 PM ET (96fd242)

- Portals 10% bigger (dome radius 0.2475m → 0.27225m).
- Death fade reverted to original instant vaporize; Michael to
  rethink death presentation.
- FPS counter always visible upper-right (2D + head-locked MR twin).
- Build label always visible upper-left: version + ET timestamp.
  Versioning rule established here.

## Post-v1 six updates — 2026-12-26 (d48f32f, pre-version-label)

1. Units 10% smaller (speeds unchanged).
2. Gold at 30% of center→player, minimum 2ft from player, else room
   center (was 40%, no minimum).
3. MR end-of-game summary panel mid-room facing the player.
4. Portals 50% smaller (dome radius 0.495m → 0.2475m); escape trigger
   radius kept, so escaping no harder.
5. Normal projectiles: crisp mini-fireballs instead of fuzzy glow.
6. Longer death fade with sparkles. (Reverted in v1.3.)

## v1 — 2026-12-26 (8eaf119, milestone branch `v1`)

Placement finally trustworthy in the problem room ("much better"):
placement outline = the floor plane containing the player, everywhere
(the Quest can hand over multiple rooms' geometry; coins/portals had
been placed against the other room). Through-wall debug beacons for
portals and hoard; panel portal diagnostics.

## Pre-v1 placement fixes — 2026-12-26 (on main-from-v0)

- abc3fea: room center from the player's floor plane (was computed
  from a possibly-stale/other-room outline); stale outlines cleared;
  re-place if the stored center leaves the floor; debug distinguishes
  floor fill vs placement outline.
- 9f7c4e0: hoard actually implemented as center-based (v0 never had
  the rule — it was player+facing×distance with an unvalidated
  tabletop snap); debug center/line/expected-hoard visuals drawn from
  the stored placement snapshot.
- 96da575: main reset to v0 content (+ design doc) for a stable base.

## v0 — 2026-12-26 (1a9614c, milestone branch `v0`)

First build Michael called "great" (room one). Quest 3 WebXR MR via
GitHub Pages top-level URL. Failed in a second room — the placement
saga above is the fix path. Parked experiments from this era:
`option1-mesh-steering` (raw-mesh steering, ~10fps in room two),
`portal-diorama` (forest portal windows; superseded by v1.7).
