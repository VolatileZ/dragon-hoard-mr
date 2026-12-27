/* Offline regression tests for the debug tooling (v2.1).
   Run: node tests/debug-menu.test.js
   No dependencies. These are static + extracted-logic tests: they
   prove the menu layout/hit mapping and guard the invariants that
   are easy to regress silently. They do NOT prove headset behavior
   (B/Y mapping, plate placement, FPS) — that needs Michael's Quest. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
let passed = 0;
/* vm-realm objects fail deepStrictEqual on prototypes; compare as JSON */
function eqJson(actual, expected, msg) {
  assert.strictEqual(JSON.stringify(actual), JSON.stringify(expected), msg);
}
function check(name, fn) {
  fn();
  passed++;
  console.log("ok - " + name);
}

/* ---- syntax: every inline script compiles ---- */
check("inline scripts compile", () => {
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => m[1]).filter((s) => s.trim().length);
  assert(scripts.length >= 1, "no inline script found");
  for (const s of scripts) new vm.Script(s);
});

/* ---- extracted logic: menu layout + hit mapping ---- */
const layoutBlock = html.split("/* DEBUG_MENU_LAYOUT_START")[1]
  .replace(/^[\s\S]*?\*\//, "")   // drop the rest of the marker comment
  .split("/* DEBUG_MENU_LAYOUT_END */")[0];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(layoutBlock, ctx);

check("menu has Game section then Debug section, in order", () => {
  const items = ctx.DEBUG_MENU_ITEMS.map(
    (i) => i.type === "section" ? "[" + i.label + "]" : i.key);
  eqJson(items, [
    "[Game]", "dioramas",
    "[Debug]", "log", "gameObjects", "portalCandidates", "whiteMesh",
    "roomGeometry",
    "frameMetrics",
  ]);
});

check("menu height matches its items", () => {
  const expected = ctx.DEBUG_MENU_PAD * 2 +
    2 * ctx.DEBUG_MENU_SECTION_H + 7 * ctx.DEBUG_MENU_ROW_H;
  assert.strictEqual(ctx.DEBUG_MENU_H, expected);
});

check("debugMenuItemAt maps each row center to that row", () => {
  let y = ctx.DEBUG_MENU_PAD;
  for (const item of ctx.DEBUG_MENU_ITEMS) {
    const h = item.type === "section" ? ctx.DEBUG_MENU_SECTION_H
                                      : ctx.DEBUG_MENU_ROW_H;
    const hit = ctx.debugMenuItemAt((y + h / 2) / ctx.DEBUG_MENU_H);
    assert.strictEqual(hit, item, "center of " + (item.key || item.label));
    y += h;
  }
  assert.strictEqual(ctx.debugMenuItemAt(0), null, "top padding");
  assert.strictEqual(ctx.debugMenuItemAt(1), null, "bottom padding");
  assert.strictEqual(ctx.debugMenuItemAt(-0.5), null, "above menu");
  assert.strictEqual(ctx.debugMenuItemAt(1.5), null, "below menu");
});

/* ---- toggle defaults ---- */
check("dbgOpt defaults: dioramas + room geometry on, rest off", () => {
  const m = html.match(/var dbgOpt = (\{[\s\S]*?\n\});/);
  assert(m, "dbgOpt literal not found");
  const dbgOpt = vm.runInNewContext("(" + m[1] + ")");
  eqJson(dbgOpt, {
    dioramas: true, log: false, gameObjects: false,
    portalCandidates: false, whiteMesh: false, roomGeometry: true,
    frameMetrics: false,
  });
  // every menu toggle has a default, and vice versa
  eqJson(
    Object.keys(dbgOpt).sort(),
    ctx.DEBUG_TOGGLES.map((t) => t.key).sort());
});

/* ---- static guards on the risky wiring ---- */
check("squeeze charges fireball (v3.6), B/Y (buttons[5]) toggles debug", () => {
  assert(html.includes('addEventListener("squeezestart"'),
    "squeezestart charge listener missing");
  assert(html.includes("gp.buttons[5]"), "top-button poll missing");
  assert(html.includes("pollDebugTopButton();"),
    "top-button poll not called from the frame loop");
});

check("diorama toggle: flat disc swap + render passes skipped", () => {
  assert(html.includes("portal.discFlatMat = portal.disc.material"),
    "flat black disc material not retained");
  assert(html.includes("dbgOpt.dioramas ? portal.discMat"),
    "disc material swap missing");
  const fn = html.split("function renderPortalDioramas() {")[1]
    .split("\n}\n")[0];
  const syncAt = fn.indexOf("syncPortalAttrs();");
  const offAt = fn.indexOf("if (!dbgOpt.dioramas)");
  const renderAt = fn.indexOf("renderer.render(dioramaScene");
  assert(syncAt >= 0 && offAt > syncAt,
    "crossing-clip attrs must sync even when dioramas are off");
  assert(renderAt > offAt,
    "diorama render must be behind the toggle-off early return");
  assert(fn.includes("drawPortalCounter(portals[0], pileCounts[0])"),
    "gold counters must keep updating when dioramas are off");
});

check("overlay groups split by toggle", () => {
  for (const g of ["debugStaticGroup", "debugGameGroup", "debugPlaneGroup",
                   "debugObjectMeshGroup", "debugWhiteMeshGroup"]) {
    assert(html.includes("var " + g + " = new THREE.Group()"), g + " missing");
  }
  assert(!html.includes("debugMeshGroup"),
    "old combined mesh group is back (white/object would toggle together)");
  assert(html.includes("rec.isWhiteMesh ? debugWhiteMeshGroup"),
    "white mesh overlay not routed to its own group");
  assert(!html.includes('"global mesh"'),
    "exact-label white-mesh check is back (v2.1 bug: Quest label differs)");
  assert(html.includes("debugWhiteMeshGroup.visible = dbgOpt.whiteMesh"));
  assert(html.includes("debugGameGroup.visible = dbgOpt.gameObjects"));
  assert(html.includes("debugPlaneGroup.visible = dbgOpt.roomGeometry"));
  // portal/hoard/center/player markers live in the game group
  assert(html.includes("debugGameGroup.add(debugTube(layout.portals[pi].x"),
    "portal beacon not in game-object group");
  assert(html.includes("debugGameGroup.add(debugTube(rc.x"),
    "center->player line not in game-object group");
  assert(html.includes("debugStaticGroup.add(debugBoxOverlay"),
    "collider boxes should stay room geometry");
});

check("log + menu + metrics visibility follow debug mode and toggles", () => {
  assert(html.includes('id="debugMenu"') && html.includes('id="frameMetrics"'));
  assert(html.includes("debugPanelMesh.visible = inXR && debugOn && dbgOpt.log"));
  assert(html.includes("debugMenuMesh.visible = inXR && debugOn"));
  assert(html.includes(
    "frameMetricsMesh.visible = inXR && debugOn && dbgOpt.frameMetrics"));
  assert(html.includes("if (!dbgOpt.log) return;"),
    "log redraw must be skipped while the log toggle is off");
});

check("frame metrics is a 10-line, 3-color placeholder (no measuring)", () => {
  const m = html.match(/var FRAME_METRIC_PLACEHOLDERS = (\[[\s\S]*?\n\]);/);
  assert(m, "placeholder table not found");
  const rows = vm.runInNewContext(m[1]);
  assert.strictEqual(rows.length, 10);
  eqJson(
    [...new Set(rows.map((r) => r[1]))].sort(),
    ["fmGreen", "fmOrange", "fmRed"]);
  assert(html.includes("placeholder — not measuring"));
});

/* ---- extracted logic: white-mesh classification (v2.2 fix) ---- */
const classifyBlock = html.split("/* WHITE_MESH_CLASSIFY_START")[1]
  .replace(/^[\s\S]*?\*\//, "")
  .split("/* WHITE_MESH_CLASSIFY_END */")[0];
const cctx = {};
vm.createContext(cctx);
vm.runInContext(classifyBlock, cctx);
const box = (w, d, h) => ({ minX: 0, maxX: w, minZ: 0, maxZ: d,
                            minY: 0, maxY: h });

check("isWhiteMesh: label variants classify as white mesh", () => {
  for (const label of ["global mesh", "global_mesh", "Global Mesh",
                       "global", " global-mesh "]) {
    assert.strictEqual(cctx.isWhiteMesh(label, box(1, 1, 1)), true, label);
  }
});

check("isWhiteMesh: unlabeled room-spanning mesh is the white mesh", () => {
  for (const label of ["", "other", "mesh", "unknown", null]) {
    assert.strictEqual(cctx.isWhiteMesh(label, box(4, 3.5, 2.6)), true,
      String(label));
  }
});

check("isWhiteMesh: furniture never classifies as white mesh", () => {
  // labeled objects, whatever their size
  assert.strictEqual(cctx.isWhiteMesh("couch", box(4, 3.5, 2.6)), false);
  assert.strictEqual(cctx.isWhiteMesh("table", box(4, 3.5, 2.6)), false);
  // unlabeled but not room-spanning in all three dimensions
  assert.strictEqual(cctx.isWhiteMesh("", box(2.4, 1.0, 0.9)), false, "couch-sized");
  assert.strictEqual(cctx.isWhiteMesh("other", box(2.4, 0.6, 2.2)), false, "wardrobe");
  assert.strictEqual(cctx.isWhiteMesh("", box(3, 3, 1.0)), false, "low platform");
  assert.strictEqual(cctx.isWhiteMesh("", null), false, "no AABB");
});

check("menu hover ring + row highlight wired", () => {
  assert(html.includes("debugMenuHoverMesh"), "hover ring missing");
  assert(html.includes("updateDebugMenuHover();"),
    "hover update not called from the frame loop");
  assert(html.includes("item.key === debugMenuHoverKey"),
    "hovered row highlight missing");
});

check("menu / version / metrics plates scaled +20%", () => {
  assert(html.includes("var DEBUG_MENU_PLANE_W = 0.408"));
  assert(html.includes("PlaneGeometry(0.504, 0.072)"), "build plate");
  assert(html.includes("PlaneGeometry(0.816, 0.408)"), "metrics plate");
});

/* ---- extracted logic: footprint-polygon obstacles (v2.3) ---- */
const polyBlock = html.slice(html.indexOf("function pointInPoly("),
                             html.indexOf("/* ---- wall segments"));
const pctx = { clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)) };
vm.createContext(pctx);
vm.runInContext(polyBlock, pctx);
// a 2.0 x 0.9 couch rotated 40 degrees: the old AABB would claim
// the phantom corners; the footprint must not
const couchPts = (() => {
  const a = 40 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-1, -0.45], [1, -0.45], [1, 0.45], [-1, 0.45]]
    .map(([x, z]) => ({ x: x * c - z * s, z: x * s + z * c }));
})();
const couch = { pts: couchPts, top: 0.9, bottom: 0,
  minX: -1.1, maxX: 1.1, minZ: -1.1, maxZ: 1.1 };

