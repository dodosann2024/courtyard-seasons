// Desert d181 proofs, on any checkout (DIR, default this one; assets are committed, nothing is built). Not part of CI.
//   night  every desert weather at night (clear, overcast, fog, sandstorm, snow, frozen, rain, after rain), in scene and fullscreen mode,
//          default camera: OUT/<TAG>night_<wx>_<scene|full>.png
//   snow   snow in daylight from the side (the whole fall, sky to sand) and the default camera, both modes, plus a 3x crop of the
//          default camera's sand: OUT/<TAG>snow_<view>_<mode>.png
//   snowm  default-camera snow with the flakes on and off, scene mode: flake pixels over white sand -> OUT/<TAG>snowm.json
//   clip   night snow from the side, scene mode, 4x time-lapse -> OUT/<TAG>snow_side_clip.mp4
//   wind   clear day at wind .5, .8 and 1, default camera, and a 3x crop round the pond: OUT/<TAG>wind_<w>.png
//   grid   (no browser) OUT/main_* + OUT/new_* -> the comparison sheets
// Usage: node tools/e2e/d181-proof.mjs <mode[,mode]>   (OUT=/tmp/d181 DIR=<checkout> TAG=new_)
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFile} from "node:child_process";
import {openScene, ffmpeg, sleep} from "./d172-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.DIR || path.join(HERE, "../.."));
const OUT = process.env.OUT || "/tmp/d181", TAG = process.env.TAG ?? "new_";
const WHICH = process.argv[2] || "night", want = k => WHICH.split(",").includes(k);
fs.mkdirSync(OUT, {recursive: true});
const FONT = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc";
const lab = (t, s = 26) => `drawtext=fontfile=${FONT}:text='${t}':x=12:y=10:fontsize=${s}:fontcolor=white:borderw=2:bordercolor=black`;

