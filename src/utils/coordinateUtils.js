// Landmark ternormalisasi (ruang video) -> piksel panggung, memperhitungkan object-fit: cover dan mirror.
export function videoToStage(p, video, stage, mirror) {
  const scale = Math.max(stage.w / video.w, stage.h / video.h);
  const w = video.w * scale;
  const h = video.h * scale;
  const x = (stage.w - w) / 2 + p.x * w;
  const y = (stage.h - h) / 2 + p.y * h;
  return { x: mirror ? stage.w - x : x, y };
}

export const WHEEL_SCALE = 0.36; // radius roda relatif sisi terpendek area kamera

export function wheelGeometry(stage) {
  const R = Math.min(stage.w, stage.h) * WHEEL_SCALE;
  return { cx: stage.w / 2, cy: stage.h / 2, R };
}

// Posisi jari -> koordinat roda ternormalisasi (pusat 0,0; tepi radius 1).
export function toWheel(point, stage, { area = 1, calibration = null } = {}) {
  const { cx, cy, R } = wheelGeometry(stage);
  if (calibration) {
    const { x0, y0, x1, y1 } = calibration;
    return {
      x: ((point.x / stage.w - x0) / (x1 - x0)) * 2 - 1,
      y: ((point.y / stage.h - y0) / (y1 - y0)) * 2 - 1,
    };
  }
  return { x: (point.x - cx) / (R * area), y: (point.y - cy) / (R * area) };
}
