// Gait proof for the model animals: node ser-gait.mjs [species ...] [--out dir] [--sec 2.5] [--fps 24] [--w 640] [--h 360]
//   [--views side-near,q34-mid,...] [--metric] [--mode walk|trot|stalk|run] [--nograss] [--noloco] [--bone] [--set json]
// Each animal is set walking a clear straight line on the plain (the others hidden). --metric runs it without drawing and
// reports, from the feet bones themselves, every stance: how far the foot drifts on the ground while it bears weight (cm), the
// footfall order and limb phase, and the duty factor. Without --metric it records each view as an mp4 (and a gif): side and
// three-quarter front, near (about 2.4 body lengths) and mid (about 6), from a still camera that pans with the animal.
import path from "node:path";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const OUT = opt("--out", "/tmp/sergait"), SEC = +opt("--sec", 2), FPS = +opt("--fps", 15), W = +opt("--w", 480), H = +opt("--h", 270);
const VIEWS = opt("--views", "side-near,q34-near,side-mid,q34-mid").split(","), MODE = opt("--mode", "walk"), METRIC = argv.includes("--metric");
const VAL = ["--out", "--sec", "--fps", "--w", "--h", "--views", "--mode", "--set"];
// animal index in the herd (57-agents.js build order), the ones shown with it (a calf at its mother's side), and the one walked
const SP = {ele: {i: 0, solo: [0, 1]}, calf: {i: 1, solo: [0, 1], walk: 0}, gir: {i: 2}, zeb: {i: 3}, bufB: {i: 6}, bufF: {i: 8},
  bufC: {i: 12, solo: [9, 12], walk: 9}, lion: {i: 13}, lioness: {i: 14},
  imp: {i: 15}, impF: {i: 16}, crane: {i: 17, solo: [17, 18]}};
const want = argv.filter((a, i) => !a.startsWith("--") && !VAL.includes(argv[i - 1]));
const list = want.length ? want : Object.keys(SP);
fs.mkdirSync(OUT, {recursive: true});

const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {w: W, h: H, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 300000, polling: 500});
await page.evaluate(() => {document.body.classList.add("col", "snc");const s = document.createElement("style");s.textContent = ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}";document.head.appendChild(s)});
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2");let cur = null, drew = false;window.__fr = 0;
  const bf = gl.bindFramebuffer.bind(gl), da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl);
  gl.bindFramebuffer = (a, b) => {cur = b;return bf(a, b)};gl.drawArrays = (...a) => {if (cur === null) drew = true;return da(...a)};gl.drawElements = (...a) => {if (cur === null) drew = true;return de(...a)};
  const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const frames = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 600000, polling: 50}, f0 + n)};
await sleep(1500);
// --noloco: the clips' own walk, as before the stepped walk (56h-loco.js)
// --set '{"giraffe":{"lam":.9}}': the stepped walk's parameters (56h-loco.js) changed for this run, to try them without a build
if (argv.includes("--bones")) await page.evaluate(() => {window.__bones = 1});
if (opt("--set", null)) await page.evaluate(j => {const L = window.__serQA().LOCO, o = JSON.parse(j);for (const k in o) Object.assign(L[k], o[k])}, opt("--set", null));
if (argv.includes("--noloco")) await page.evaluate(() => window.__serQA().loco(0));