check("convexHullXZ: hull of a rotated rectangle + interior points", () => {
  const pts = couchPts.concat([{ x: 0, z: 0 }, { x: 0.2, z: -0.1 }]);
  const hull = pctx.convexHullXZ(pts);
  assert.strictEqual(hull.length, 4);
  const area = Math.abs(pctx.polySignedArea(hull));
  assert(Math.abs(area - 1.8) < 0.01, "area " + area);
});

check("obstacleContains: phantom AABB corner is not furniture", () => {
  assert.strictEqual(pctx.obstacleContains(couch, 0, 0, 0), true);
  // inside the old AABB, outside the rotated couch
  assert.strictEqual(pctx.obstacleContains(couch, -1.05, 1.05, 0), false);
  assert.strictEqual(pctx.obstacleContains(couch, 1.05, -1.05, 0), false);
  // margin still expands the footprint
  assert.strictEqual(pctx.obstacleContains(couch, -1.05, 1.05, 1.1), true);
});

check("obstaclePushOut: inside point exits through nearest edge", () => {
  const pushed = pctx.obstaclePushOut(couch, 0, 0, 0.1);
  assert(pushed, "no push");
  assert.strictEqual(pctx.obstacleContains(couch, pushed.x, pushed.z, 0),
    false, "still inside after push");
  const d = pctx.polyEdgeDist(pushed.x, pushed.z, couchPts).d;
  assert(Math.abs(d - 0.1) < 0.02, "push distance " + d);
  assert.strictEqual(pctx.obstaclePushOut(couch, 3, 3, 0.1), null);
});

