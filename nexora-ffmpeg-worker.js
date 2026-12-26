/* The FFmpeg.js worker must be started from our origin. Pin the upstream
   module; do not allow URLs or commands from end users. FFmpeg core GPL:
   https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.15
   https://github.com/ffmpegwasm/ffmpeg.wasm-core */
import "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/worker.js";