// page side: put the walker at the start of the longest clear straight line near it and set it off along it
const setup = (cfg, mode, nograss) => {
  // the eye kept beside the walker, so it is drawn (and its feet planted) at the level a close look gets
  const eyeAt = window.__eyeAt = (r0, side, dist) => {const d = Math.min(r0.len * (dist === "near" ? 2.4 : 4.2), dist === "near" ? 8 : 14), m = r0.L * .32, cx = r0.x0 + Math.sin(r0.h) * m, cz = r0.z0 + Math.cos(r0.h) * m,
    an = r0.sd[side + dist], ah = side === "side" ? 0 : r0.len * 1.5;
    return [cx + Math.sin(r0.h) * ah + Math.sin(r0.h + an) * d, cz + Math.cos(r0.h) * ah + Math.cos(r0.h + an) * d]};
  const follow = window.__follow = (Q, a) => {const d = (a.md ? a.md.C.len : 1.5) * a.s * 2.4;Q.lookAt(a.x + Math.cos(a.yaw) * d, Q.gS(a.x, a.z) + a.s, a.z - Math.sin(a.yaw) * d, a.x, Q.gS(a.x, a.z) + .6 * a.s, a.z);Q.lod && Q.lod()};
  const Q = window.__serQA(), wi = cfg.walk != null ? cfg.walk : cfg.i, a = Q.AG[wi], s = a.s;
  Q.freeze(true);Q.tod("day");Q.hour(null);Q.solo(cfg.solo || [cfg.i]);
  for (const c of Q.GRASS.chunks) c.visible = !nograss;
  const spd = mode === "run" ? a.sp.chase || a.sp.trot : a.sp.walk * (mode === "trot" ? 1.9 : mode === "stalk" ? .55 : 1);
  // long enough for the warm-up and the measure (or the clip) at this pace, short of the slowing at its end
  const r = a.r + .35;let L = Math.max((a.k === "elephant" || a.k === "giraffe" ? 11 : 9) * Math.max(.7, s), spd * (mode === "run" ? (a.k === "elephant" || a.k === "giraffe" ? 6 : 4) : 7.5) + 1.5);
  const keep = cfg.solo || [cfg.i], oth = Q.AG.filter((b, j) => !keep.includes(j));
  // the others are hidden but still stand where they stood, so the line keeps clear of them (a little less if the island is short of room)
  let gap = 2.5;
  const ok = (x0, z0, h) => {for (let d = 0; d <= L + 2; d += .4) {const x = x0 + Math.sin(h) * d, z = z0 + Math.cos(h) * d;if (Q.clear(x, z, a.lion) < r || oth.some(b => Math.hypot(b.x - x, b.z - z) < b.r + r + gap)) return false}return true};
  let best = null;
  if (!window.__gl) window.__gl = {};
  best = window.__gl[wi + mode];
  const L0 = L;
  for (const [lk, g] of [[1, 2.5], [.8, 1], [.62, .5]]) {if (best) break;L = Math.max(L0 * lk, spd * 3.2 + 1.5);gap = g;
  for (let rr = 0; rr < 45 && !best; rr += 1.5) for (let k = 0; k < 24 && !best; k++) {const an = k / 24 * Math.PI * 2, x0 = a.x + Math.cos(an) * rr, z0 = a.z + Math.sin(an) * rr;
    for (let j = 0; j < 16; j++) {const h = j / 16 * Math.PI * 2;if (ok(x0, z0, h)) {best = [x0, z0, h, L];break}}}}
  if (!best) return "no line";
  L = best[3];
  window.__gl[wi + mode] = best;
  const [x0, z0, h] = best;
  const start = (b, dx, dz) => {b.x = x0 + dx;b.z = z0 + dz;b.yaw = h;b.down = 0;b.roll = 0;b.v = spd;b.w = 0};
  start(a, 0, 0);
  if (cfg.walk != null) {const c = Q.AG[cfg.i], f = [Math.sin(h), Math.cos(h)];start(c, -f[0] * 1.4 * a.s + f[1] * 1.8 * a.s, -f[1] * 1.4 * a.s - f[0] * 1.8 * a.s)}
  Q.act(wi, "wander");a.act.dur = 9e9;a.path = [[x0 + Math.sin(h) * L, z0 + Math.cos(h) * L]];a.pi = 0;a.spd = spd;a.fy = null;
  if (mode === "stalk" && a.lion) a.act.stalk = 1;
  // into the stride before anything is drawn or measured
  for (let n = 0; n < (mode === "run" ? 40 : 75); n++) {follow(Q, a);Q.step(1, 1 / 30);a.path = [[x0 + Math.sin(h) * L, z0 + Math.cos(h) * L]];a.pi = 0}
  Q.lod && Q.lod();
  // which side of the line each eye stands on: the one with the clearer sight of the walk (no trunk or rock between)
  // the frame: the body's length or its height to the head, whichever is more
  let len = a.md ? a.md.C.len * s : 1;
  if (a.md && a.md.head) {a.md.G.updateMatrixWorld(true);const v = new (Q.De.position.constructor)().setFromMatrixPosition(a.md.head.matrixWorld);Q.W.worldToLocal(v);
    len = Math.max(len * 1.25, (v.y - Q.gS(a.x, a.z)) * 1.05, Math.hypot(v.x - a.x, v.z - a.z) * 2)}
  const sd = {};
  // each eye where it sees the walk clear: no trunk, rock or rise of the ground between, and standing on the plain itself
  const g0 = Q.gS(x0, z0);
  for (const v of ["side", "q34"]) for (const dist of ["near", "mid"]) {let bs = 0, bv = -1e9;
    const cands = v === "side" ? [90, -90, 75, -75, 105, -105, 60, -60, 120, -120] : [40, -40, 55, -55, 28, -28, 70, -70];
    for (const dg of cands) {const an = dg * Math.PI / 180, e = eyeAt({x0, z0, h, L, len, sd: {[v + dist]: an}}, v, dist), m = L * .32, cx = x0 + Math.sin(h) * m, cz = z0 + Math.cos(h) * m;
      const ge = Q.gS(e[0], e[1]), ey = ge + len * (dist === "near" ? .3 : .45), ty = Q.gS(cx, cz) + len * .32;let mn = 9;
      for (let k = 0; k <= 24; k++) {const t = .02 + k * .038, x = e[0] + (cx - e[0]) * t, z = e[1] + (cz - e[1]) * t, y = ey + (ty - ey) * t;
        mn = Math.min(mn, Q.clear(x, z, 1));if (Q.gS(x, z) > y - .1) mn -= 3;if (Q.rkH(x, z) > y - .3) mn -= 3;
        for (const tr of Q.TREES) if (Math.hypot(x - tr.x, z - tr.z) < tr.r * .95 && y > Q.gS(tr.x, tr.z) + tr.h * .4) mn -= 2}
      if (Math.abs(ge - g0) > 1.5) mn -= 5;if (!Q.inIsland(e[0], e[1], 6)) mn -= 20;for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (Math.abs(Q.gS(e[0] + dx, e[1] + dz) - ge) > 1.2) mn -= 5;const sc = mn - Math.abs(Math.abs(dg) - (v === "side" ? 90 : 40)) * .01;
      if (sc > bv) {bv = sc;bs = an}}
    sd[v + dist] = bs}
  return {x0, z0, h, L, spd, len, sd};
};

