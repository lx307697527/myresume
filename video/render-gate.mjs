// 渲染第三集《质检门》竖屏抖音短片。
//   node render-gate.mjs              出成片到 out/
//   node render-gate.mjs stills       只出静帧(调试用)
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "out");
fs.mkdirSync(out, { recursive: true });

const candidates = [
  process.env.REMOTION_BROWSER,
  "/root/.cache/puppeteer/chrome/linux-155.0.8059.39/chrome-linux64/chrome",
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
].filter(Boolean);
const browserExecutable = candidates.find((p) => fs.existsSync(p)) ?? null;
const chromiumOptions = { gl: "swangle" };

const mode = process.argv[2] ?? "all";
const serveUrl = await bundle({ entryPoint: path.join(here, "src/index.tsx") });
const film = await selectComposition({ serveUrl, id: "GateFilm", browserExecutable, chromiumOptions });

if (mode === "stills") {
  // 取几个关键帧做预览
  for (const frame of [60, 240, 420, 520, 820, 1050, 1240, 1430, 1540]) {
    await renderStill({
      serveUrl, composition: film, frame, browserExecutable, chromiumOptions,
      output: path.join(out, `gate-${String(frame).padStart(4, "0")}.png`),
    });
    console.log("still", frame);
  }
  process.exit(0);
}

// 封面帧:片名卡画面
await renderStill({
  serveUrl, composition: film, frame: 1300, browserExecutable, chromiumOptions,
  output: path.join(out, "gate-cover-1080x1920.png"),
});
console.log("cover done");

await renderMedia({
  serveUrl, composition: film, codec: "h264", crf: 18, pixelFormat: "yuv420p",
  browserExecutable, chromiumOptions, concurrency: 1, muted: true,
  outputLocation: path.join(out, "quality-gate.mp4"),
  onProgress: ({ progress }) => process.stdout.write(`\rrender ${(progress * 100).toFixed(0)}%`),
});
console.log("");

const clipPath = path.join(out, "quality-gate.mp4");
if (!fs.existsSync(clipPath)) throw new Error("render finished but file missing");
console.log(`done → ${clipPath} (${(fs.statSync(clipPath).size / 1e6).toFixed(1)} MB)`);
