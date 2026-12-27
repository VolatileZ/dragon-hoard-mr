# Dragon Hoard MR — Ideas / TODO parking lot

Not committed. Michael picks what gets built; Kit doesn't start
anything here unasked. Created 2026-12-27 at the v2 milestone
(v1.14). Current game state: GAME_DESIGN.md. History: CHANGELOG.md.

## Open design questions / known gaps

- Death presentation rethink (Michael's call; longer fade experiment
  was reverted in v1.3, deaths are instant vaporize for now).
- Mesh-as-truth steering + verticality (parked branch
  `option1-mesh-steering`, ~10fps in room two; needs perf work and
  ground-truth verification before any merge).
- Scorch/ash marks and burning deaths.
- Other-room furniture colliders not filtered (known gap; their
  coordinates normally don't overlap the active room).
- Next build numbering after the v2 milestone: v1.15 or v2.1?
  (Build label was v1.14 when tagged v2.)

## Michael's list (2026-12-27)

- Fireball graphics (after-FX, enemy dying).
- New unit types: shield-providing wizard, flying gryphon, …
- Fix: your own gold pile getting blown away by your own secondary
  fire (fireball blast scattering hoard gold).
- Verticality (climbing, jumping down, cat tube as terrain, flying
  units interacting with furniture heights).
- More levels (beyond the current 6 waves).
- Unit overview UI (roster/encyclopedia of invader types).
- Enemy win celebrations (raiders celebrate when the hoard is empty).
- Ability to push coins with primary fire (flame nudges loose gold).
- Other weapons (beyond flame spurt + charged fireball).