// the feet, each step: on the ground when the foot bone is within a few centimetres of its standing height over the ground
const measure = (cfg, sec) => {
  const follow = window.__follow, Q = window.__serQA(), a = Q.AG[cfg.i], D = a.md, dt = 1 / 60, N = Math.round(sec / dt);
  const W = Q.W, V = Q.De.position.constructor, v = new V(), v2 = new V(), sc = new V(), qa = Q.De.quaternion.clone(), qb = qa.clone(), qc = qa.clone(), BONE = cfg.bone;
  const feet = D ? D.rig.feet.map(f => ({b: f.F, hind: f.hind, side: f.side, h0: f.h0 * a.s, seg: null, drift: [], td: []})) :
    a.legs.map((L, i) => ({L, hind: i === 0, side: i ? -1 : 1, seg: null, drift: [], td: []}));
  const tol = .015 * (D ? D.C.len : 1) * a.s;
  const x0 = a.x, z0 = a.z;
  const vs = [];
  for (let n = 0; n < N; n++) {follow(Q, a);Q.step(1, dt);vs.push(a.v);
    for (const f of feet) {let x, y, z, on;
      // the sole: the point the standing pose has on the ground under the foot bone, carried by the bone's turn (a hoof that rolls
      // in stance slides its sole even with the bone held)
      if (f.b) {D.G.updateMatrixWorld(true);const rf = D.rig.feet.find(r => r.F === f.b);
        f.b.matrixWorld.decompose(v, qa, sc);D.G.matrixWorld.decompose(v2, qb, sc);const sG = sc.x;
        v2.set(0, -rf.h0 * sG / a.s * a.s, 0).applyQuaternion(qc.copy(rf.qF).invert()).applyQuaternion(qa);
        v.setFromMatrixPosition(f.b.matrixWorld);if (!BONE) v.add(v2);W.worldToLocal(v);x = v.x;y = v.y;z = v.z;on = y - Q.gS(x, z) < (BONE ? f.h0 : 0) + tol}
      else {x = f.L.F.x;z = f.L.F.z;on = !f.L.sw}
      if (f.b) {const rf = D.rig.feet.find(r => r.F === f.b), C = rf.ch[rf.k + 1], ang = (p, q) => {p.updateMatrixWorld(true);v.setFromMatrixPosition(p.matrixWorld);v2.setFromMatrixPosition(q.matrixWorld);
          W.worldToLocal(v);W.worldToLocal(v2);return Math.acos(Math.max(-1, Math.min(1, (v.y - v2.y) / Math.max(1e-6, v.distanceTo(v2))))) * 57.3};
        f.tib = Math.max(f.tib || 0, ang(rf.B, C));f.can = Math.max(f.can || 0, ang(C, rf.F))}
      if (on) f.c = (f.c || 0) + 1;
      // skate: ground covered by a foot while it is on the ground, against the ground the body covers
      if (on && f.pon) f.sk = (f.sk || 0) + Math.hypot(x - f.px, z - f.pz);f.pon = on;f.px = x;f.pz = z;
      if (on) {if (!f.seg) {f.seg = {x, z, m: 0, n: 0};f.td.push(n * dt)}f.seg.m = Math.max(f.seg.m, Math.hypot(x - f.seg.x, z - f.seg.z));f.seg.n++}
      else if (f.seg) {if (f.seg.n > 3) f.drift.push(f.seg.m);f.seg = null}}}
  const T = a.md ? a.md.lc && a.md.lc.T : null;
  // stride period from the hind feet's touchdowns; footfalls in one stride, from the first left hind
  const per = feet.map(f => {const t = f.td;return t.length > 2 ? (t[t.length - 1] - t[1]) / (t.length - 2) : null}).filter(Boolean);
  const P = per.length ? per.reduce((p, q) => p + q, 0) / per.length : null;
  const name = f => (f.hind ? "H" : "F") + (f.side > 0 ? "L" : "R");
  const all = feet.flatMap(f => f.drift), srt = all.slice().sort((p, q) => p - q);
  const LH = feet.find(f => f.hind && f.side > 0);
  let order = null, phase = null;
  if (P && LH && LH.td.length > 2) {const t0 = LH.td[1];phase = {};for (const f of feet) {const t = f.td.find(t => t >= t0 - 1e-6);if (t != null) phase[name(f)] = +(((t - t0) / P) % 1).toFixed(2)}
    order = Object.entries(phase).sort((p, q) => p[1] - q[1]).map(e => e[0]).join("-")}
  const vm = vs.reduce((p, q) => p + q, 0) / vs.length;
  return {sp: a.geo, act: a.act && a.act.k, v: +vm.toFixed(2), stride: P && +P.toFixed(2), strideLen: P && +(P * vm).toFixed(2), order, phase,
    driftCm: {mean: all.length ? +(all.reduce((p, q) => p + q, 0) / all.length * 100).toFixed(1) : null, p90: srt.length ? +(srt[Math.floor(srt.length * .9)] * 100).toFixed(1) : null, max: srt.length ? +(srt[srt.length - 1] * 100).toFixed(1) : null, n: all.length},
    perFoot: Object.fromEntries(feet.map(f => [name(f), {cm: f.drift.length ? +(Math.max(...f.drift) * 100).toFixed(1) : null, steps: f.td.length, duty: +((f.c || 0) / N).toFixed(2), tibDeg: f.tib && Math.round(f.tib), canDeg: f.can && Math.round(f.can)}])), T,
    skate: +(feet.reduce((p, f) => p + (f.sk || 0), 0) / feet.length / Math.max(.01, Math.hypot(a.x - x0, a.z - z0)) * 100).toFixed(1)};
};