check("rayObstacleT: hits rotated prism, misses phantom corner", () => {
  const t = pctx.rayObstacleT({ x: -3, y: 0.5, z: 0 },
    { x: 1, y: 0, z: 0 }, couch, 0);
  assert(t !== null && t > 1.5 && t < 2.5, "hit t=" + t);
  const miss = pctx.rayObstacleT({ x: -3, y: 0.5, z: 1.05 },
    { x: 1, y: 0, z: 0 }, couch, 0);
  assert.strictEqual(miss, null, "phantom corner ray hit");
  const over = pctx.rayObstacleT({ x: -3, y: 1.5, z: 0 },
    { x: 1, y: 0, z: 0 }, couch, 0);
  assert.strictEqual(over, null, "ray over the top hit");
});

check("obstacle consumers use footprint, not AABB slab", () => {
  assert(html.includes("obstacleContains(o, x, z, margin)"));
  assert(html.includes("obstaclePushOut(o, obj.x, obj.z, radius)"));
  assert(html.includes("rayObstacleT(origin, dir, layout.obstacles[i]"));
  assert(!html.includes("slab test XZ"), "old AABB slab ray test remains");
});

check("portal candidates recorded with outcomes for debug toggle", () => {
  assert(html.includes("portalCandidateDebug.push(candRec)"));
  assert(html.includes('candRec.status = blocked === 0 ? "clear" : "blocked"'));
  assert(html.includes('pick.rec.status = "chosen"'));
  assert(html.includes("debugPortalCandGroup.visible = dbgOpt.portalCandidates"));
});

