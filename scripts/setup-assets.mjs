// Menyalin WASM MediaPipe dari node_modules dan mengunduh model resmi.
import { cp, mkdir, stat, writeFile, rename } from 'node:fs/promises';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const MODEL_PATH = 'public/models/hand_landmarker.task';

await mkdir('public/wasm', { recursive: true });
await mkdir('public/models', { recursive: true });
for (const f of ['vision_wasm_internal', 'vision_wasm_module_internal', 'vision_wasm_nosimd_internal']) {
  for (const ext of ['js', 'wasm']) {
    await cp(`node_modules/@mediapipe/tasks-vision/wasm/${f}.${ext}`, `public/wasm/${f}.${ext}`).catch(() => {});
  }
}

const exists = await stat(MODEL_PATH).then((s) => s.size > 1_000_000, () => false);
if (!exists) {
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await writeFile(`${MODEL_PATH}.tmp`, Buffer.from(await res.arrayBuffer()));
    await rename(`${MODEL_PATH}.tmp`, MODEL_PATH);
    console.log('Model hand landmarker diunduh.');
  } catch (err) {
    console.warn(`PERINGATAN: model gagal diunduh (${err.message}). Aplikasi akan memakai URL resmi Google saat runtime.`);
    if (process.env.REQUIRE_MODEL) process.exit(1);
  }
}