const res = {};
for (const k of list) {
  const cfg = SP[k];if (!cfg) {console.log("no species", k);continue}
  if (METRIC) {
    const r0 = await page.evaluate(setup, cfg, MODE, false);if (typeof r0 === "string") {console.log(k, r0);continue}
    const m = await page.evaluate(measure, {...cfg, bone: argv.includes("--bone")}, MODE === "run" ? (/^(ele|gir)$/.test(k) ? 4.2 : 2.5) : /^(ele|calf|gir)$/.test(k) ? 6 : 4);res[k] = m;console.log(k, JSON.stringify(m));continue}
  for (const view of VIEWS) {
    const [side, dist] = view.split("-");
    const r0 = await page.evaluate(setup, cfg, MODE, argv.includes("--nograss"));if (typeof r0 === "string") {console.log(k, r0);break}
    const dir = path.join(OUT, `f_${k}_${view}`);fs.rmSync(dir, {recursive: true, force: true});fs.mkdirSync(dir, {recursive: true});
    const N = Math.round(SEC * FPS);
    for (let n = 0; n < N; n++) {
      await page.evaluate((cfg, r0, side, dist, first, dt) => {
        const Q = window.__serQA(), a = Q.AG[cfg.i], w = Q.AG[cfg.walk != null ? cfg.walk : cfg.i];
        if (!first) {Q.step(1, dt);w.path = [[r0.x0 + Math.sin(r0.h) * r0.L, r0.z0 + Math.cos(r0.h) * r0.L]];w.pi = 0}
        // a still eye beside the middle of the walk (side) or ahead of it at 40 degrees (q34), panning to keep the body centred
        // at the run the eye travels with the body (a tracking shot), level with it, rather than letting it run out of the frame
        const rt = r0.spd > a.sp.walk * 1.6 ? {...r0, x0: a.x - Math.sin(r0.h) * r0.L * .32, z0: a.z - Math.cos(r0.h) * r0.L * .32} : r0;
        const [ex, ez] = window.__eyeAt(rt, side, dist);
        const ty = Q.gS(a.x, a.z) + r0.len * .32;
        const ey = rt === r0 ? Q.gS(ex, ez) + r0.len * (dist === "near" ? .3 : .45) : Math.max(Q.gS(ex, ez), Q.gS(a.x, a.z)) + r0.len * .42;
        Q.lookAt(ex, ey, ez, a.x, ty, a.z);Q.lod && Q.lod();
        // --bones: each leg's chain drawn over the frame (left hind red, right hind orange, left fore blue, right fore cyan)
        if (window.__bones && a.md) {let c = document.getElementById("__bc");if (!c) {c = document.createElement("canvas");c.id = "__bc";c.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:99";document.body.appendChild(c)}
          c.width = innerWidth;c.height = innerHeight;const g = c.getContext("2d"), V = Q.De.position.constructor;a.md.G.updateMatrixWorld(true);Q.De.updateMatrixWorld(true);
          const pr = b => {const v = new V().setFromMatrixPosition(b.matrixWorld).project(Q.De);return [(v.x + 1) / 2 * c.width, (1 - v.y) / 2 * c.height]};
          for (const f of a.md.rig.feet) {g.strokeStyle = f.hind ? (f.side > 0 ? "#f00" : "#f90") : (f.side > 0 ? "#00f" : "#0ff");g.lineWidth = 2;g.beginPath();
            [...f.ch, f.F].forEach((b, i) => {const [x, y] = pr(b);i ? g.lineTo(x, y) : g.moveTo(x, y)});g.stroke()}}}, cfg, r0, side, dist, n === 0, 1 / FPS);
      await frames(1);
      await page.screenshot({path: path.join(dir, String(n).padStart(4, "0") + ".png")});
    }
    const mp4 = path.join(OUT, `${k}_${view}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", mp4]);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%04d.png"), "-vf", `fps=${Math.min(FPS, 15)},scale=${Math.min(W, 480)}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer`, path.join(OUT, `${k}_${view}.gif`)]);
    console.log("video", mp4);
  }
}
if (METRIC) fs.writeFileSync(path.join(OUT, `gait-${MODE}.json`), JSON.stringify(res, null, 1));
await browser.close();srv.close();
