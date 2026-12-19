// The frame pacing's fence bookkeeping (CYpace in src/app.js), run on its own in Node against a fake WebGL2 context whose
// fences signal on a simulated clock. The source is taken from app.js as it stands (or --src, e.g. main's), so a fast GPU, a
// slow one, the page turn's pause, __cyHold, a hidden tab and the desert's first-frame fence are checked on the real code.
//   node tools/e2e/pace-unit.mjs [--src file] [--expect fixed|buggy]
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(arg("src", path.resolve(HERE, "../../src/app.js")), "utf8");
const EXPECT = arg("expect", "fixed");
const a = SRC.indexOf("const CYpace=(()=>{"), b = SRC.indexOf("skip.T=skip.S=0;skip.ok=ok;return skip})();", a);
if (a < 0 || b < 0) {console.error("CYpace not found");process.exit(2)}
const BODY = SRC.slice(a, b) + "skip.T=skip.S=0;skip.ok=ok;return skip})();return CYpace;";

function make() {
  const clock = {t: 0};
  class GL2 {
    constructor() {this.SYNC_GPU_COMMANDS_COMPLETE = 1;this.SYNC_STATUS = 2;this.SIGNALED = 3;this.UNSIGNALED = 4;this.RENDERER = 5;this.gpuMs = 5;this.busyUntil = 0;this.alive = 0}
    fenceSync() {const s = {done: Math.max(clock.t, this.busyUntil) + this.gpuMs};this.busyUntil = s.done;this.alive++;return s}
    getSyncParameter(s) {return clock.t >= s.done ? this.SIGNALED : this.UNSIGNALED}
    deleteSync(s) {if (s && !s.gone) {s.gone = 1;this.alive--}}
    isContextLost() {return false}
    getExtension() {return null}
    getParameter() {return "Apple GPU"}
    flush() {}
  }
  const gl = new GL2(), docL = {}, canL = {};
  const window = {CY: {cur: "def"}};
  const document = {addEventListener: (k, f) => {(docL[k] = docL[k] || []).push(f)}};
  const env = {
    Cn: {getContext: () => gl, domElement: {addEventListener: (k, f) => {(canL[k] = canL[k] || []).push(f)}}},
    WebGL2RenderingContext: GL2, window, document, performance: {now: () => clock.t},
    Qc: "def", CYdesert: {on: false}, CYq: {first() {window.__first = (window.__first || 0) + 1}}, CYP: {hold: () => false}, CYser: {d: 1}
  };
  const names = Object.keys(env);
  const pace = new Function(...names, BODY)(...names.map(k => env[k]));
  /* the app's animation loop as far as the pacing goes: __cyHold skips the pacing altogether (marking the queue stale where the
     build has that), otherwise a frame is drawn and fenced when the pacing allows */
  let drawn = 0;
  const frame = () => {if (window.__cyHold) {pace.stale && pace.stale();return}if (!pace()) {pace.f();drawn++}};
  const run = (ms, hidden = false) => {for (const e = clock.t + ms; clock.t < e;) {clock.t += 16;if (!hidden) frame()}};
  const vis = () => {for (const f of docL.visibilitychange || []) f()};
  const slow = () => pace.sw() || pace.S > 500 || pace.age() > 500;
  return {pace, gl, window, clock, run, vis, slow, drawnSince: () => {const d = drawn;drawn = 0;return d}};
}

const results = [];
const check = (name, ok, info) => {results.push({name, ok, info});console.log(`${ok ? "ok  " : "FAIL"} ${name}${info ? "  " + JSON.stringify(info) : ""}`)};

/* a fast GPU (5 ms a frame), the page turn's overlay up for 1.5 s with a frame on the GPU as it starts */
{const s = make();s.run(1000);s.pace.f();s.window.__cyTurn = 1;s.run(1500);s.window.__cyTurn = 0;s.drawnSince();s.run(1000);
  const d = s.drawnSince();check("page turn pause: fast GPU not read as slow", !s.slow() && s.pace.T < 100, {T: Math.round(s.pace.T), S: Math.round(s.pace.S), slow: s.slow()});
  check("page turn pause: frames go on drawing after it (no 3T hold)", d > 50, {framesIn1s: d})}
/* the same while the cover's fade holds the scene (__cyFade) */
{const s = make();s.run(1000);s.pace.f();s.window.__cyFade = 1;s.run(2400);s.window.__cyFade = 0;s.drawnSince();s.run(1000);
  check("cover fade pause: fast GPU not read as slow, no hold", !s.slow() && s.drawnSince() > 50, {T: Math.round(s.pace.T), S: Math.round(s.pace.S)})}
/* __cyHold: the loop does not call the pacing at all for 2 s */
{const s = make();s.run(1000);s.pace.f();s.window.__cyHold = 1;s.run(2000);s.window.__cyHold = 0;s.drawnSince();s.run(1000);
  check("__cyHold pause: fast GPU not read as slow, no hold", !s.slow() && s.drawnSince() > 50, {T: Math.round(s.pace.T), S: Math.round(s.pace.S)})}
/* a hidden tab: no animation frames for 20 s (the browser's), visibilitychange on hide and on show */
{const s = make();s.run(1000);s.pace.f();s.vis();s.run(20000, true);s.vis();s.drawnSince();s.run(1000);
  check("hidden tab 20 s: not read as slow, no 3x20 s hold on return", !s.slow() && s.drawnSince() > 50, {T: Math.round(s.pace.T), S: Math.round(s.pace.S)});
  check("hidden tab: no fence left behind", s.gl.alive <= 2, {alive: s.gl.alive})}
/* a GPU that really is slow (1.2 s a frame) is still read as slow and held for three times that, pauses or not */
{const s = make();s.gl.gpuMs = 1200;s.run(3000);
  check("slow GPU: still read as slow", s.slow() && s.pace.T >= 1000, {T: Math.round(s.pace.T), S: Math.round(s.pace.S)});
  s.drawnSince();s.run(2000);check("slow GPU: still held after a slow frame", s.drawnSince() <= 2, {})}
/* a fast GPU without pauses: nothing changed */
{const s = make();s.run(3000);check("fast GPU, no pause: one frame deep, T as measured", !s.slow() && s.pace.T < 40 && s.drawnSince() > 150, {T: Math.round(s.pace.T)})}
/* the desert's first frame on its own fence (__cyDF) is still reported after the tab was hidden while it was on the GPU */
{const s = make();s.window.CY.cur = "desert";s.window.__cyVeil = 1;s.pace();s.window.__cyDF = -1;s.gl.gpuMs = 300;s.pace.f();s.vis();s.clock.t += 1000;s.vis();s.pace();
  check("desert first-frame fence kept across a hidden tab", s.window.__cyDF > 0 && s.window.__first === 1, {DF: s.window.__cyDF, first: s.window.__first})}

const bad = results.filter(r => !r.ok).map(r => r.name);
if (EXPECT === "fixed") {if (bad.length) {console.error(`${bad.length} failed`);process.exit(1)}console.log("all passed")}
else {console.log(`expected the bug: ${bad.length} failed (${bad.join("; ")})`);process.exit(bad.length ? 0 : 1)}
