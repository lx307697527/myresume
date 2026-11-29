// 渲染 Claude 风格精炼短片。
//   node render-essence.mjs          出 mp4 到 out/essence.mp4
//   node render-essence.mjs stills   只出几帧静帧到 out/essence-frames/
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, "out");
fs.mkdirSync(outDir, { recursive: true });

const candidates = [
  process.env.REMOTION_BROWSER,
  "/root/.cache/puppeteer/chrome-headless-shell/linux-155.0.8059.39/chrome-headless-shell-linux64/chrome-headless-shell",
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
].filter(Boolean);
const browserExecutable = candidates.find((p) => fs.existsSync(p)) ?? null;
if (!browserExecutable) throw new Error("找不到 chrome-headless-shell，请设置 REMOTION_BROWSER");
const chromiumOptions = { gl: "swangle" };

const serveUrl = await bundle({ entryPoint: path.join(here, "src/index.tsx") });
const comp = await selectComposition({ serveUrl, id: "EssenceFilm", browserExecutable, chromiumOptions });
console.log(`EssenceFilm: ${comp.durationInFrames} 帧 @ ${comp.fps}fps = ${(comp.durationInFrames / comp.fps).toFixed(1)}s`);

if (process.argv[2] === "stills") {
  const dir = path.join(outDir, "essence-frames");
  fs.mkdirSync(dir, { recursive: true });
  for (const frame of [120, 300, 470, 700, 930, 1120, 1300]) {
    await renderStill({
      serveUrl, composition: comp, frame, browserExecutable, chromiumOptions,
      output: path.join(dir, `frame-${String(frame).padStart(4, "0")}.png`),
    });
    console.log("still", frame);
  }
  process.exit(0);
}

const target = path.join(outDir, "essence.mp4");
await renderMedia({
  serveUrl, composition: comp, codec: "h264", crf: 20, pixelFormat: "yuv420p",
  browserExecutable, chromiumOptions, concurrency: 1, muted: false,
  outputLocation: target,
  onProgress: ({ progress }) => process.stdout.write(`\rrender ${(progress * 100).toFixed(0)}%`),
});
if (!fs.existsSync(target)) throw new Error(`渲染结束但 ${target} 不存在`);
console.log(`\ndone → ${target} (${(fs.statSync(target).size / 1e6).toFixed(1)} MB)`);