check("room model rebuild is trailing-edge, never drops a change", () => {
  assert(html.includes("room.modelDirty = true;"));
  assert(html.includes("if (room.modelDirty && now - room.lastRebuildMs > 200)"));
  assert(!html.includes("if (changed && now - room.lastRebuildMs > 200)"),
    "old drop-prone throttle is back");
  assert(html.includes("function flushRoomModel()"));
  assert(html.includes("flushRoomModel();   // placement reads"));
});

check("placement waits for record stream to finish, not a fixed delay", () => {
  assert(html.includes("var streamSettled = !room.modelDirty &&"));
  assert(html.includes("geomCountStableSinceMs > 300"));
  assert(html.includes("var settleTimeout = waitedMs > 6000;"));
});

check("mesh/plane pose drift recomputes baked world geometry", () => {
  assert(html.includes("meshPoseMoved"));
  assert(html.includes("rec.poseMatrix = Array.prototype.slice.call(mm);"));
  assert(html.includes("rec.poseMatrix = Array.prototype.slice.call(pm);"));
});

check("object debug labels show label, cm size, derivation verdict", () => {
  assert(html.includes("function debugObjectLabel(lines, ok)"));
  assert(html.includes("addObjectDebugLabels();"));
  assert(html.includes('rec.derivation = "COLLIDER"'));
  assert(html.includes('"COLLIDER (merged)"'));
  assert(html.includes('"FILTERED " + obstacleRejectReason'));
});

check("portal candidates only sample active-room walls", () => {
  assert(html.includes("polyEdgeDist(mx, mz, layout.floorPoly).d > 0.35"));
});

check("monotonic multi-part entity merge (v2.9)", () => {
  assert(html.includes("room.entities"));
  assert(html.includes("function matchScore(part, e)"));
  assert(html.includes("FILTERED growth guard"));
  assert(html.includes("while (e.parts.length > 8)"));
  assert(html.includes("function obstacleTopAt(o, x, z)"));
  assert(html.includes("room.wallSegmentsSeen"));
  assert(html.includes("waitedMs > 2500"));
});

check("tall furniture not filtered/classified ceiling (v2.10 shelf)", () => {
  assert(html.includes("top > 2.45"));
  assert(!html.includes("top > 1.9"));
  assert(html.includes("shelf|storage|cabinet"));
  assert(html.includes("(e.top - (e.bottom || 0)) * 100"));
});

check("loading plate + ready state + labels on game toggle (v2.13)", () => {
  assert(html.includes("function updateWallPanelState"));
  assert(html.includes('G.mode = "ready"'));
  assert(html.includes("Pull the trigger to begin"));
  assert(!html.includes("debugStaticGroup.add(spr)"));
  assert(html.includes("debugGameGroup.add(spr)"));
  assert(html.includes("goldNuggets.visible = false"));
});

check("ready start does not reset gold; end -> ready (v2.14)", () => {
  assert(html.includes("function prepareReady()"));
  assert(html.includes("if (!fromReady)"));
  assert(html.includes("startGame(true)"));
});

check("build picker + unified panel, no dead UI (v2.18/v3.0)", () => {
  assert(html.includes('fetch("builds/manifest.json"'));
  assert(html.includes('id="buildsBtn"'));
  assert(!html.includes("loadingPlate"));
  assert(!html.includes("showEndPanel"));
  assert(html.includes('G.mode === "loading"'));
  assert(html.includes('G.mode === "over"'));
});

check("portal variety pool + restart re-place (v3.1)", () => {
  assert(html.includes("clearPool"));
  assert(html.includes("poolBest + 0.6"));
  assert(html.includes("layout.prevPortals"));
  assert(html.includes("replacePortalsForNewGame"));
});

check("build label is a v<major>.<minor> version", () => {
  assert(/var BUILD_VERSION = "v\d+\.\d+";/.test(html));
});

console.log("\n" + passed + " checks passed");
