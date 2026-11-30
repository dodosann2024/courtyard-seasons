// d183: compare.md from the proof JSONs (OUT=dir with main_* / new_* from d183-proof.mjs, Q=dir with d182-proof.mjs desert/hailm output)
import fs from "fs"; import path from "path";
const OUT = process.env.OUT || "/tmp/d183/p", Q = process.env.Q || "/tmp/d183/q", J = f => { try { return JSON.parse(fs.readFileSync(f)); } catch { return null; } };
const L = [];
const NAMES = {def: "默认小院", jp: "日式庭院", cn: "中式小院", kr: "韩式小院", eu: "欧式小院", sea: "空中海洋", desert: "沙漠绿洲"};
for (const [k, t] of [["uni", "全景模式 fullscreen: precip-pixel share and evenness (8 column / 8 row bands)"], ["top", "场景模式 scene: top 6% rows vs rows 10-40% (topRatio; 0 = nothing at the top edge)"]]) {
  const a = J(path.join(OUT, `main_${k}.json`)), b = J(path.join(OUT, `new_${k}.json`)); if (!a || !b) continue;
  L.push(`\n### ${t}\n`, "| view · yard · weather | main all% | new all% | main colCV | new colCV | main rowCV | new rowCV | main topRatio | new topRatio |", "|---|---|---|---|---|---|---|---|---|");
  for (const key of Object.keys(b)) { const m = a[key] || {}, n = b[key];
    L.push(`| ${key} | ${m.all} | ${n.all} | ${m.colCV} | ${n.colCV} | ${m.rowCV} | ${n.rowCV} | ${m.topRatio} | ${n.topRatio} |`); }
}
{ const a = J(path.join(OUT, "main_light.json")), b = J(path.join(OUT, "new_light.json"));
  if (a && b) { L.push("\n### Lighting (desk 960x540, scene mode): mean luminance L and mean saturation\n", "| yard · time · weather | main L | new L | ΔL | main sat | new sat |", "|---|---|---|---|---|---|");
    for (const key of Object.keys(b)) { const m = a[key] || {}, n = b[key]; L.push(`| ${key} | ${m.meanL} | ${n.meanL} | ${(n.meanL - m.meanL).toFixed(1)} | ${m.meanSat} | ${n.meanSat} |`); } } }
{ const rows = []; for (const f of fs.readdirSync(OUT).filter(f => /load\.json$/.test(f)).sort()) { const d = J(path.join(OUT, f)); for (const [k, v] of Object.entries(d)) rows.push([f.replace("load.json", ""), k, v]); }
  if (rows.length) { L.push("\n### Desert load (phone: iPhone 13 emulation + 4x CPU throttle; desk 1280x720; swiftshader; ms)\n", "| run | case | first frame | ready | models done | long tasks | long-task ms | longest | glb KB |", "|---|---|---|---|---|---|---|---|---|");
    for (const [r, k, v] of rows) L.push(`| ${r} | ${k} | ${v.firstFrameMs ?? "-"} | ${v.readyMs} | ${v.modelsDoneMs} | ${v.longTasks} | ${v.longTaskMs} | ${v.longestMs} | ${v.glbKB} |`); } }
{ const a = J(path.join(Q, "main_desert.json")), b = J(path.join(Q, "new_desert.json")), ha = J(path.join(Q, "main_hailm.json")), hb = J(path.join(Q, "new_hailm.json"));
  if (a && b) { L.push("\n### Desert: wet sand under gale (darkShare of the shore crop), snow on white sand\n", "| | main | new |", "|---|---|---|");
    for (const w of Object.keys(b.wind)) L.push(`| wind ${w} darkShare | ${a.wind[w]?.darkShare} | ${b.wind[w].darkShare} |`);
    for (const k of ["flakePx", "share", "meanAbsDL", "meanAbsDLOnFlakes"]) L.push(`| snow ${k} | ${a.snow[k]} | ${b.snow[k]} |`); }
  if (ha && hb) { L.push("\n### Desert hail close-up (on vs off)\n", "| | main | new |", "|---|---|---|");
    for (const t of ["day", "night"]) for (const k of ["pelletPx", "meanAbsDL"]) L.push(`| ${t} ${k} | ${ha[t][k]} | ${hb[t][k]} |`); } }
{ const p = J(path.join(OUT, "perf.json"));
  if (p) for (const [dev, r] of Object.entries(p)) { L.push(`\n### Perf ${dev} (${r.viewport}, ${r.rounds} alternating rounds, ${r.metric}, trimmed median over rounds): first-pass worst ratio ${r.worstRatio}; with the re-runs below ${r.effectiveWorstRatio ?? r.worstRatio} (limit ${r.limit}) → ${(r.effectiveOk ?? r.ok) ? "OK" : "FAIL"}\n`, "| case | main | new | ratio | samples main/new |", "|---|---|---|---|---|");
    for (const [k, c] of Object.entries(r.cases)) L.push(`| ${k} | ${c.medMain ?? "–"} | ${c.medNew ?? "–"} | ${c.ratio ?? "skipped"} | ${c.main.length}/${c.new.length} |`);
    if (r.skipped) L.push("", `Skipped (step hung past 3 min): ${r.skipped.join("; ")}`);
    if (r.rerun) { L.push("", `Re-run (${r.rerun.protocol}, 4 alternating rounds); these replace the rows above:`, "", "| case | main | new | ratio | samples main / new |", "|---|---|---|---|---|");
      for (const [k, c] of Object.entries(r.rerun.cases)) L.push(`| ${k} | ${c.medMain ?? "–"} | ${c.medNew ?? "–"} | ${c.ratio ?? "skipped"} | ${c.main.join(", ")} / ${c.new.join(", ")} |`);
      if (r.rerun.skipped) L.push("", `Skipped: ${r.rerun.skipped.join("; ")}`); } } }
fs.writeFileSync(path.join(process.env.DEST || OUT, "compare.md"), `# d183 proofs: main vs this branch\n${L.join("\n")}\n`);
console.log(L.join("\n"));
