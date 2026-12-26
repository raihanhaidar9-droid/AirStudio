import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const BASE = import.meta.env.BASE_URL;
const MODEL_URLS = [
  `${BASE}models/hand_landmarker.task`,
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
];

export const confidenceFor = (sensitivity) => 0.8 - sensitivity * 0.5;

const options = ({ hands, sensitivity }) => {
  const c = confidenceFor(sensitivity);
  return { runningMode: 'VIDEO', numHands: hands, minHandDetectionConfidence: c, minHandPresenceConfidence: c, minTrackingConfidence: c };
};

// Delegate GPU pada renderer software jauh lebih lambat daripada CPU.
function preferredDelegates() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return ['CPU'];
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|software/i.test(renderer) ? ['CPU'] : ['GPU', 'CPU'];
}

async function fetchModel() {
  for (const url of MODEL_URLS) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const buf = new Uint8Array(await res.arrayBuffer());
      // Server dev/SPA bisa membalas HTML untuk file yang tidak ada.
      if (buf.length > 1_000_000) return buf;
    } catch { /* coba sumber berikutnya */ }
  }
  throw new Error('Model hand tracking gagal diakses. Periksa koneksi internet lalu coba lagi.');
}

export async function createLandmarker(settings) {
  let fileset;
  try {
    fileset = await FilesetResolver.forVisionTasks(new URL(`${BASE}wasm`, window.location.href).href);
  } catch (err) {
    throw new Error(`MediaPipe gagal dimuat: ${err.message || err}`);
  }
  const model = await fetchModel();
  let lastError;
  for (const delegate of preferredDelegates()) {
    try {
      return await HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetBuffer: model.slice(), delegate }, ...options(settings),
      });
    } catch (err) { lastError = err; }
  }
  throw new Error(`MediaPipe gagal dimuat: ${lastError?.message || lastError}. Browser mungkin tidak mendukung WebAssembly/WebGL.`);
}

export const updateLandmarker = (lm, settings) => lm.setOptions(options(settings));
export const CONNECTIONS = HandLandmarker.HAND_CONNECTIONS;