const NIGHT = [
  ["clear", "晴", "{weather:'sun',ct:'clear',wind:.35}", 30],
  ["cloud", "阴", "{weather:'cloud',ct:'overcast',wind:.35}", 30],
  ["fog", "雾", "{weather:'fog',fogLv:2,ct:'overcast',wind:.1}", 150],
  ["dust", "沙尘暴·风1", "{weather:'dust',ct:'clear',wind:1}", 40],
  ["snow", "雪", "{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 150],
  ["frozen", "结冰（雪停后）", "{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 400, "{weather:'sun',ct:'clear',wind:.3}", 25],
  ["hail", "冰雹", "{weather:'hail',ct:'overcast',wind:.35}", 30],
  ["rain", "中雨", "{weather:'mrain',ct:'overcast',wind:.35}", 40],
  ["after", "雨后湿沙", "{weather:'mrain',ct:'overcast',wind:.35}", 40, "{weather:'sun',ct:'clear',wind:.3}", 25],
];

if (WHICH !== "grid") {
  const S = await openScene(ROOT);
  const {E, frames, page} = S;
  console.log("bundle", S.bundle);
  const shot = async f => { await frames(4); await sleep(80); await page.screenshot({path: f}); console.log("shot", f); };
  /* the scene is frozen for the proofs, so the weather layers only pick the mode up on a sim step */
  const mode = md => E(md => { window.__wxMode && window.__wxMode(md === "full"); window.__desQA().step(2, 1 / 30); }, md);
  const defCam = () => E(() => { const C = window.__C(); C.De.position.set(-4.16, 11.13, 19.58); C.Ce.target.set(0, 0, 0); C.Ce.update(); C.De.lookAt(0, 0, 0); });
  /* back to a dry, snow-free clear day between weathers */
  const reset = () => E(() => { const q = window.__desQA(); window.__set({weather: "sun", ct: "clear", wind: .35}); q.tod("day"); q.sim(400, .5); });
  const run = (set, sec, tod) => E(`(()=>{const q=window.__desQA();window.__set(${set});q.tod("${tod}");q.sim(${sec},${sec > 100 ? .5 : .25});})()`);

  if (want("night")) for (const [k, , set, sec, set2, sec2] of NIGHT.filter(([k]) => !process.env.ONLY || process.env.ONLY.split(",").includes(k))) {
    await reset(); await run(set, sec, "night"); if (set2) await run(set2, sec2, "night");
    await defCam();
    for (const md of ["scene", "full"]) { await mode(md); await shot(path.join(OUT, `${TAG}night_${k}_${md}.png`)); }
    await mode("scene");
  }
  if (want("snow")) {
    await reset(); await run("{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 150, "day");
    for (const md of ["scene", "full"]) {
      await mode(md);
      await E(() => window.__desQA().lookAt(-28, 22, 190, 0, 40, 0)); await shot(path.join(OUT, `${TAG}snow_side_${md}.png`));
      await defCam(); await shot(path.join(OUT, `${TAG}snow_def_${md}.png`));
    }
    await mode("scene");
    /* the same snowfall at night, from the side: moonlit flakes against the dark sky show the whole fall */
    await E(() => { const q = window.__desQA(); q.tod("night"); q.step(2, 1 / 30); q.lookAt(-28, 22, 190, 0, 40, 0); });
    for (const md of ["scene", "full"]) { await mode(md); await shot(path.join(OUT, `${TAG}snow_sidenight_${md}.png`)); }
    await mode("scene");
  }
  /* flake contrast over the dusting: the default camera in scene mode with the flakes shown and hidden (same frame). Over the snow-white
     sand pixels (luminance >= 200 without flakes, island band of the frame) the share where a flake changes the luminance by >= 8 */
  if (want("snowm")) {
    await reset(); await run("{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 150, "day"); await mode("scene"); await defCam();
    const a = path.join(OUT, `${TAG}snowm_on.png`), b = path.join(OUT, `${TAG}snowm_off.png`);
    await shot(a); await E(() => { window.__desQA().flakes()[0].visible = false; }); await shot(b);
    const px = f => new Promise((res, rej) => execFile("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "gray", "-"], {encoding: "buffer", maxBuffer: 1e8}, (e, o) => e ? rej(e) : res(o)));
    const [A, B] = [await px(a), await px(b)], Wd = 1280;
    let white = 0, seen = 0, dsum = 0;
    for (let y = 180; y < 470; y++) for (let x = 260; x < 1040; x++) { const i = y * Wd + x; if (B[i] < 200) continue; white++; const d = Math.abs(A[i] - B[i]); dsum += d; if (d >= 8) seen++; }
    const r = {whitePx: white, flakePxOverWhite: seen, share: +(seen / white).toFixed(4), meanAbsDL: +(dsum / white).toFixed(3)};
    console.log("snowm", JSON.stringify(r)); fs.writeFileSync(path.join(OUT, `${TAG}snowm.json`), JSON.stringify(r));
  }
  /* clip: night snow from the side, scene mode, 4x time-lapse (0.25 s of sim per frame, 15 fps): OUT/<TAG>snow_side_clip.mp4 */
  if (want("clip")) {
    await reset(); await run("{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 150, "night"); await mode("scene");
    await E(() => window.__desQA().lookAt(-24, 18, 165, 0, 38, 0));
    const dir = path.join(OUT, `${TAG}clip`); fs.mkdirSync(dir, {recursive: true});
    for (let i = 0; i < +(process.env.CF || 60); i++) { await E(() => window.__desQA().step(1, .25)); await frames(2); await page.screenshot({path: path.join(dir, `f${String(i).padStart(3, "0")}.png`)}); }
    await ffmpeg(["-framerate", "15", "-i", path.join(dir, "f%03d.png"), "-vf", "scale=960:-2,format=yuv420p", "-c:v", "libx264", "-crf", "24", path.join(OUT, `${TAG}snow_side_clip.mp4`)]);
    console.log("clip", path.join(OUT, `${TAG}snow_side_clip.mp4`));
  }
  if (want("wind")) for (const w of [.5, .8, 1]) {
    await reset(); await run(`{weather:'sun',ct:'clear',wind:${w}}`, 60, "day");
    await defCam(); await shot(path.join(OUT, `${TAG}wind_${String(w).replace(".", "")}.png`));
  }
  await S.close(); process.exit(0);
}

/* grid: main vs branch sheets */
const P = f => path.join(OUT, f), has = fs.existsSync;
const sheet = async (rows, out, w = 480) => {
  const ins = rows.flat().map(([f]) => f);
  if (!ins.every(has)) { console.log("skip", out, ins.filter(f => !has(f))); return; }
  const cols = rows[0].length;
  const fc = rows.flat().map(([, t], i) => `[${i}:v]scale=${w}:-2,${lab(t, Math.round(w / 22))}[c${i}]`).join(";") + ";" +
    rows.map((r, j) => `${r.map((_, i) => `[c${j * cols + i}]`).join("")}hstack=inputs=${cols}[r${j}]`).join(";") + ";" +
    (rows.length > 1 ? `${rows.map((_, j) => `[r${j}]`).join("")}vstack=inputs=${rows.length}` : "[r0]null");
  await ffmpeg([...ins.flatMap(f => ["-i", f]), "-filter_complex", fc, "-q:v", "3", P(out)]); console.log("grid", out);
};
const M = {scene: "场景", full: "全景"};
await sheet(NIGHT.map(([k, zh]) => [["main", "scene"], ["main", "full"], ["new", "scene"], ["new", "full"]].map(([b, md]) =>
  [P(`${b}_night_${k}_${md}.png`), `${b === "main" ? "main" : "本分支"} · 夜 · ${zh} · ${M[md]}`])), "night_matrix_main_vs_branch.jpg", 400);
await sheet([["side", "侧视"], ["sidenight", "侧视·夜"], ["def", "默认机位"]].map(([v, zh]) => [["main", "scene"], ["new", "scene"], ["new", "full"]].map(([b, md]) =>
  [P(`${b}_snow_${v}_${md}.png`), `${b === "main" ? "main" : "本分支"} · 雪 · ${zh} · ${M[md]}`])), "snow_before_after.jpg", 640);
/* readability: a 3x crop of the default camera's sand (centre-left of the frame) */
for (const b of ["main", "new"]) if (has(P(`${b}_snow_def_scene.png`)))
  await ffmpeg(["-i", P(`${b}_snow_def_scene.png`), "-vf", "crop=400:225:700:200,scale=960:540:flags=neighbor", P(`${b}_snow_crop.png`)]);
await sheet([[[P("main_snow_crop.png"), "main · 雪 · 默认机位 3× 局部"], [P("new_snow_crop.png"), "本分支 · 雪 · 默认机位 3× 局部"]]], "snow_readability.jpg", 960);
for (const w of ["05", "08", "1"]) for (const b of ["main", "new"]) if (has(P(`${b}_wind_${w}.png`)))
  await ffmpeg(["-i", P(`${b}_wind_${w}.png`), "-vf", `crop=${process.env.WCROP || "427:240:300:250"},scale=1280:720:flags=lanczos`, P(`${b}_wind_${w}_crop.png`)]);
await sheet(["05", "08", "1"].map(w => [["main", ""], ["new", ""], ["main", "_crop"], ["new", "_crop"]].map(([b, c]) =>
  [P(`${b}_wind_${w}${c}.png`), `${b === "main" ? "main" : "本分支"} · 风 ${w === "05" ? "0.5" : w === "08" ? "0.8" : "1.0"} · 默认机位${c ? " 3× 局部" : ""}`])), "wind_before_after.jpg", 480);
process.exit(0);
