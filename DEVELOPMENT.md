# Dragon Hoard MR — Development & Working Agreements

How Michael and Kit work on this game. Binding unless Michael changes
them. Design lives in GAME_DESIGN.md, history in CHANGELOG.md.

## Process rules (Michael, 2026-12-26)

- Stability first. Quality over speed. Take time, audit carefully.
- Tell Michael what you are about to do before doing it. No silent
  actions. Information questions get answers, not execution.
- No deploy without Michael's explicit approval of the specific build.
- Before any commit/push permission request, first send Michael a
  message listing what changed and what is in the build, and wait for
  his go-ahead; only then trigger the push (and its permission card).
  Exception: doc-only changes don't need permission — just make them,
  push, and report what changed. No version bump for doc-only commits.
- **One push, one prompt (Michael, 2026-12-27):** a build and its
  doc sync go in a SINGLE push-files call (one approval card) —
  never a second push just to record the commit hash in docs.
  Changelog entries therefore don't carry their own commit hash.
  Reply that it's pushed as soon as the push lands — link first,
  so Michael can test immediately; verification (live hash etc.)
  runs in the background after the reply and is reported when it
  finishes, flagging immediately if it fails. Never hold the
  reply for verification.
- At every major version cut, audit docs/code alignment and check
  IDEAS_TODO.md for items to remove (done/stale) or add.
- One change at a time where practical; Michael may explicitly batch.
- If a change hits snags, stop and ask Michael for advice — don't
  plow through it. Same when he asks for an audit/report: report
  first, change nothing until he directs it.
- Experiment-branch code is a hint, not authoritative: port features
  fresh onto main in one commit with docs written at the same time;
  don't merge stale branches.
- Never regress world-locked behavior.
- Two failed fixes on the same issue → stop and reassess.
- Michael flips the GitHub Pages source branch himself for
  rollback. Work on `main`; branch builds sub-deploy under
  `builds/<branch>/` + manifest (v2.18, see GAME_DESIGN.md).
- MR only: no developer accounts, no sideloading, no VR fallback.
- Docs and code stay in sync, always: a change isn't done until
  GAME_DESIGN.md / CHANGELOG.md (and README/DEVELOPMENT if affected)
  match the shipped game. If a doc and the code disagree, treat it
  as a bug and fix whichever is wrong.

## The build-request ritual

Michael's standing instructions with each change batch, verbatim in
spirit: take your time; update the design doc (and changelog) with
what's changing and anything new; test the changes; think about
edge cases and raise them; if a change is not going well, don't do
it — report back instead; when ready, say how it went and ask to
push/deploy a new version.

## Versioning

- Minor bump with every game commit (v2.0 → v2.1 → v2.2 → …);
  major bump only when Michael says so.
- **A major bump resets the minor version to 0.** The major-bump
  build itself is v<major>.0 — e.g. v1.14 became **v2.0**, the
  stable reference point for that milestone — and subsequent game
  commits continue from there (v2.1, v2.2, …). Never continue the
  old minor sequence after a major bump (v1.14 → v2.0 → v2.1…;
  never v1.15). (Clarified by Michael, 2026-12-27.)
- Build label upper-left shows version + build timestamp in Eastern
  Time. FPS counter upper-right. Both always visible, 2D and MR.
- Doc-only commits don't bump the game version (the label describes
  the game build; Michael confirmed 2026-12-26).

## Testing & verification

- No fix claims verified only against simulated rooms. For placement
  issues, capture Michael's actual room geometry (debug capture) and
  reproduce offline before claiming a fix.
- Offline tests (syntax, extracted-logic, static checks) are reported
  as exactly that — never as headset verification. Visual/feel changes
  need Michael's headset verdict.
- `tests/debug-menu.test.js` (node, no deps) guards the debug menu
  layout/hit mapping, toggle defaults and wiring invariants. Run it
  after touching debug UI, toggles, or the diorama render path; add
  a check when a new toggle or invariant lands.
- After pushing, reply with the cache-busted test link
  (`?v=<short-sha>`) immediately; verify the live GitHub Pages file
  hash in the background and report when done (see one-push rule).

## Deploy mechanics

- Repo VolatileZ/dragon-hoard-mr (public, Michael-approved); Pages
  serves `main`. Push `index.html` + docs via the GitHub connector
  (`push-files`), which triggers Michael's write-approval card.
- Verify current main head before pushing; account for any
  intervening commit.
- Local source: `~/workspace/dragon-host/repo` on Kit's machine;
  design doc mirrored at `~/workspace/projects/dragon-hoard-mr/`.

## Sessions & context

- If the conversation context is getting too large or contradictory
  (stale claims, repeated corrections, compaction losing the thread),
  Kit should suggest starting a fresh session rather than pushing on
  with polluted context. The repo docs are the handoff: a new session
  reads GAME_DESIGN.md + DEVELOPMENT.md + CHANGELOG.md +
  IDEAS_TODO.md and is current.
  Suggesting is Kit's job; deciding is Michael's.
