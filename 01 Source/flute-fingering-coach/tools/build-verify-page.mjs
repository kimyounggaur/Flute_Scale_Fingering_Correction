// build-verify-page.mjs
// fingeringData.js(권위 데이터)에서 getFullKeys()로 전체 키 상태를 추출해
// ../../fingering-chart-verify.html 의 ROWS/RENDER_KEYS 인라인 데이터를 갱신한다.
// 데이터 수정 후 재실행:  node flute-fingering-coach/tools/build-verify-page.mjs
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, "..", ".."); // 플룻 운지 교정 웹앱
const mod = await import("../src/fingeringData.js");

const rows = mod.NOTES.map((n) => ({
  id: n.id, solfege: n.solfege, octaveBand: n.octaveBand,
  confidence: n.confidence, comment: n.comment, keys: mod.getFullKeys(n),
}));

const htmlPath = join(projectRoot, "fingering-chart-verify.html");
let html = await readFile(htmlPath, "utf8");
html = html.replace(/const ROWS = .*;/, "const ROWS = " + JSON.stringify(rows) + ";");
html = html.replace(/const RENDER_KEYS = .*;/, "const RENDER_KEYS = " + JSON.stringify(mod.RENDER_KEYS) + ";");
await writeFile(htmlPath, html, "utf8");

console.log("rebuilt:", htmlPath);
console.log("notes:", rows.length, "| conf<0.90:", rows.filter((r) => r.confidence < 0.9).map((r) => r.id).join(", "));
