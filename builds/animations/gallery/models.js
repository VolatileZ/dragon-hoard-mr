/* Dragon Hoard MR — new unit models (animations branch, models pass).
   Original procedural geometry, authored in code. No licensed assets.
   Coordinate space: origin at ground centre, +Y up, +Z forward.
   buildUnit(type) returns { group, joints, height, triCount } where
   joints is a named hierarchy (hips/torso/head/shoulderL/elbowL/...)
   that the animation phase will drive. Poses here are stills only. */
(function () {
"use strict";

var MATS = {};
function mat(color, rough, metal) {
  var k = color + "|" + (rough == null ? 0.6 : rough) + "|" + (metal || 0);
  if (!MATS[k]) MATS[k] = new THREE.MeshStandardMaterial({
    color: color, roughness: rough == null ? 0.6 : rough,
    metalness: metal || 0, flatShading: false });
  return MATS[k];
}
function mesh(geo, color, rough, metal) {
  var m = new THREE.Mesh(geo, mat(color, rough, metal));
  m.castShadow = true; m.receiveShadow = false;
  return m;
}
function put(parent, m, x, y, z, rx, ry, rz) {
  m.position.set(x || 0, y || 0, z || 0);
  m.rotation.set(rx || 0, ry || 0, rz || 0);
  parent.add(m); return m;
}
function grp(parent, x, y, z) {
  var g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0);
  if (parent) parent.add(g); return g;
}
/* ellipsoid centred at origin */
function ell(rx, ry, rz, color, rough, metal) {
  var m = mesh(new THREE.SphereGeometry(1,
    Math.max(rx, ry, rz) > 0.018 ? 20 : Math.max(rx, ry, rz) > 0.009 ? 14 : 10,
    Math.max(rx, ry, rz) > 0.018 ? 15 : Math.max(rx, ry, rz) > 0.009 ? 11 : 8), color, rough, metal);
  m.scale.set(rx, ry, rz); return m;
}
/* capsule along Y, total length len, centred */
function cap(r, len, color, rough, metal) {
  return mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10),
    color, rough, metal);
}
/* tapered cylinder along Y, centred */
function cyl(rTop, rBot, len, color, rough, metal, seg) {
  return mesh(new THREE.CylinderGeometry(rTop, rBot, len, seg || 14),
    color, rough, metal);
}
/* lathe from [radius, y] profile points (bottom to top) */
function lathe(profile, color, rough, metal, seg) {
  var pts = profile.map(function (p) { return new THREE.Vector2(Math.max(0.0001, p[0]), p[1]); });
  return mesh(new THREE.LatheGeometry(pts, seg || 18), color, rough, metal);
}
/* tapered tube along a curve; radiusFn(t) -> radius */
function tube(points, radiusFn, color, rough, metal, radial) {
  var curve = new THREE.CatmullRomCurve3(points.map(function (p) {
    return new THREE.Vector3(p[0], p[1], p[2]); }));
  var segs = 16, rad = radial || 10, pos = [], norm = [], idx = [];
  var frames = curve.computeFrenetFrames(segs, false);
  for (var i = 0; i <= segs; i++) {
    var t = i / segs, c = curve.getPointAt(t), r = radiusFn(t);
    var N = frames.normals[i], B = frames.binormals[i];
    for (var j = 0; j <= rad; j++) {
      var a = j / rad * Math.PI * 2, sin = Math.sin(a), cos = Math.cos(a);
      var nx = cos * N.x + sin * B.x, ny = cos * N.y + sin * B.y, nz = cos * N.z + sin * B.z;
      pos.push(c.x + r * nx, c.y + r * ny, c.z + r * nz);
      norm.push(nx, ny, nz);
    }
  }
  for (var i2 = 0; i2 < segs; i2++) for (var j2 = 0; j2 < rad; j2++) {
    var a2 = i2 * (rad + 1) + j2, b2 = a2 + rad + 1;
    idx.push(a2, b2, a2 + 1, b2, b2 + 1, a2 + 1);
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
  g.setIndex(idx);
  return mesh(g, color, rough, metal);
}
/* rounded box via extruded rounded rect, centred */
function rbox(w, h, d, r, color, rough, metal) {
  var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  var g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r),
    bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: 2,
    curveSegments: 5 });
  g.translate(0, 0, -d / 2);
  return mesh(g, color, rough, metal);
}
/* flat extruded shape from 2D points, centred in depth */
function flatShape(points, depth, bevel, color, rough, metal) {
  var s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (var i = 1; i < points.length; i++) {
    var p = points[i];
    if (p.length === 2) s.lineTo(p[0], p[1]);
    else s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
  }
  var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return mesh(g, color, rough, metal);
}
function star(r, depth, color, rough, metal) {
  var pts = [];
  for (var i = 0; i < 10; i++) {
    var a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return flatShape(pts, depth, depth * 0.35, color, rough, metal);
}
function torus(R, r, color, rough, metal, arc) {
  return mesh(new THREE.TorusGeometry(R, r, 9, 22, arc || Math.PI * 2),
    color, rough, metal);
}

/* ---------- shared character pieces ---------- */
function makeEye(r, pupilColor) {
  var g = new THREE.Group();
  put(g, ell(r, r * 1.18, r * 0.72, 0xffffff, 0.25), 0, 0, 0);
  put(g, ell(r * 0.52, r * 0.62, r * 0.3, pupilColor || 0x2a1c12, 0.2), 0, r * 0.08, r * 0.58);
  var hl = ell(r * 0.2, r * 0.2, r * 0.12, 0xffffff, 0.1);
  hl.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  put(g, hl, r * 0.22, r * 0.42, r * 0.82);
  g.userData.pupil = g.children[1];
  return g;
}
function makeBrow(len, thick, color) {
  return tube([[-len / 2, 0, 0], [0, thick * 0.7, thick * 0.4], [len / 2, 0, 0]],
    function (t) { return thick * (0.55 + 0.45 * Math.sin(t * Math.PI)); }, color, 0.85);
}
function makeMouth(w, color, grin) {
  var pts = grin
    ? [[-w / 2, w * 0.16, 0], [-w * 0.2, -w * 0.2, w * 0.1], [w * 0.25, -w * 0.14, w * 0.1], [w / 2, w * 0.3, 0]]
    : [[-w / 2, 0, 0], [0, -w * 0.28, w * 0.12], [w / 2, 0, 0]];
  return tube(pts, function () { return w * 0.075; }, color, 0.7);
}
function makeHand(r, color, rough) {
  var g = new THREE.Group();
  put(g, ell(r * 1.12, r * 1.18, r * 0.9, color, rough == null ? 0.65 : rough), 0, -r * 0.4, 0);
  for (var i = -1; i <= 1; i++) {
    var f = cap(r * 0.34, r * 1.3, color, rough == null ? 0.65 : rough);
    put(g, f, i * r * 0.58, -r * 1.45, r * 0.14, 0.35, 0, i * -0.18);
  }
  var th = cap(r * 0.32, r * 0.95, color, rough == null ? 0.65 : rough);
  put(g, th, r * 0.95, -r * 0.75, r * 0.3, 0.3, 0, -0.8);
  return g;
}
/* arm: shoulder group -> elbow group -> hand group; built pointing down */
function makeArm(o) {
  var sh = new THREE.Group();
  put(sh, ell(o.r * 1.25, o.r * 1.25, o.r * 1.25, o.sleeve, o.rough, o.metal), 0, 0, 0);
  var up = cyl(o.r * 0.82, o.r * (o.flare || 1.0), o.upper, o.sleeve, o.rough, o.metal);
  put(sh, up, 0, -o.upper / 2, 0);
  if (o.cuff) {
    var cf = torus(o.r * (o.flare || 1.0) * 0.92, o.r * 0.22, o.cuff, 0.7);
    put(sh, cf, 0, -o.upper, 0, Math.PI / 2, 0, 0);
  }
  var el = grp(sh, 0, -o.upper, 0);
  put(el, ell(o.r * 0.8, o.r * 0.8, o.r * 0.8, o.fore || o.sleeve, o.rough, o.metal), 0, 0, 0);
  var fo = cyl(o.r * 0.88, o.r * 0.72, o.foreLen, o.fore || o.sleeve, o.rough, o.metal);
  put(el, fo, 0, -o.foreLen / 2, 0);
  var hand = grp(el, 0, -o.foreLen, 0);
  hand.add(makeHand(o.handR, o.hand, o.handRough));
  return { shoulder: sh, elbow: el, hand: hand };
}
/* leg: hip group -> knee group -> foot group; built pointing down */
function makeLeg(o) {
  var hip = new THREE.Group();
  var th = cyl(o.r * 0.95, o.r * 0.78, o.thigh, o.pants, 0.8);
  put(hip, th, 0, -o.thigh / 2, 0);
  var knee = grp(hip, 0, -o.thigh, 0);
  var sn = cyl(o.r * 0.74, o.r * 0.6, o.shin, o.shinColor || o.pants, 0.8);
  put(knee, sn, 0, -o.shin / 2, 0);
  var foot = grp(knee, 0, -o.shin, 0);
  var boot = rbox(o.footW, o.footH, o.footL, o.footH * 0.42, o.boot, 0.55);
  put(foot, boot, 0, -o.footH * 0.42, o.footL * 0.2);
  var toe = ell(o.footW * 0.48, o.footH * 0.46, o.footL * 0.3, o.boot, 0.55);
  put(foot, toe, 0, -o.footH * 0.5, o.footL * 0.62);
  if (o.curlToe) {
    var curl = tube([[0, -o.footH * 0.5, o.footL * 0.75],
                     [0, -o.footH * 0.15, o.footL * 1.02],
                     [0, o.footH * 0.45, o.footL * 0.98]],
      function (t) { return o.footH * 0.34 * (1 - t * 0.55); }, o.boot, 0.55);
    foot.add(curl);
  }
  var sole = rbox(o.footW * 1.04, o.footH * 0.3, o.footL * 1.12, o.footH * 0.14,
    o.sole || 0x4a3421, 0.85);
  put(foot, sole, 0, -o.footH * 0.92, o.footL * 0.24);
  return { hip: hip, knee: knee, foot: foot };
}
function makeCoin(s) {
  /* single shiny nugget (replaces coin+nugget stack, Michael 2026-12-27) */
  var g = new THREE.Group();
  var geo = new THREE.IcosahedronGeometry(0.027 * s, 1);
  var pos = geo.attributes.position, colors = [];
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var seen = {};
  for (var i = 0; i < pos.count; i++) {
    var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    var key = [x, y, z].map(function (v) { return v.toFixed(5); }).join(",");
    if (!(key in seen)) seen[key] = 0.88 + rnd() * 0.26;
    var d = seen[key];
    pos.setXYZ(i, x * d, y * d * 0.84, z * d);
  }
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  var nrm = geo.attributes.normal;
  for (var j = 0; j < geo.attributes.position.count; j += 3) {
    var ny = nrm.getY(j), warm = 0.82 + rnd() * 0.3;
    var r = Math.min(1, (0.95 + ny * 0.15) * warm),
        gg = Math.min(1, (0.62 + ny * 0.16) * warm),
        b = Math.min(1, (0.1 + ny * 0.12) * warm);
    for (var k = 0; k < 3; k++) colors.push(r, gg, b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  var nug = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.16, metalness: 0.55,
    clearcoat: 0.8, clearcoatRoughness: 0.1,
    emissive: 0x8a5200, emissiveIntensity: 0.5, flatShading: true,
    envMapIntensity: 2.6 }));
  nug.castShadow = true;
  nug.rotation.set(0.35, 0.7, 0.15);
  g.add(nug);
  return g;
}
function triCount(root) {
  var n = 0;
  root.traverse(function (o) {
    if (o.isMesh) {
      var g = o.geometry;
      n += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
  });
  return Math.round(n);
}

/* ---------- CUTPURSE: sneaky, green hood, loot sack, dagger ---------- */
function buildCutpurse() {
  var H = 0.103, root = new THREE.Group(), J = {};
  var skin = 0xf2c49b, green = 0x4d9e57, darkGreen = 0x2e6b3e,
      vest = 0x6b4a2f, pants = 0x3d4a3a, boot = 0x5a3d24;
  var hips = grp(root, 0, H * 0.34, 0); J.hips = hips;
  put(hips, ell(H * 0.155, H * 0.11, H * 0.125, pants, 0.85), 0, H * 0.01, 0);
  var torso = grp(hips, 0, H * 0.05, 0); J.torso = torso;
  var tunic = lathe([[0.001, -H * 0.06], [H * 0.175, -H * 0.055], [H * 0.185, -H * 0.01],
    [H * 0.15, H * 0.12], [H * 0.135, H * 0.24], [H * 0.115, H * 0.31], [H * 0.05, H * 0.345]],
    green, 0.75);
  tunic.scale.set(1, 1, 0.84); torso.add(tunic);
  /* diagonal strap across chest + scarf collar (vest slabs removed) */
  var strap = tube([[-H * 0.11, H * 0.3, H * 0.12], [-H * 0.03, H * 0.19, H * 0.155],
    [H * 0.06, H * 0.09, H * 0.15], [H * 0.13, H * 0.02, H * 0.11]],
    function () { return H * 0.032; }, vest, 0.8);
  strap.scale.set(1, 1, 0.55); torso.add(strap);
  put(torso, rbox(H * 0.055, H * 0.055, H * 0.02, H * 0.008, 0xffc93c, 0.35, 0.6),
    -H * 0.02, H * 0.185, H * 0.165, 0, 0, 0.7);
  var scarf = torus(H * 0.105, H * 0.038, darkGreen, 0.85);
  scarf.scale.set(1, 1, 0.9); put(torso, scarf, 0, H * 0.325, H * 0.01, Math.PI / 2, 0, 0);
  var belt = torus(H * 0.152, H * 0.028, 0x4a3421, 0.8);
  belt.scale.set(1, 1, 0.86); put(torso, belt, 0, H * 0.045, 0, Math.PI / 2, 0, 0);
  put(torso, rbox(H * 0.07, H * 0.055, H * 0.02, H * 0.008, 0xffc93c, 0.35, 0.8),
    0, H * 0.045, H * 0.135);
  /* pouch */
  put(torso, ell(H * 0.055, H * 0.065, H * 0.045, 0x9a7b4f, 0.85), H * 0.15, H * 0.0, H * 0.06);
  /* loot sack on back, coin peeking out */
  var sack = grp(torso, -H * 0.03, H * 0.17, -H * 0.16); J.sack = sack;
  put(sack, ell(H * 0.14, H * 0.16, H * 0.12, 0x9a7b4f, 0.9), 0, 0, 0);
  put(sack, ell(H * 0.1, H * 0.09, H * 0.09, 0xc4a06a, 0.9), H * 0.06, -H * 0.08, -H * 0.03);
  var knot = torus(H * 0.05, H * 0.022, 0x6b4a2f, 0.85);
  put(sack, knot, 0, H * 0.155, 0, Math.PI / 2, 0, 0);
  var sackCoin = makeCoin(0.42); sackCoin.position.set(H * 0.02, H * 0.15, -H * 0.02);
  sackCoin.rotation.set(0.5, 0, 0.4); sack.add(sackCoin);
  /* head + hood */
  var head = grp(torso, 0, H * 0.36, H * 0.01); J.head = head;
  put(head, ell(H * 0.165, H * 0.175, H * 0.155, skin, 0.55), 0, H * 0.13, 0);
  put(head, ell(H * 0.045, H * 0.055, H * 0.05, skin, 0.55), 0, H * 0.09, H * 0.15); // nose
  [-1, 1].forEach(function (s) {
    put(head, ell(H * 0.045, H * 0.032, H * 0.02, 0xf7a98b, 0.7),
      s * H * 0.105, H * 0.07, H * 0.115, 0, s * 0.5, 0); // cheek
    var ear = tube([[0, 0, 0], [s * H * 0.07, H * 0.035, -H * 0.01], [s * H * 0.13, H * 0.05, -H * 0.02]],
      function (t) { return H * 0.035 * (1 - t * 0.75); }, skin, 0.55);
    put(head, ear, s * H * 0.14, H * 0.16, -H * 0.01);
  });
  J.eyeL = makeEye(H * 0.047); put(head, J.eyeL, -H * 0.068, H * 0.155, H * 0.132);
  J.eyeR = makeEye(H * 0.047); put(head, J.eyeR, H * 0.068, H * 0.155, H * 0.132);
  put(head, makeBrow(H * 0.1, H * 0.016, 0x3a2a1a), -H * 0.07, H * 0.235, H * 0.14, 0, 0, -0.35);
  put(head, makeBrow(H * 0.1, H * 0.016, 0x3a2a1a), H * 0.07, H * 0.235, H * 0.14, 0, 0, 0.35);
  put(head, makeMouth(H * 0.13, 0x8a4a34, true), H * 0.01, H * 0.035, H * 0.145, 0.1, 0, 0);
  /* hood: shell + floppy point */
  var hoodPts = [[H * 0.2, -H * 0.02], [H * 0.215, H * 0.08], [H * 0.2, H * 0.2],
    [H * 0.155, H * 0.3], [H * 0.08, H * 0.36], [0.001, H * 0.385]]
    .map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  var hood = mesh(new THREE.LatheGeometry(hoodPts, 22, 0.95, Math.PI * 2 - 1.9),
    darkGreen, 0.8);
  hood.material = hood.material.clone(); hood.material.side = THREE.DoubleSide;
  hood.scale.set(1, 1, 0.95); put(head, hood, 0, H * 0.02, -H * 0.045);
  var hoodPoint = tube([[0, H * 0.34, -H * 0.1], [H * 0.03, H * 0.3, -H * 0.24],
    [H * 0.06, H * 0.16, -H * 0.3]],
    function (t) { return H * 0.075 * (1 - t * 0.8); }, darkGreen, 0.8);
  head.add(hoodPoint); J.hoodPoint = hoodPoint;
  var hoodTrim = tube([[-H * 0.155, -H * 0.02, H * 0.1], [-H * 0.19, H * 0.16, H * 0.07],
    [-H * 0.12, H * 0.3, H * 0.05], [0, H * 0.355, H * 0.03], [H * 0.12, H * 0.3, H * 0.05],
    [H * 0.19, H * 0.16, H * 0.07], [H * 0.155, -H * 0.02, H * 0.1]],
    function () { return H * 0.026; }, green, 0.8);
  head.add(hoodTrim);
  /* arms */
  var armOpts = { r: H * 0.055, upper: H * 0.17, foreLen: H * 0.15, sleeve: darkGreen,
    fore: skin, hand: 0xc98d54, handR: H * 0.072, cuff: darkGreen, flare: 1.15 };
  var aL = makeArm(armOpts), aR = makeArm(armOpts);
  put(torso, aL.shoulder, -H * 0.185, H * 0.27, 0);
  put(torso, aR.shoulder, H * 0.185, H * 0.27, 0);
  J.shoulderL = aL.shoulder; J.elbowL = aL.elbow; J.handL = aL.hand;
  J.shoulderR = aR.shoulder; J.elbowR = aR.elbow; J.handR = aR.hand;
  /* dagger in right hand: playful, rounded */
  var dagger = grp(aR.hand, 0, -H * 0.06, H * 0.02); J.dagger = dagger;
  put(dagger, cyl(H * 0.018, H * 0.02, H * 0.09, 0x4a3421, 0.8), 0, 0, 0);
  put(dagger, rbox(H * 0.09, H * 0.018, H * 0.03, H * 0.008, 0xffc93c, 0.35, 0.8), 0, -H * 0.05, 0);
  var blade = flatShape([[-H * 0.028, 0], [H * 0.028, 0], [H * 0.02, -H * 0.13],
    [0, -H * 0.17, -H * 0.02, -H * 0.13]], H * 0.012, H * 0.005, 0xd8dee6, 0.3, 0.7);
  put(dagger, blade, 0, -H * 0.055, 0);
  /* legs */
  var legOpts = { r: H * 0.066, thigh: H * 0.16, shin: H * 0.14, pants: pants,
    boot: boot, footW: H * 0.1, footH: H * 0.055, footL: H * 0.17, curlToe: true };
  var lL = makeLeg(legOpts), lR = makeLeg(legOpts);
  put(hips, lL.hip, -H * 0.085, -H * 0.02, 0);
  put(hips, lR.hip, H * 0.085, -H * 0.02, 0);
  J.hipL = lL.hip; J.kneeL = lL.knee; J.footL = lL.foot;
  J.hipR = lR.hip; J.kneeR = lR.knee; J.footR = lR.foot;
  return { group: root, joints: J, height: H, type: "cutpurse" };
}

/* ---------- KNIGHT: pompous, shield front, plume, tabard ---------- */
function buildKnight(brute) {
  var H = brute ? 0.215 : 0.154, root = new THREE.Group(), J = {};
  var W = brute ? 1.18 : 1.0; // width multiplier
  var steel = brute ? 0xaeb9c6 : 0xc9d4e2, steelDark = 0x8a97a8,
      red = 0xc23b4e, redDark = 0x96283a, gold = 0xffc93c, leather = 0x6b4a2f;
  var hips = grp(root, 0, H * 0.36, 0); J.hips = hips;
  put(hips, ell(H * 0.17 * W, H * 0.11, H * 0.135, steelDark, 0.45, 0.55), 0, H * 0.01, 0);
  var torso = grp(hips, 0, H * 0.05, 0); J.torso = torso;
  var cuirass = lathe([[0.001, -H * 0.05], [H * 0.19 * W, -H * 0.045], [H * 0.205 * W, H * 0.04],
    [H * 0.2 * W, H * 0.16], [H * 0.175 * W, H * 0.26], [H * 0.13 * W, H * 0.325], [H * 0.06, H * 0.35]],
    steel, 0.38, 0.6);
  cuirass.scale.set(1, 1, 0.82); torso.add(cuirass);
  /* tabard front + back */
  [1, -1].forEach(function (s) {
    var tab = flatShape([[-H * 0.1 * W, H * 0.3], [H * 0.1 * W, H * 0.3],
      [H * 0.115 * W, -H * 0.02], [0, -H * 0.1, -H * 0.115 * W, -H * 0.02]],
      H * 0.016, H * 0.006, red, 0.75);
    put(torso, tab, 0, H * 0.02, s * H * 0.215 * W, s > 0 ? -0.09 : 0.09, s > 0 ? 0 : Math.PI, 0);
    var crossV = rbox(H * 0.035, H * 0.19, H * 0.012, H * 0.005, gold, 0.4, 0.6);
    put(torso, crossV, 0, H * 0.165, s * H * 0.238 * W, 0, s > 0 ? 0 : Math.PI, 0);
    var crossH = rbox(H * 0.1, H * 0.035, H * 0.012, H * 0.005, gold, 0.4, 0.6);
    put(torso, crossH, 0, H * 0.18, s * H * 0.238 * W, 0, s > 0 ? 0 : Math.PI, 0);
  });
  var belt = torus(H * 0.178 * W, H * 0.022, leather, 0.8);
  belt.scale.set(1, 1, 0.84); put(torso, belt, 0, H * 0.03, 0, Math.PI / 2, 0, 0);
  put(torso, rbox(H * 0.065, H * 0.05, H * 0.02, H * 0.008, gold, 0.35, 0.8),
    H * 0.16 * W, H * 0.03, H * 0.1);
  /* sheathed short sword at hip */
  var sheath = grp(torso, H * 0.16 * W, H * 0.02, -H * 0.1);
  sheath.rotation.set(0.25, 0, 0.35);
  put(sheath, rbox(H * 0.04, H * 0.16, H * 0.028, H * 0.01, redDark, 0.7), 0, -H * 0.08, 0);
  put(sheath, cyl(H * 0.016, H * 0.018, H * 0.07, leather, 0.8), 0, H * 0.035, 0);
  put(sheath, ell(H * 0.028, H * 0.028, H * 0.028, gold, 0.35, 0.8), 0, H * 0.08, 0);
  /* pauldrons */
  [-1, 1].forEach(function (s) {
    var p = ell(H * 0.105 * W, H * 0.085, H * 0.105, steel, 0.38, 0.6);
    put(torso, p, s * H * 0.2 * W, H * 0.29, 0);
    var trim = torus(H * 0.095 * W, H * 0.016, gold, 0.4, 0.7);
    put(torso, trim, s * H * 0.2 * W, H * 0.245, 0, Math.PI / 2, 0, 0);
  });
  /* head: great helm */
  var head = grp(torso, 0, H * 0.37, 0); J.head = head;
  var helm = lathe([[H * 0.155, -H * 0.02], [H * 0.165, H * 0.06], [H * 0.16, H * 0.17],
    [H * 0.135, H * 0.26], [H * 0.08, H * 0.315], [0.001, H * 0.335]], steel, 0.36, 0.62);
  helm.scale.set(0.94, 1, 1); head.add(helm);
  var helmBand = torus(H * 0.16, H * 0.02, gold, 0.4, 0.7);
  helmBand.scale.set(0.94, 1, 1); put(head, helmBand, 0, H * 0.015, 0, Math.PI / 2, 0, 0);
  /* visor: dark T slit with eyes inside */
  put(head, rbox(H * 0.19, H * 0.045, H * 0.03, H * 0.014, 0x232830, 0.6),
    0, H * 0.185, H * 0.145);
  put(head, rbox(H * 0.04, H * 0.13, H * 0.03, H * 0.012, 0x232830, 0.6),
    0, H * 0.11, H * 0.152);
  [-1, 1].forEach(function (s) {
    var eye = ell(H * 0.026, H * 0.03, H * 0.016, 0xffffff, 0.25);
    put(head, eye, s * H * 0.055, H * 0.185, H * 0.158);
    put(head, ell(H * 0.013, H * 0.016, H * 0.01, 0x2a1c12, 0.2),
      s * H * 0.055, H * 0.185, H * 0.172);
    /* breath holes */
    for (var i = 0; i < 3; i++)
      put(head, ell(H * 0.011, H * 0.011, H * 0.008, 0x3a424e, 0.6),
        s * H * (0.055 + i * 0.032), H * (0.075 - i * 0.012), H * 0.148);
  });
  /* plume: mohawk of tapered segments, front to back */
  var plume = grp(head, 0, H * 0.32, H * 0.02); J.plume = plume;
  for (var pi = 0; pi < 6; pi++) {
    var pt = pi / 5, pz = H * (0.11 - pt * 0.26), ph = H * (0.1 + Math.sin(pt * Math.PI) * 0.07);
    var seg = ell(H * 0.028, ph, H * 0.055, pi % 2 ? redDark : red, 0.8);
    put(plume, seg, 0, ph * 0.55, pz, -0.25 - pt * 0.55, 0, 0);
  }
  /* arms: armored */
  var armOpts = { r: H * 0.058 * W, upper: H * 0.16, foreLen: H * 0.145, sleeve: red,
    fore: steelDark, hand: 0xaeb9c6, handR: H * 0.07, rough: 0.5, metal: 0.35, flare: 1.05 };
  var aL = makeArm(armOpts), aR = makeArm(armOpts);
  put(torso, aL.shoulder, -H * 0.235 * W, H * 0.26, 0);
  put(torso, aR.shoulder, H * 0.235 * W, H * 0.26, 0);
  J.shoulderL = aL.shoulder; J.elbowL = aL.elbow; J.handL = aL.hand;
  J.shoulderR = aR.shoulder; J.elbowR = aR.elbow; J.handR = aR.hand;
  /* shield on left forearm, held front */
  var shield = grp(torso, -H * 0.08 * W, H * 0.16, H * 0.41); J.shield = shield;
  shield.rotation.y = 0.08; J.shieldHome = shield.position.clone();
  var shieldShape = [[-H * 0.17 * W, H * 0.2], [H * 0.17 * W, H * 0.2],
    [H * 0.17 * W, -H * 0.05], [H * 0.1 * W, -H * 0.2, 0, -H * 0.27],
    [-H * 0.1 * W, -H * 0.2, -H * 0.17 * W, -H * 0.05]];
  var rim = flatShape(shieldShape, H * 0.02, H * 0.012, gold, 0.4, 0.7);
  rim.scale.set(1.07, 1.05, 1); put(shield, rim, 0, 0, -H * 0.008);
  put(shield, flatShape(shieldShape, H * 0.028, H * 0.012, red, 0.55), 0, 0, H * 0.006);
  put(shield, rbox(H * 0.055, H * 0.34, H * 0.016, H * 0.006, 0xf5e9d5, 0.6), 0, H * 0.0, H * 0.03);
  put(shield, rbox(H * 0.22 * W, H * 0.055, H * 0.016, H * 0.006, 0xf5e9d5, 0.6), 0, H * 0.09, H * 0.03);
  put(shield, ell(H * 0.05, H * 0.05, H * 0.035, gold, 0.32, 0.85), 0, H * 0.02, H * 0.04);
  [[-0.14, 0.16], [0.14, 0.16], [-0.14, -0.08], [0.14, -0.08]].forEach(function (p) {
    put(shield, ell(H * 0.018, H * 0.018, H * 0.014, gold, 0.35, 0.8),
      p[0] * H * W, p[1] * H, H * 0.032);
  });
  /* damage cracks (shown/hidden by damage stage later) */
  J.cracks = [];
  [[-0.07, 0.12, 0.7], [0.05, -0.02, -0.55], [-0.03, -0.12, 1.1]].forEach(function (c) {
    var crack = tube([[0, H * 0.07, 0], [H * 0.02, 0, 0], [-H * 0.015, -H * 0.07, 0]],
      function () { return H * 0.008; }, 0x3a2028, 0.9);
    put(shield, crack, c[0] * H, c[1] * H, H * 0.038, 0, 0, c[2]);
    crack.visible = false; J.cracks.push(crack);
  });
  /* legs: armored greaves, sabatons */
  var legOpts = { r: H * 0.062 * W, thigh: H * 0.17, shin: H * 0.15, pants: steelDark,
    shinColor: 0x9aa6b5, boot: 0x5f6b78, footW: H * 0.11, footH: H * 0.06, footL: H * 0.19,
    sole: 0x3a424e };
  var lL = makeLeg(legOpts), lR = makeLeg(legOpts);
  put(hips, lL.hip, -H * 0.095 * W, -H * 0.02, 0);
  put(hips, lR.hip, H * 0.095 * W, -H * 0.02, 0);
  J.hipL = lL.hip; J.kneeL = lL.knee; J.footL = lL.foot;
  J.hipR = lR.hip; J.kneeR = lR.knee; J.footR = lR.foot;
  return { group: root, joints: J, height: H, type: brute ? "brute" : "knight" };
}

/* ---------- WIZARD: absent-minded, floppy star hat, big beard ---------- */
function buildWizard() {
  var H = 0.144, root = new THREE.Group(), J = {};
  var skin = 0xf7d7b5, blue = 0x3a5fc0, blueDark = 0x2a4494,
      yellow = 0xffc93c, beardC = 0xf0ead8;
  var hips = grp(root, 0, H * 0.3, 0); J.hips = hips;
  var torso = grp(hips, 0, H * 0.02, 0); J.torso = torso;
  var robe = lathe([[0.001, -H * 0.28], [H * 0.21, -H * 0.27], [H * 0.2, -H * 0.18],
    [H * 0.165, -H * 0.02], [H * 0.15, H * 0.14], [H * 0.13, H * 0.26],
    [H * 0.1, H * 0.34], [H * 0.045, H * 0.375]], blue, 0.75);
  robe.scale.set(1, 1, 0.86); torso.add(robe);
  var robeTrim = torus(H * 0.205, H * 0.02, yellow, 0.6);
  robeTrim.scale.set(1, 1, 0.86); put(torso, robeTrim, 0, -H * 0.255, 0, Math.PI / 2, 0, 0);
  /* stars on robe */
  [[-0.09, 0.05, 0.125, 0.4], [0.1, -0.1, 0.135, -0.3], [-0.05, -0.19, 0.16, 0.2],
   [0.07, 0.18, 0.105, 0.9]].forEach(function (s) {
    put(torso, star(H * 0.032, H * 0.012, yellow, 0.5), s[0] * H, s[1] * H, s[2] * H, 0.1, s[3] * 0.4, s[3]);
  });
  /* rope belt + knot + pouch */
  var belt = torus(H * 0.155, H * 0.024, 0xb08d57, 0.9);
  belt.scale.set(1, 1, 0.86); put(torso, belt, 0, H * 0.06, 0, Math.PI / 2, 0, 0);
  put(torso, ell(H * 0.035, H * 0.045, H * 0.03, 0x9a7b4f, 0.9), H * 0.03, H * 0.03, H * 0.135);
  put(torso, tube([[H * 0.03, H * 0.02, H * 0.14], [H * 0.05, -H * 0.06, H * 0.145],
    [H * 0.04, -H * 0.11, H * 0.14]],
    function (t) { return H * 0.016 * (1 - t * 0.4); }, 0xb08d57, 0.9), 0, 0, 0);
  /* head */
  var head = grp(torso, 0, H * 0.4, 0); J.head = head;
  put(head, ell(H * 0.15, H * 0.16, H * 0.145, skin, 0.55), 0, H * 0.12, 0);
  put(head, ell(H * 0.05, H * 0.065, H * 0.055, skin, 0.55), 0, H * 0.09, H * 0.14); // big nose
  [-1, 1].forEach(function (s) {
    put(head, ell(H * 0.04, H * 0.03, H * 0.018, 0xf7a98b, 0.7),
      s * H * 0.1, H * 0.065, H * 0.105, 0, s * 0.5, 0);
    put(head, ell(H * 0.032, H * 0.045, H * 0.02, skin, 0.55), s * H * 0.148, H * 0.12, 0);
  });
  J.eyeL = makeEye(H * 0.045); put(head, J.eyeL, -H * 0.062, H * 0.155, H * 0.125);
  J.eyeR = makeEye(H * 0.045); put(head, J.eyeR, H * 0.062, H * 0.155, H * 0.125);
  /* bushy white brows, raised (absent-minded) */
  put(head, makeBrow(H * 0.11, H * 0.026, beardC), -H * 0.065, H * 0.235, H * 0.125, 0, 0, 0.18);
  put(head, makeBrow(H * 0.11, H * 0.026, beardC), H * 0.065, H * 0.245, H * 0.125, 0, 0, -0.1);
  /* beard: big wavy mass over chest */
  var beard = grp(head, 0, H * 0.05, H * 0.06); J.beard = beard;
  var beardMain = lathe([[0.001, -H * 0.42], [H * 0.055, -H * 0.36], [H * 0.1, -H * 0.24],
    [H * 0.125, -H * 0.1], [H * 0.12, H * 0.02], [H * 0.09, H * 0.07], [0.001, H * 0.09]],
    beardC, 0.9);
  beardMain.scale.set(1, 1, 0.72); beard.add(beardMain);
  [-1, 1].forEach(function (s) {
    var strand = tube([[s * H * 0.07, H * 0.02, H * 0.03], [s * H * 0.1, -H * 0.16, H * 0.045],
      [s * H * 0.07, -H * 0.3, H * 0.03], [s * H * 0.09, -H * 0.4, H * 0.01]],
      function (t) { return H * 0.04 * (1 - t * 0.65); }, 0xe2dac4, 0.9);
    beard.add(strand);
    /* moustache wings */
    var mo = tube([[s * H * 0.015, H * 0.045, H * 0.1], [s * H * 0.08, H * 0.035, H * 0.1],
      [s * H * 0.115, -H * 0.01, H * 0.07]],
      function (t) { return H * 0.032 * (1 - t * 0.5); }, beardC, 0.9);
    beard.add(mo);
  });
  put(head, ell(H * 0.14, H * 0.14, H * 0.08, beardC, 0.9), 0, H * 0.1, -H * 0.09);
  /* floppy hat */
  var hat = grp(head, 0, H * 0.26, -H * 0.01); J.hat = hat;
  var brim = lathe([[0.001, H * 0.02], [H * 0.13, H * 0.022], [H * 0.205, H * 0.006],
    [H * 0.24, -H * 0.024], [H * 0.23, -H * 0.042], [H * 0.17, -H * 0.03],
    [H * 0.1, -H * 0.018]], blue, 0.75);
  hat.add(brim);
  var crown = tube([[0, 0, 0], [H * 0.01, H * 0.16, -H * 0.01], [H * 0.05, H * 0.3, -H * 0.04],
    [H * 0.13, H * 0.37, -H * 0.06], [H * 0.2, H * 0.34, -H * 0.05]],
    function (t) { return H * 0.135 * (1 - t * 0.82); }, blue, 0.75);
  hat.add(crown);
  var hatBand = torus(H * 0.105, H * 0.016, yellow, 0.6);
  put(hat, hatBand, 0, H * 0.062, 0, Math.PI / 2, 0, 0);
  [[-0.07, 0.14, 0.1, 0.3], [0.08, 0.24, 0.07, -0.4], [0.0, 0.3, 0.045, 0.8]].forEach(function (s) {
    put(hat, star(H * 0.036, H * 0.014, yellow, 0.5), s[0] * H, s[1] * H, s[2] * H, -0.15, s[3] * 0.5, s[3]);
  });
  put(hat, ell(H * 0.032, H * 0.032, H * 0.032, yellow, 0.5), H * 0.205, H * 0.335, -H * 0.05);
  /* arms: wide sleeves */
  var armOpts = { r: H * 0.058, upper: H * 0.16, foreLen: H * 0.14, sleeve: blueDark,
    fore: blue, hand: skin, handR: H * 0.074, cuff: yellow, flare: 1.35 };
  var aL = makeArm(armOpts), aR = makeArm(armOpts);
  put(torso, aL.shoulder, -H * 0.175, H * 0.3, 0);
  put(torso, aR.shoulder, H * 0.175, H * 0.3, 0);
  J.shoulderL = aL.shoulder; J.elbowL = aL.elbow; J.handL = aL.hand;
  J.shoulderR = aR.shoulder; J.elbowR = aR.elbow; J.handR = aR.hand;
  /* staff in right hand: yellow, twisted, blue orb in gold claws */
  var staff = grp(torso, H * 0.27, H * 0.52, H * 0.07); J.staff = staff;
  J.staffHome = staff.position.clone();
  var shaft = tube([[0, -H * 0.34, 0], [H * 0.012, -H * 0.1, 0], [-H * 0.01, H * 0.16, 0],
    [0, H * 0.34, 0]],
    function (t) { return H * 0.021 * (1.15 - t * 0.3); }, yellow, 0.5);
  staff.add(shaft);
  for (var wi = 0; wi < 5; wi++) {
    var wrap = torus(H * 0.026, H * 0.009, 0xd99a26, 0.55);
    put(staff, wrap, (wi % 2 ? 0.008 : -0.008) * H, -H * 0.24 + wi * H * 0.13, 0,
      Math.PI / 2, 0, wi % 2 ? 0.4 : -0.4);
  }
  var orb = ell(H * 0.062, H * 0.062, H * 0.062, 0x7ad0ff, 0.15);
  orb.material = new THREE.MeshStandardMaterial({ color: 0x7ad0ff, roughness: 0.15,
    emissive: 0x1a6a9e, emissiveIntensity: 0.85 });
  put(staff, orb, 0, H * 0.43, 0); J.orb = orb;
  for (var ci = 0; ci < 3; ci++) {
    var ca = ci / 3 * Math.PI * 2;
    var claw = tube([[Math.cos(ca) * H * 0.03, H * 0.33, Math.sin(ca) * H * 0.03],
      [Math.cos(ca) * H * 0.068, H * 0.4, Math.sin(ca) * H * 0.068],
      [Math.cos(ca) * H * 0.055, H * 0.47, Math.sin(ca) * H * 0.055]],
      function (t) { return H * 0.014 * (1 - t * 0.6); }, 0xd99a26, 0.4, 0.7);
    staff.add(claw);
  }
  /* legs mostly under robe; curly shoes peek out */
  var legOpts = { r: H * 0.052, thigh: H * 0.15, shin: H * 0.13, pants: blueDark,
    boot: 0x6b4a2f, footW: H * 0.09, footH: H * 0.05, footL: H * 0.16, curlToe: true };
  var lL = makeLeg(legOpts), lR = makeLeg(legOpts);
  put(hips, lL.hip, -H * 0.08, -H * 0.04, 0);
  put(hips, lR.hip, H * 0.08, -H * 0.04, 0);
  J.hipL = lL.hip; J.kneeL = lL.knee; J.footL = lL.foot;
  J.hipR = lR.hip; J.kneeR = lR.knee; J.footR = lR.foot;
  return { group: root, joints: J, height: H, type: "wizard" };
}

/* ---------- DWARF: gruff-but-cute, huge beard, backpack, pick ---------- */
function buildDwarf() {
  var H = 0.113, root = new THREE.Group(), J = {};
  var skin = 0xe0a878, tunic = 0x9e5a2e, tunicDark = 0x7a4222,
      beardC = 0xe07b2e, beardDark = 0xc25e1e, steel = 0x9aa6b5, leather = 0x5a3d24;
  var hips = grp(root, 0, H * 0.32, 0); J.hips = hips;
  put(hips, ell(H * 0.19, H * 0.12, H * 0.15, tunicDark, 0.85), 0, H * 0.01, 0);
  var torso = grp(hips, 0, H * 0.05, 0); J.torso = torso;
  var body = lathe([[0.001, -H * 0.05], [H * 0.21, -H * 0.04], [H * 0.225, H * 0.06],
    [H * 0.21, H * 0.18], [H * 0.175, H * 0.28], [H * 0.11, H * 0.345], [H * 0.05, H * 0.37]],
    tunic, 0.8);
  body.scale.set(1.08, 1, 0.88); torso.add(body);
  put(torso, ell(H * 0.16, H * 0.15, H * 0.1, tunic, 0.8), 0, H * 0.1, H * 0.1); // belly
  var belt = torus(H * 0.215, H * 0.04, leather, 0.8);
  belt.scale.set(1.08, 1, 0.88); put(torso, belt, 0, H * 0.045, 0, Math.PI / 2, 0, 0);
  put(torso, rbox(H * 0.11, H * 0.085, H * 0.025, H * 0.01, 0xffc93c, 0.35, 0.8),
    0, H * 0.045, H * 0.185);
  put(torso, rbox(H * 0.06, H * 0.04, H * 0.028, H * 0.008, leather, 0.8),
    0, H * 0.045, H * 0.19);
  /* backpack + bedroll */
  var pack = grp(torso, 0, H * 0.18, -H * 0.2); J.pack = pack;
  put(pack, rbox(H * 0.3, H * 0.36, H * 0.17, H * 0.05, 0x8a5a2b, 0.85), 0, 0, 0);
  put(pack, rbox(H * 0.32, H * 0.13, H * 0.19, H * 0.04, leather, 0.85), 0, H * 0.15, 0);
  put(pack, rbox(H * 0.07, H * 0.06, H * 0.02, H * 0.008, 0xffc93c, 0.4, 0.7), 0, H * 0.08, -H * 0.1);
  var roll = cyl(H * 0.065, H * 0.065, H * 0.34, 0x4d7a9e, 0.85);
  put(pack, roll, 0, H * 0.26, 0, 0, 0, Math.PI / 2);
  [-1, 1].forEach(function (s) {
    var strap = torus(H * 0.068, H * 0.014, leather, 0.85);
    put(pack, strap, s * H * 0.1, H * 0.26, 0, 0, Math.PI / 2, 0);
  });
  /* head */
  var head = grp(torso, 0, H * 0.38, H * 0.01); J.head = head;
  put(head, ell(H * 0.175, H * 0.17, H * 0.16, skin, 0.55), 0, H * 0.13, 0);
  put(head, ell(H * 0.062, H * 0.07, H * 0.06, 0xd98f5f, 0.55), 0, H * 0.1, H * 0.15); // big nose
  [-1, 1].forEach(function (s) {
    put(head, ell(H * 0.05, H * 0.038, H * 0.022, 0xf7a98b, 0.7),
      s * H * 0.12, H * 0.075, H * 0.12, 0, s * 0.5, 0);
    put(head, ell(H * 0.04, H * 0.055, H * 0.025, skin, 0.55), s * H * 0.17, H * 0.13, 0);
  });
  J.eyeL = makeEye(H * 0.046); put(head, J.eyeL, -H * 0.07, H * 0.175, H * 0.14);
  J.eyeR = makeEye(H * 0.046); put(head, J.eyeR, H * 0.07, H * 0.175, H * 0.14);
  /* gruff brows angled down-in */
  put(head, makeBrow(H * 0.13, H * 0.032, beardDark), -H * 0.075, H * 0.255, H * 0.135, 0, 0, 0.45);
  put(head, makeBrow(H * 0.13, H * 0.032, beardDark), H * 0.075, H * 0.255, H * 0.135, 0, 0, -0.45);
  /* huge beard over chest, braided sides with gold rings */
  var beard = grp(head, 0, H * 0.06, H * 0.07); J.beard = beard;
  var beardMain = lathe([[0.001, -H * 0.46], [H * 0.07, -H * 0.4], [H * 0.13, -H * 0.28],
    [H * 0.16, -H * 0.12], [H * 0.155, H * 0.02], [H * 0.11, H * 0.08], [0.001, H * 0.1]],
    beardC, 0.9);
  beardMain.scale.set(1.05, 1, 0.7); beard.add(beardMain);
  [-1, 1].forEach(function (s) {
    var mo = tube([[s * H * 0.02, H * 0.05, H * 0.1], [s * H * 0.1, H * 0.04, H * 0.1],
      [s * H * 0.14, -H * 0.03, H * 0.06]],
      function (t) { return H * 0.042 * (1 - t * 0.45); }, beardC, 0.9);
    beard.add(mo);
    for (var bi = 0; bi < 4; bi++) {
      var bt = bi / 3;
      var braid = ell(H * 0.038, H * 0.048, H * 0.034, bi % 2 ? beardDark : beardC, 0.9);
      put(beard, braid, s * H * (0.13 - bt * 0.02), -H * (0.06 + bt * 0.3),
        H * (0.05 - bt * 0.02), 0, 0, s * (bi % 2 ? 0.5 : -0.5));
    }
    var ring = torus(H * 0.04, H * 0.013, 0xffc93c, 0.35, 0.8);
    put(beard, ring, s * H * 0.11, -H * 0.4, H * 0.03, Math.PI / 2, 0, 0);
  });
  put(head, ell(H * 0.165, H * 0.15, H * 0.09, beardDark, 0.9), 0, H * 0.1, -H * 0.09);
  /* cap helm with horns */
  var helm = lathe([[H * 0.185, H * 0.2], [H * 0.19, H * 0.26], [H * 0.16, H * 0.34],
    [H * 0.1, H * 0.39], [0.001, H * 0.41]], steel, 0.42, 0.6);
  head.add(helm);
  var helmBand = torus(H * 0.185, H * 0.028, leather, 0.8);
  put(head, helmBand, 0, H * 0.215, 0, Math.PI / 2, 0, 0);
  put(head, ell(H * 0.035, H * 0.045, H * 0.02, 0xffc93c, 0.4, 0.7), 0, H * 0.24, H * 0.175);
  [-1, 1].forEach(function (s) {
    var horn = tube([[s * H * 0.16, H * 0.3, 0], [s * H * 0.26, H * 0.34, -H * 0.01],
      [s * H * 0.3, H * 0.44, -H * 0.02]],
      function (t) { return H * 0.042 * (1 - t * 0.78); }, 0xf0ead8, 0.7);
    head.add(horn);
  });
  /* thick arms */
  var armOpts = { r: H * 0.07, upper: H * 0.15, foreLen: H * 0.13, sleeve: tunicDark,
    fore: skin, hand: skin, handR: H * 0.085, cuff: leather, flare: 1.1 };
  var aL = makeArm(armOpts), aR = makeArm(armOpts);
  put(torso, aL.shoulder, -H * 0.27, H * 0.28, 0);
  put(torso, aR.shoulder, H * 0.27, H * 0.28, 0);
  J.shoulderL = aL.shoulder; J.elbowL = aL.elbow; J.handL = aL.hand;
  J.shoulderR = aR.shoulder; J.elbowR = aR.elbow; J.handR = aR.hand;
  /* pickaxe in right hand */
  var pick = grp(aR.hand, 0, -H * 0.05, H * 0.01); J.pick = pick;
  put(pick, cyl(H * 0.02, H * 0.024, H * 0.34, 0x8a5a2b, 0.85), 0, H * 0.05, 0);
  [-1, 1].forEach(function (s) {
    var prong = tube([[0, H * 0.21, 0], [s * H * 0.11, H * 0.24, 0], [s * H * 0.17, H * 0.16, 0]],
      function (t) { return H * 0.026 * (1 - t * 0.72); }, steel, 0.4, 0.65);
    pick.add(prong);
  });
  /* short sturdy legs, big boots */
  var legOpts = { r: H * 0.078, thigh: H * 0.14, shin: H * 0.12, pants: 0x5a4632,
    boot: leather, footW: H * 0.12, footH: H * 0.065, footL: H * 0.19 };
  var lL = makeLeg(legOpts), lR = makeLeg(legOpts);
  put(hips, lL.hip, -H * 0.1, -H * 0.02, 0);
  put(hips, lR.hip, H * 0.1, -H * 0.02, 0);
  J.hipL = lL.hip; J.kneeL = lL.knee; J.footL = lL.foot;
  J.hipR = lR.hip; J.kneeR = lR.knee; J.footR = lR.foot;
  return { group: root, joints: J, height: H, type: "dwarf" };
}

var BUILDERS = { cutpurse: buildCutpurse, knight: function () { return buildKnight(false); },
  brute: function () { return buildKnight(true); }, wizard: buildWizard, dwarf: buildDwarf };

/* ---------- still poses (models review; animation comes later) ---------- */
function resetPose(u) {
  var J = u.joints;
  u.group.rotation.set(0, 0, 0); u.group.position.y = 0;
  ["hips", "torso", "head", "shoulderL", "shoulderR", "elbowL", "elbowR",
   "hipL", "hipR", "kneeL", "kneeR", "footL", "footR"].forEach(function (k) {
    if (J[k]) J[k].rotation.set(0, 0, 0);
  });
  J.shoulderL.rotation.z = -0.72; J.shoulderR.rotation.z = 0.72;
  ["pick","dagger"].forEach(function(k){ if(J[k]) J[k].rotation.set(0,0,0); });
  if (J.staff && J.staffHome) { J.staff.position.copy(J.staffHome);
    J.staff.rotation.set(0, 0, 0); }
  if (J.shield && J.shieldHome) { J.shield.position.copy(J.shieldHome);
    J.shield.rotation.set(0, 0.08, 0); }
  J.elbowL.rotation.x = -0.25; J.elbowR.rotation.x = -0.25;
}
/* staff rule: always in right hand, always mostly straight up */
function pinStaff(u) {
  var J = u.joints; if (!J.staff) return;
  u.group.updateMatrixWorld(true);
  var p = new THREE.Vector3();
  J.handR.getWorldPosition(p);
  J.torso.worldToLocal(p);
  J.staff.position.set(p.x, p.y + u.height * 0.16, p.z);
  J.staff.rotation.set(-J.torso.rotation.x, 0, 0.04);
}
function poseIdle(u) {
  resetPose(u); var J = u.joints;
  J.shoulderL.rotation.z = -1.05; J.shoulderR.rotation.z = 1.05;
  J.elbowL.rotation.x = -0.15; J.elbowR.rotation.x = -0.15;
  J.elbowL.rotation.z = -0.3; J.elbowR.rotation.z = 0.3;
  if (u.type === "wizard") { J.shoulderR.rotation.x = -0.2;
    J.shoulderR.rotation.z = 0.65; J.elbowR.rotation.x = -0.35;
    J.elbowR.rotation.z = 0.15; }
  if (u.type === "knight" || u.type === "brute") {
    /* shield arm reaches forward, holding shield well in front */
    J.shoulderL.rotation.x = -1.15; J.shoulderL.rotation.z = 0.18;
    J.elbowL.rotation.x = -0.25; }
  pinStaff(u);
}
function poseRun(u) {
  resetPose(u); var J = u.joints, H = u.height;
  J.shoulderL.rotation.z = -0.5; J.shoulderR.rotation.z = 0.5;
  if (J.shield) { J.shield.position.set(-u.height * 0.08, u.height * 0.15, u.height * 0.41);
    J.shield.rotation.set(0.04, 0.18, 0.04);
    J.shoulderL.rotation.x = -1.05; J.shoulderL.rotation.z = 0.2;
    J.elbowL.rotation.x = -0.3; }
  if (J.pick) J.pick.rotation.x = 1.6;
  J.torso.rotation.x = 0.32; J.head.rotation.x = -0.18;
  J.hipL.rotation.x = -0.95; J.kneeL.rotation.x = 0.55; J.footL.rotation.x = 0.4;
  J.hipR.rotation.x = 0.75; J.kneeR.rotation.x = 1.15; J.footR.rotation.x = -0.5;
  J.shoulderL.rotation.x = 0.85; J.elbowL.rotation.x = -1.15;
  J.shoulderR.rotation.x = -0.9; J.elbowR.rotation.x = -1.3;
  u.group.position.y = H * 0.05;
  pinStaff(u);
}
function poseCarry(u) {
  resetPose(u); var J = u.joints;
  J.torso.rotation.x = 0.14;
  if (u.type === "knight" || u.type === "brute") {
    J.shoulderL.rotation.x = -1.2; J.shoulderL.rotation.z = 0.15; J.elbowL.rotation.x = -0.2;
    if (J.shield) { J.shield.position.set(-u.height * 0.03, u.height * 0.17, u.height * 0.45);
      J.shield.rotation.set(0.03, 0.1, 0); }
    J.shoulderR.rotation.x = -2.85; J.shoulderR.rotation.z = -0.25; J.elbowR.rotation.x = -0.3;
  } else if (u.type === "wizard") {
    J.shoulderR.rotation.x = -0.35; J.elbowR.rotation.x = -0.5;
    J.shoulderL.rotation.x = -1.5; J.shoulderL.rotation.z = 0.65; J.elbowL.rotation.x = -0.4;
    J.head.rotation.y = -0.5;
  } else if (u.type === "dwarf") {
    J.shoulderL.rotation.x = 0.7; J.elbowL.rotation.x = -1.1;
    J.shoulderR.rotation.x = -0.8; J.elbowR.rotation.x = -1.2;
    if (J.pick) J.pick.rotation.x = 1.7;
    J.torso.rotation.x = 0.24;
  } else {
    if (J.dagger) J.dagger.rotation.x = Math.PI;
    J.shoulderL.rotation.x = -2.75; J.shoulderL.rotation.z = 0.4; J.elbowL.rotation.x = -0.35;
    J.shoulderR.rotation.x = -2.75; J.shoulderR.rotation.z = -0.4; J.elbowR.rotation.x = -0.35;
  }
  J.hipL.rotation.x = -0.55; J.kneeL.rotation.x = 0.4;
  J.hipR.rotation.x = 0.45; J.kneeR.rotation.x = 0.8;
  pinStaff(u);
}
function poseBlock(u) { /* knight */
  resetPose(u); var J = u.joints;
  J.torso.rotation.y = 0.35; J.torso.rotation.x = 0.12; J.head.rotation.x = 0.14;
  J.shoulderL.rotation.x = -1.2; J.shoulderL.rotation.z = 0.15; J.elbowL.rotation.x = -0.2;
  if (J.shield) { J.shield.position.set(-u.height * 0.03, u.height * 0.17, u.height * 0.45);
    J.shield.rotation.set(0.03, 0.1, 0); }
  J.shoulderR.rotation.x = 0.5; J.elbowR.rotation.x = -0.9;
  J.hipL.rotation.x = -0.4; J.kneeL.rotation.x = 0.35;
  J.hipR.rotation.x = 0.5; J.kneeR.rotation.x = 0.55;
}
function poseCast(u) { /* wizard */
  resetPose(u); var J = u.joints;
  J.torso.rotation.x = -0.08; J.head.rotation.x = -0.22;
  J.shoulderR.rotation.x = -2.5; J.shoulderR.rotation.z = -0.35; J.elbowR.rotation.x = -0.3;
  J.shoulderL.rotation.x = -1.7; J.shoulderL.rotation.z = 0.7; J.elbowL.rotation.x = -0.5;
  J.hipL.rotation.x = -0.25; J.hipR.rotation.x = 0.3; J.kneeR.rotation.x = 0.4;
  pinStaff(u);
}
function poseThrow(u) { /* dwarf relay throw */
  resetPose(u); var J = u.joints;
  J.torso.rotation.y = -0.4; J.torso.rotation.x = 0.1;
  J.shoulderR.rotation.x = -2.9; J.elbowR.rotation.x = -0.4;
  if (J.pick) J.pick.rotation.x = 2.2;
  J.shoulderL.rotation.x = 0.6; J.elbowL.rotation.x = -0.7;
  J.hipL.rotation.x = -0.5; J.kneeL.rotation.x = 0.45;
  J.hipR.rotation.x = 0.4; J.kneeR.rotation.x = 0.6;
}
function poseSneak(u) { /* cutpurse */
  resetPose(u); var J = u.joints, H = u.height;
  J.torso.rotation.x = 0.55; J.head.rotation.x = -0.4; J.head.rotation.y = 0.45;
  J.shoulderL.rotation.x = 0.7; J.elbowL.rotation.x = -1.4;
  J.shoulderR.rotation.x = -0.6; J.elbowR.rotation.x = -1.1;
  J.hipL.rotation.x = -0.8; J.kneeL.rotation.x = 0.9;
  J.hipR.rotation.x = 0.55; J.kneeR.rotation.x = 1.0;
  u.group.position.y = -H * 0.04;
}
var POSES = { idle: poseIdle, run: poseRun, carry: poseCarry, block: poseBlock,
  cast: poseCast, throw: poseThrow, sneak: poseSneak };

window.DHModels = { build: function (type) {
    var u = BUILDERS[type](); u.triCount = triCount(u.group); return u;
  }, poses: POSES, coin: makeCoin, triCount: triCount };
})();
