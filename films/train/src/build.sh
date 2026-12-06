#!/usr/bin/env bash
# 《发车》一键重出:画面帧 → 配乐 → 成片(抖音母版 + 网页版)→ 封面 / 海报 / 分享卡。
# 先装依赖:npm install && npx playwright install chromium && pip install -r requirements.txt;另需 ffmpeg。
# 产物写到上一级 films/train/(网页用的文件);抖音母版和中间产物留在 src/,已被 .gitignore 忽略。
set -euo pipefail
cd "$(dirname "$0")"
OUT=${OUT:-..}
FRAMES=${FRAMES:-./frames}
JOBS=${JOBS:-4}
TOTAL=1800 # 60 s × 30 fps

# 1) 逐帧画面:分 JOBS 段并行,任何一段失败整体失败。只改了几秒时,先用 render.mjs frames 重渲那几秒,再 SKIP_FRAMES=1
mkdir -p "$FRAMES"
if [ -z "${SKIP_FRAMES:-}" ]; then
per=$(( (TOTAL + JOBS - 1) / JOBS ))
pids=()
for ((i = 0; i < JOBS; i++)); do
  s=$(( i * per )); e=$(( s + per < TOTAL ? s + per : TOTAL ))
  node render.mjs frames "$FRAMES" "$s" "$e" & pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
fi
n=$(find "$FRAMES" -name 'f*.png' | wc -l)
[ "$n" -eq "$TOTAL" ] || { echo "FAIL: 只渲染出 $n / $TOTAL 帧" >&2; exit 1; }

# 2) 配乐:纯代码合成,再按抖音标准响度(-14 LUFS)归一
python3 music.py
ffmpeg -hide_banner -y -loglevel error -i score.wav -af "loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.7:attack=1:release=50:level=disabled" -ar 48000 score_pre.wav
# 单遍 loudnorm 后再限幅,积分响度会偏离 -14 零点几 dB:量一次,再用一级纯增益补到 -14 LUFS(增益为负,真峰值只降不升)
I=$(ffmpeg -hide_banner -nostats -i score_pre.wav -af ebur128 -f null - 2>&1 | awk '/Summary/{s=1} s&&/I:/{print $2; exit}')
G=$(python3 -c "print(round(-14.0 - float('$I'), 2))")
echo "loudness: $I LUFS -> gain $G dB"
ffmpeg -hide_banner -y -loglevel error -i score_pre.wav -af "volume=${G}dB" -c:a pcm_f32le score_norm.wav

# 3) 成片:抖音母版(高码率,约 120MB,不进仓库)+ 网页版(约 14MB)+ 单独配乐
ffmpeg -hide_banner -y -loglevel error -framerate 30 -i "$FRAMES/f%05d.png" -i score_norm.wav \
  -c:v libx264 -preset slow -crf 17 -profile:v high -pix_fmt yuv420p -tune grain -x264-params keyint=60 \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart train-master.mp4
ffmpeg -hide_banner -y -loglevel error -framerate 30 -i "$FRAMES/f%05d.png" -i score_norm.wav \
  -c:v libx264 -preset slow -crf 24 -profile:v high -pix_fmt yuv420p -x264-params keyint=60 \
  -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart "$OUT/train.mp4"
ffmpeg -hide_banner -y -loglevel error -i score_norm.wav -c:a aac -b:a 320k "$OUT/score.m4a"

# 4) 抖音封面、网页海报与缩略图、1200×630 分享卡
node stills.mjs cover "$OUT/cover-1080x1920.png"
ffmpeg -hide_banner -y -loglevel error -i "$OUT/cover-1080x1920.png" -vf scale=720:1280:flags=lanczos -q:v 3 "$OUT/poster.jpg"
ffmpeg -hide_banner -y -loglevel error -i "$OUT/cover-1080x1920.png" -vf scale=240:-2:flags=lanczos -q:v 4 "$OUT/thumb.jpg"
node stills.mjs og og.png
ffmpeg -hide_banner -y -loglevel error -i og.png -q:v 2 "$OUT/og.jpg"
echo "done: $OUT/train.mp4 · src/train-master.mp4"
