# Dragon Hoard MR — Animations branch spec

Status: approved direction (Michael, 2026-12-27). Models pass built
2026-12-27 (gallery in `gallery/`, screenshots in `gallery/shots/`),
awaiting Michael's approval before animation/integration.
Michael's 2026-12-27 fixes applied: arms moved out of torsos with
contrasting sleeves, shield torso-parented (brute placement fixed),
cutpurse vest slabs replaced with strap+scarf, tabard drapes proud
of belt, gold is now a single shiny nugget (no coin underneath). This file lives in
`builds/animations/` while the work is a branch build; it merges to
the repo root (or into GAME_DESIGN.md) only if/when the work merges
to main. Based on main v3.0.

## Goal

Replace all current unit models and animations with production-grade
ones, created, animated, and tested by Kit. Complex, long-running,
parallel to mainline work. Ships as a rolling sub-deploy at
`builds/animations/index.html` + manifest entry (label e.g.
`v3.0-anim.1`); main is untouched until Michael decides to merge by
porting the diff and deleting the folder.

Process gates (Michael):

1. **Models first, all 4 types at once** (+ knight brute variant).
   Kit sends screenshots for review. No game integration needed for
   this review — gallery screenshots are enough.
2. Only after Michael approves the models: animate them, integrate,
   and make a branch build for headset testing.
3. Standard repo process otherwise (DEVELOPMENT.md): list changes
   before any push, wait for go-ahead, one push, link first,
   verification after. Visual/feel verdicts are Michael's on headset;
   offline checks are reported as offline checks.

## Art direction

- Clean, crisp, simple 3D. Style references: Rayman Raving Rabbids,
  Overwatch — for style, not complexity.
- Light-hearted, child-friendly, silly and playful throughout.
  Burning/death are gags, never nasty.
- Cartoon proportions approved: big head, big eyes (white + pupil),
  big hands/feet, exaggerated props. Expression lives in eyes, brows,
  and body language (knight face hidden by helm; dwarf/wizard mouths
  mostly under beards; cutpurse under a hood).
- Brighter refreshed palette, keeping each type's identity hue:
  green cutpurse, red/silver knight, blue/yellow wizard,
  orange/brown dwarf.
- Personalities to model/animate against: sneaky cutpurse, pompous
  knight, absent-minded wizard, gruff-but-cute dwarf.
- Size differences that look meaningful must be meaningful (existing
  design rule). Brute knight reads as tougher by size.
- No unit/blob shadows for now (removed v1.13; revisit only if
  performance headroom allows, as a comparison toggle).

## Scope

In:

- All 4 unit types + knight brute: models, props, carried gold,
  damage states, haste effects.
- Projectiles: flame spurt, fireball, impacts.
- Burning reactions and a new death treatment (below).
- Animation gallery (branch-only tooling): turntable, each type in
  posed stills / cycling states, for Kit's screenshot QA and
  Michael's on-demand inspection.
- Branch-only stress mode for performance approximation (below).

Out (for now):

- Dragon/controller model, portal diorama art, gold model redesign,
  new unit types (system should stay extensible for gryphon / shield
  wizard, but none are built).
- Audio implementation. Named animation events are defined in the
  spec/code so audio can hook in later (footfall, pickup, cast,
  throw, deposit, hit, death), but nothing is wired up yet.
- Gameplay/logic changes. Burning is visual-only: no burn-over-time,
  no panic behavior, no HP/timing changes. Existing non-death sim
  timings are a guide for animation, not a hard rule; any timing
  change that would alter gameplay feel gets flagged to Michael.

## Readability invariants (must survive the redesign)

- Knight shield clearly front-facing; blocking is directional.
- Wizard: yellow staff + blue orb, readable at distance.
- Dwarf visibly carries two coins; any carrier's gold is visible
  (overhead for non-dwarves, per current game).
- Eyes on all invaders (helm-front eyes for knights).
- Knight damage readable: armor darkens + shield cracks accumulate
  per point of damage.
- Type identity by silhouette + color at 10–24cm across a room.
- Models must not visually imply a larger/smaller hit target than
  the sim's abstract height/radius.
- Haste state readable in chaos (current: tight sparkles + 3
  orbiting motes; keep at least as readable).

