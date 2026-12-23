// Injected before any page script (Playwright addInitScript). Counts what every WebGL context on the page does, whichever
// renderer owns it (the app's, the desert's, the sea's, the page turn's): draw calls and triangles per frame, programs
// compiled and linked and the time the page waits on them, texture and buffer uploads (bytes and time) and the GPU bytes
// alive, plus one record per animation frame so long frames can be matched with the GL work inside them. Works the same in
// WebKit and Chromium (nothing here needs CDP).
(() => {
  if (window.__glp) return;
  const now = () => performance.now();
  const C = {draws: 0, tris: 0, inst: 0, link: 0, compile: 0, progSyncMs: 0, upMs: 0, upBytes: 0, bufMs: 0, bufBytes: 0,
    readMs: 0, drawMs: 0, progs: 0, texBytes: 0, bufAlive: 0, texN: 0, ctx: 0, cpl: 0, cplMs: 0, intro: 0, introMs: 0, syncW: 0, syncN: 0, blk: 0};
  const P = window.__glp = {C, frames: [], marks: [], lt: [], slow: [], lk: [], renderer: "", t0: now()};
  const src = new WeakMap(), att = new WeakMap();
  /* a GL call that held the page over 40 ms: where it was called from (WebKit has no profiler here; this is its attribution).
     Chromium keeps 10 frames of a stack by default, which end inside three.js: the limit is raised for this capture only */
  const slow = (n, t0) => {const d = now() - t0;if (!(d > 40 && P.slow.length < 400)) return;
    const l = Error.stackTraceLimit, up = !(l >= 64);let L;
    if (up) Error.stackTraceLimit = 64;try {L = (new Error().stack || "").split("\n")} finally {if (up) Error.stackTraceLimit = l}
    const i = /^Error\b/.test(L[0]) ? 3 : 2;
    P.slow.push({n, ms: Math.round(d), t: Math.round(t0), st: L.slice(i, i + 16).map(x => x.trim().replace(/https?:\/\/[^/]+\//, "")).join(" < ")})};
  const tex = new WeakMap(), buf = new WeakMap(), bound = new WeakMap();
  const st = gl => {let s = bound.get(gl);if (!s) {s = {unit: 0, t: {}, b: {}};bound.set(gl, s)}return s};
  const triN = (mode, n) => mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0;
  const texSet = (gl, target, bytes) => {const s = st(gl), k = s.unit + ":" + (target === gl.TEXTURE_CUBE_MAP_POSITIVE_X || (target > 34068 && target < 34075) ? gl.TEXTURE_CUBE_MAP : target), t = s.t[k];
    if (!t) return;const o = tex.get(t) || 0;tex.set(t, bytes);C.texBytes += bytes - o};
  const dim = a => {for (const x of a) if (x && typeof x === "object" && ("width" in x || "videoWidth" in x)) return [x.videoWidth || x.naturalWidth || x.width || 0, x.videoHeight || x.naturalHeight || x.height || 0];return null};
  /* P.pending(): how many of the page's programs the driver has not reported linked yet, asked with the browser's own call (no
     counter above sees it). 0 where the driver cannot say (no KHR_parallel_shader_compile). The extension is asked for on each
     context: the query is an invalid enum on one that never did (the page turn's), and its program would count for good */
  const rawGP = [window.WebGLRenderingContext, window.WebGL2RenderingContext].map(K => K && K.prototype.getProgramParameter), unl = new Map();
  P.pending = () => {if (!P.par) {unl.clear();return 0}
    for (const [p, gl] of unl) if (gl.isContextLost() || !gl.getExtension("KHR_parallel_shader_compile") ||
      rawGP[window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext ? 1 : 0].call(gl, p, 0x91B1)) unl.delete(p);
    return unl.size};
  function wrap(proto) {
    if (!proto) return;
    const W = (name, f) => {const o = proto[name];if (o) proto[name] = function (...a) {return f.call(this, o, a)}};
    W("drawArrays", function (o, a) {C.draws++;C.tris += triN(a[0], a[2]);const t = now();try {return o.apply(this, a)} finally {C.drawMs += now() - t;slow("drawArrays", t)}});
    W("drawElements", function (o, a) {C.draws++;C.tris += triN(a[0], a[1]);const t = now();try {return o.apply(this, a)} finally {C.drawMs += now() - t;slow("drawElements", t)}});
    W("drawArraysInstanced", function (o, a) {C.draws++;C.inst += a[3];C.tris += triN(a[0], a[2]) * a[3];const t = now();try {return o.apply(this, a)} finally {C.drawMs += now() - t;slow("drawArraysInstanced", t)}});
    W("drawElementsInstanced", function (o, a) {C.draws++;C.inst += a[4];C.tris += triN(a[0], a[1]) * a[4];const t = now();try {return o.apply(this, a)} finally {C.drawMs += now() - t;slow("drawElementsInstanced", t)}});
    W("drawRangeElements", function (o, a) {C.draws++;C.tris += triN(a[0], a[3]);const t = now();try {return o.apply(this, a)} finally {C.drawMs += now() - t;slow("drawRangeElements", t)}});
    W("compileShader", function (o, a) {C.compile++;return o.apply(this, a)});
    W("linkProgram", function (o, a) {C.link++;return o.apply(this, a)});
    W("createProgram", function (o, a) {C.progs++;return o.apply(this, a)});
    W("deleteProgram", function (o, a) {if (a[0]) C.progs--;unl.delete(a[0]);return o.apply(this, a)});
    for (const n of ["getProgramParameter", "getShaderParameter", "getProgramInfoLog", "getShaderInfoLog"])
      W(n, function (o, a) {const t = now();try {return o.apply(this, a)} finally {const d = now() - t;C.progSyncMs += d;slow(n, t);
        if (n === "getProgramParameter" && a[1] === 0x91B1) {C.cpl++;C.cplMs += d} else {C.intro++;C.introMs += d}}});
    /* a program's uniforms and attributes read back (three's first getUniforms of each): a synchronous call per uniform */
    for (const n of ["getActiveUniform", "getUniformLocation", "getActiveAttrib", "getAttribLocation"])
      W(n, function (o, a) {const t = now();try {return o.apply(this, a)} finally {C.intro++;C.introMs += now() - t}});
    /* each link with a hash of its shaders' sources: a source the browser has compiled before may come from the GPU's shader cache */
    W("shaderSource", function (o, a) {let x = 2166136261;const s = a[1] || "";for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
      src.set(a[0], (x >>> 0).toString(36));return o.apply(this, a)});
    W("attachShader", function (o, a) {(att.get(a[0]) || att.set(a[0], []).get(a[0])).push(a[1]);return o.apply(this, a)});
    W("linkProgram", function (o, a) {P.lk.push([Math.round(now()), (att.get(a[0]) || []).map(s => src.get(s)).join("+")]);if (P.lk.length > 20000) P.lk.shift();if (a[0]) unl.set(a[0], this);return o.apply(this, a)});
    W("activeTexture", function (o, a) {st(this).unit = a[0];return o.apply(this, a)});
    W("bindTexture", function (o, a) {st(this).t[st(this).unit + ":" + a[0]] = a[1];return o.apply(this, a)});
    W("createTexture", function (o, a) {C.texN++;return o.apply(this, a)});
    W("deleteTexture", function (o, a) {const b = a[0] && tex.get(a[0]);if (b) {C.texBytes -= b;tex.delete(a[0])}if (a[0]) C.texN--;return o.apply(this, a)});
    for (const n of ["texImage2D", "texImage3D", "compressedTexImage2D", "compressedTexImage3D", "texStorage2D", "texStorage3D"])
      W(n, function (o, a) {const t = now();let bytes = 0;
        if (/^compressed/.test(n)) {const d = a[a.length - 1];bytes = d && d.byteLength || 0}
        else if (/^texStorage2D/.test(n)) bytes = a[3] * a[4] * 4 * (a[1] > 1 ? 1.33 : 1);
        else if (/^texStorage3D/.test(n)) bytes = a[3] * a[4] * a[5] * 4;
        else if (n === "texImage3D") bytes = a[3] * a[4] * a[5] * 4;
        else {const d = a.length >= 8 ? [a[3], a[4]] : dim(a);bytes = d ? d[0] * d[1] * 4 : 0}
        try {return o.apply(this, a)} finally {const dt = now() - t;slow(n, t);C.upMs += dt;if (!/^texStorage/.test(n)) C.upBytes += bytes;if (a[1] === 0 || /^texStorage/.test(n)) texSet(this, a[0], bytes)}});
    for (const n of ["texSubImage2D", "texSubImage3D", "compressedTexSubImage2D", "generateMipmap"])
      W(n, function (o, a) {const t = now();let bytes = 0;if (n === "texSubImage2D") {const d = a.length >= 9 ? [a[4], a[5]] : dim(a);bytes = d ? d[0] * d[1] * 4 : 0}
        try {return o.apply(this, a)} finally {C.upMs += now() - t;C.upBytes += bytes}});
    W("bindBuffer", function (o, a) {st(this).b[a[0]] = a[1];return o.apply(this, a)});
    W("bufferData", function (o, a) {const t = now(), b = st(this).b[a[0]], n = typeof a[1] === "number" ? a[1] : a[1] && a[1].byteLength || 0;
      try {return o.apply(this, a)} finally {C.bufMs += now() - t;C.bufBytes += n;if (b) {C.bufAlive += n - (buf.get(b) || 0);buf.set(b, n)}}});
    W("bufferSubData", function (o, a) {const t = now();try {return o.apply(this, a)} finally {C.bufMs += now() - t;C.bufBytes += a[2] && a[2].byteLength || 0}});
    W("deleteBuffer", function (o, a) {const n = a[0] && buf.get(a[0]);if (n) {C.bufAlive -= n;buf.delete(a[0])}return o.apply(this, a)});
    W("readPixels", function (o, a) {const t = now();try {return o.apply(this, a)} finally {C.readMs += now() - t;slow("readPixels", t)}});
    W("linkProgram", function (o, a) {const t = now();try {return o.apply(this, a)} finally {slow("linkProgram", t)}});
    W("getError", function (o, a) {const t = now();try {return o.apply(this, a)} finally {slow("getError", t)}});
    W("clientWaitSync", function (o, a) {const t = now();try {return o.apply(this, a)} finally {slow("clientWaitSync", t)}});
    /* the calls that may wait for the GPU process to catch up with the command stream (WebKit runs WebGL there): the page's
       fences and flushes, timed apart from the draws and uploads */
    for (const n of ["flush", "finish", "fenceSync", "getSyncParameter", "deleteSync"])
      W(n, function (o, a) {const t = now();try {return o.apply(this, a)} finally {const d = now() - t;C.syncW += d;C.syncN++;slow(n, t)}});
  }
  /* window.__glpAudit (shader-audit.mjs sets it before this script; off otherwise, and then nothing below runs): one record per
     linked program in P.au.progs, over the counters above (which stay as they are, P.lk too):
       c context (1, 2, ... in order of creation: the page turn's canvas has its own), t link time, v/f the vertex and the fragment
       source's hash (texts once each in P.au.src), vl/fl their lengths, cp/lk ms in compileShader and linkProgram, s its call
       stack (index into P.au.stacks: "file:line" from the innermost frame, "~" before an async one), n completion polls,
       r when a poll first read true, b the first query that waits for the link [name, start, ms], u first useProgram, x deletion,
       rs when the audit's own sweep first found it linked (kept apart from r: nothing the page does polls those), z what P.au.tag returns at the link */
  function audit() {
    if (!(Error.stackTraceLimit >= 64)) Error.stackTraceLimit = 64; // Chromium's 10 end inside three.js
    const A = P.au = {progs: [], src: Object.create(null), stacks: [], tag: null}, shOf = new WeakMap(), at2 = new WeakMap(), rec = new WeakMap(), live = new Map(), ctx = new WeakMap(), stI = new Map();
    let nctx = 0;
    const ctxOf = gl => {let c = ctx.get(gl);if (!c) ctx.set(gl, c = ++nctx);return c};
    const hash = s => {let x = 2166136261;for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
      let h = (x >>> 0).toString(36);while (h in A.src && A.src[h] !== s) h += "'";A.src[h] = s;return h};
    const stack = () => {const L = [];for (const l of (new Error().stack || "").split("\n")) {const m = /([^/\s(@]+?)(?:\?[^:]*)?:(\d+):\d+\)?$/.exec(l.trim());
        if (m && /\.js$/.test(m[1])) L.push((/^\s*at async /.test(l) ? "~" : "") + m[1].replace(/\.[0-9a-f]{10}\.js$/, ".js") + ":" + m[2])}
      const k = L.join(" ");let i = stI.get(k);if (i === undefined) {i = A.stacks.length;A.stacks.push(k);stI.set(k, i)}return i};
    const r2 = x => Math.round(x * 100) / 100;
    A.rec = p => rec.get(p);
    /* the programs not known to be linked yet, asked with the browser's own call (no counter sees it): the ids of those still
       linking; null where the driver cannot say (no KHR_parallel_shader_compile), and then none are kept for asking */
    A.sweep = () => {if (!P.par) {live.clear();return null}const out = [], t = r2(now());
      for (const [r, [gl, p]] of live) {if (r.r !== undefined || r.rs !== undefined || r.b || gl.isContextLost()) {live.delete(r);continue}
        if (rawGP[window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext ? 1 : 0].call(gl, p, 0x91B1)) {r.rs = t;live.delete(r)} else out.push(r.id)}
      return out};
    for (const K of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      if (!K) continue;const proto = K.prototype, W = (name, f) => {const o = proto[name];proto[name] = function (...a) {return f.call(this, o, a)}};
      W("createShader", function (o, a) {const s = o.apply(this, a);if (s) shOf.set(s, {vs: a[0] === 0x8B31, h: "", l: 0, cp: 0});return s});
      W("shaderSource", function (o, a) {const s = shOf.get(a[0]);if (s) {const x = String(a[1] || "");s.h = hash(x);s.l = x.length}return o.apply(this, a)});
      W("compileShader", function (o, a) {const t = now();try {return o.apply(this, a)} finally {const s = shOf.get(a[0]);if (s) s.cp += now() - t}});
      W("attachShader", function (o, a) {const s = shOf.get(a[1]);if (s) (at2.get(a[0]) || at2.set(a[0], []).get(a[0])).push(s);return o.apply(this, a)});
      W("linkProgram", function (o, a) {const S = at2.get(a[0]) || [], v = S.find(s => s.vs), f = S.find(s => !s.vs), t = now();
        const r = {id: A.progs.length, c: ctxOf(this), t: r2(t), v: v ? v.h : "", f: f ? f.h : "", vl: v ? v.l : 0, fl: f ? f.l : 0, cp: r2(S.reduce((q, s) => q + s.cp, 0)), s: stack(), n: 0};
        if (A.tag) try {r.z = A.tag()} catch {}
        A.progs.push(r);rec.set(a[0], r);live.set(r, [this, a[0]]);const t1 = now();try {return o.apply(this, a)} finally {r.lk = r2(now() - t1)}});
      W("getProgramParameter", function (o, a) {const r = a[0] && rec.get(a[0]);if (!r) return o.apply(this, a);
        if (a[1] === 0x91B1) {const v = o.apply(this, a);if (r.r === undefined) {r.n++;if (v) r.r = r2(now())}return v}
        const t = now();try {return o.apply(this, a)} finally {if (!r.b) r.b = ["getProgramParameter", r2(t), r2(now() - t)]}});
      for (const n of ["getProgramInfoLog", "getActiveUniform", "getUniformLocation", "getActiveAttrib", "getAttribLocation"])
        W(n, function (o, a) {const r = a[0] && rec.get(a[0]);if (!r || r.b) return o.apply(this, a);const t = now();try {return o.apply(this, a)} finally {r.b = [n, r2(t), r2(now() - t)]}});
      W("useProgram", function (o, a) {const r = a[0] && rec.get(a[0]);if (r && r.u === undefined) r.u = r2(now());return o.apply(this, a)});
      W("deleteProgram", function (o, a) {const r = a[0] && rec.get(a[0]);if (r && r.x === undefined) {r.x = r2(now());live.delete(r)}return o.apply(this, a)});
    }
  }
  wrap(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  wrap(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  if (window.__glpAudit) audit();
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k, o) {const c = gc.call(this, k, o);
    if (c && /webgl/.test(k) && !c.__glp) {c.__glp = 1;C.ctx++;if (!P.renderer) try {const e = c.getExtension("WEBGL_debug_renderer_info");
      P.renderer = (e ? c.getParameter(e.UNMASKED_VENDOR_WEBGL) + " | " + c.getParameter(e.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) + " | " + c.getParameter(c.VERSION);
      P.par = !!c.getExtension("KHR_parallel_shader_compile")} catch {}}
    return c};
  let last = {...C}, lt = 0;
  const MAX = 40000;
  function frame(t) {
    const d = {t: Math.round(t * 10) / 10, dt: lt ? Math.round((t - lt) * 10) / 10 : 0, draws: C.draws - last.draws, tris: C.tris - last.tris,
      link: C.link - last.link, sync: Math.round((C.progSyncMs - last.progSyncMs) * 10) / 10, up: Math.round((C.upMs - last.upMs) * 10) / 10,
      upB: C.upBytes - last.upBytes, buf: Math.round((C.bufMs - last.bufMs) * 10) / 10, rd: Math.round((C.readMs - last.readMs) * 10) / 10, dr: Math.round((C.drawMs - last.drawMs) * 10) / 10,
      cpl: C.cpl - last.cpl, cplMs: Math.round((C.cplMs - last.cplMs) * 10) / 10, intro: C.intro - last.intro, introMs: Math.round((C.introMs - last.introMs) * 10) / 10,
      sw: Math.round((C.syncW - last.syncW) * 10) / 10, swn: C.syncN - last.syncN, blk: Math.round(C.blk - last.blk)};
    lt = t;last = {...C};P.frames.push(d);if (P.frames.length > MAX) P.frames.splice(0, P.frames.length - MAX);
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
  /* the main thread held: a 25 ms timer's lateness beyond 15 ms, whatever held it (a GL call that waits, a script, the GC) */
  {let tl = now();setInterval(() => {const t = now(), late = t - tl - 25;if (late > 15) C.blk += late;tl = t}, 25)}
  try {new PerformanceObserver(l => {for (const e of l.getEntries()) {P.lt.push({t: Math.round(e.startTime), d: Math.round(e.duration),
    a: (e.attribution || []).map(x => x.containerType + ":" + (x.containerSrc || x.containerName || x.name)).join(",")});if (P.lt.length > 5000) P.lt.shift()}}).observe({type: "longtask", buffered: true})} catch {}
})();