## Animation requirements

- **Real-time, not frame-time** (Michael): animation phases advance
  by elapsed wall-clock/sim time, so motion speed is identical at
  72/90Hz and under FPS fluctuation. No per-frame increments.
  Locomotion phase is tied to actual ground speed (distance-based)
  to avoid foot-sliding across speed changes (carry, haste, flee).
- Not just "moving pieces": squash-and-stretch, bend, secondary
  motion (hood, plume, beard, hat brim, backpack, sack), anticipation
  and follow-through, clean state transitions/blends, facial
  expression changes where the face is visible.
- States to cover (from the sim): portal staging/emerge, seek,
  escape, flee, support, pickup, cast, throw (dwarf relay), stunned,
  launched, carrying (1 and 2 coins), hasted, hit reaction, burning
  reaction, death. Idle/staging behavior included; win celebration
  is a later TODO item, not this branch unless Michael asks.
- Death (approved direction): gold drops immediately (gameplay
  unchanged); unit does a short cartoon sequence — squash, spin,
  poof into smoke/stars, maybe a tiny ghost spiraling up — gone in
  ~0.7s, non-interactive, blocks neither shots nor pathing.
  End-screen "raiders vaporized" wording: leave for now.
- Burning (approved): playful visual reaction only — soot face,
  smoking hat/beard, hop-and-shake, stars. No logic change.

## Technique (Kit's call, approved in principle)

Hybrid, chosen to keep instancing + portal clipping + transitions:

- Sculpted, merged low-poly geometry per body segment (authored
  procedurally in code; not raw primitives, not licensed assets).
  Overlapping/hidden joints so segments read as one character.
- Per-segment instanced rendering across all units (as today), so
  draw calls stay bounded regardless of unit count.
- Vertex-shader deformation for squash-and-stretch, limb/cloth/
  beard/plume bend, and facial morphs, driven by per-instance
  animation parameters. This is what makes it not "moving pieces"
  without skeletal skinning.
- Alternatives considered and set aside unless pass one fails:
  true skeletal skinning (per-unit draw calls, custom portal-clip
  skinning) and baked vertex-animation textures (transition/blend
  rigidity, authoring pipeline). Pivot decision point is after the
  models review, before the animation phase.
- Everything generated procedurally at load, during the existing
  room-geometry loading wait. Single `index.html` inside
  `builds/animations/`; no external asset files unless complexity
  forces it — feature-build mechanics stay exactly as they are.
  No licensed materials anywhere; all geometry/materials original
  and freely usable. No file-size/load-time budget for now; runtime
  performance is the limiter.
- Per-unit variation only where easy: skin tone, palette jitter,
  beard/plume/accessory color swaps via instance color.

## Performance

- Target: hold **72Hz** on Quest 3 in the main game at worst case
  (48 active units, late-wave mix, projectiles/particles flying).
  90Hz is a bonus, not a requirement.
- Portal dioramas: default **off/black** in this branch initially.
  Diorama + portal-clip code stays intact and compatible so
  re-enabling later (with portal LOD) is a rendering problem, not a
  rewrite. Units emerge from / vanish into the black disc meanwhile.
  Main-game LOD: none initially; portal LOD revisited later.
- Budgets to design against (initial, revise with measurements):
  - Draw calls for all units combined: same order as today
    (~20 instanced slots), hard ceiling ~40.
  - Triangles per unit: models-pass hero tessellation measures
    13.7k–19.8k tris/unit — too much to ship as-is at 48 units.
    Game LODs must cut this hard (target LOD0 ≤ ~6k, LOD1 ≤ ~2k)
    via adaptive tessellation + merging; the real risks remain
    draw calls, per-frame CPU pose cost, and overdraw.
  - Per-frame CPU pose/animation cost: budgeted, measured in the
    stress mode; no allocations in the animation loop.
  - Transparent/overdraw-heavy effects (smoke, sparkles) pooled and
    count-capped, scaled by the existing adaptive quality levels.

### Performance approximation (how we estimate before headset truth)

Headset FPS is ground truth; everything else is an approximation and
is reported as such. Layers, cheapest first:

1. **Static accounting** (offline, every build): triangle counts per
   type, instanced slot/draw-call count, instance buffer sizes,
   shader program count. Reported with the models pass and each
   branch build. Catches budget blowouts before they ship.
2. **CPU pose cost** (offline): run the pose/animation update for
   56 units × N frames in Node against the real code path; report
   ms/frame. Quest CPU is slower than desktop, so treat as a
   relative regression metric with a conservative multiplier, not
   an absolute.
3. **Branch stress mode** (on headset): debug toggle that spawns
   ~48 units in a worst-case mix running locomotion + effects,
   dioramas off, FPS counter visible. Michael reads the number;
   Kit compares against the static accounting to calibrate the
   approximation. Variants: stress with dioramas on (later, for
   portal LOD work), stress with effects forced on.
4. **Frame metrics**: the placeholder/plan in IDEAS_TODO.md remains
   parked unless Michael approves implementing it; this branch does
   not depend on it.

## Open / later

- Portal diorama re-enable + LOD once main game is performant.
- Blob/contact shadows if headroom allows (comparison toggle).
- Audio hooks (events defined, implementation later).
- Merge criteria: models approved, animations approved on headset,
  72Hz held in stress mode, docs (GAME_DESIGN/CHANGELOG) updated in
  the same push as the port to main, `builds/animations/` deleted,
  test branch builds cleaned out per TODO.

## Build v3.5-anim.1 (2026-12-27, awaiting push approval)
Models approved by Michael. Branch build assembled from main v3.5:
per-joint merged InstancedMesh slots (59 draw calls, vertex colors),
LOD tessellation 6.0k-7.8k tris/unit, CPU joint posing, distance-based
gait, states: locomotion/idle/pickup/cast/throw/stunned/launched/carry,
knight shield front + damage darkening/cracks, wizard staff in hand
upright, burning hop-and-shake + soot, death squash/spin/poof 0.7s,
single shiny gold nugget (no coin), portal dioramas off/black,
?stress=1 spawns 48 units for FPS check. Headless load verified,
no page errors (file:// manifest fetch aside).

v3.6-anim.2: death = freeze final frame + candle flame + ash/dust disintegrate upward (no shrink); knight shields 28% wider; rebased on v3.6 controls. Michael: FPS fine on anim.1.

v3.8-anim.3: death v2 hands-up wiggle (staff/pickaxe raised), knight falls backward, quick black ash, localized part scatter falling + dust up, 3-layer 80% opaque churn flame following body; primary impact flames half-size 0.45s.

v3.8-anim.4: death crouch + straighter arms, black/brown ash, knockback eased + directional tumble (fwd/back/side from velocity), portal dioramas ON.

v3.8-anim.5: death 0.8s intense flame; stunned directional flop (hit dir plumbed, was always backward); wizard brace; impact flame smaller, none on portal shields; dioramas 512/no-MSAA half-rate for FPS.

v3.8-anim.6: directional death (all types fall away from hit), knight stun softer + smooth resume envelope, solid non-flicker flame taper, smaller impact flame.

v3.10-anim.7: roll sign fix (Rz+ tilts head to -X; side stumble/death/brace were mirrored).

v3.10-anim.8: ?debugdir=1 four-knight direction audit scene (kb +X,-X,+Z,-Z, facing +Z).

v3.10-anim.9: debugdir removed (directions confirmed correct in headset), death flame -30%.

v3.10-anim.10: death flame halved again (tip ~1.1x unit height), anchored to core body all types.

v3.10-anim.11: death flame width +60%, height +30% vs anim.10.

v3.10-anim.12: death flame width x3, height +20% vs anim.11.

v3.10-anim.13: flame depthTest off (body was occluding width changes), plateau envelope, width 0.95h height 1.30h.

v3.10-anim.14: death flame width halved (0.48h), depth test back on.

v3.10-anim.15: stencil portal prototype - forest/staging units in main scene masked by disc stencil, no RT/per-eye passes; renderer stencil:true required.

v3.10-anim.16: stencil masking OFF - forest renders normally in world, no occlusion (perf/look test).

v3.10-anim.17: forest clipped at portal plane (grass disc no longer spills into room).

v3.10-anim.18: stencil/no-occlusion experiment reverted; identical content to anim.14.
