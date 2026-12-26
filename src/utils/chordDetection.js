export const INNER = 0.28;
export const OUTER = 1.12;
const ANGLE_MARGIN = 4; // derajat
const RADIUS_MARGIN = 0.035;

export const polar = ({ x, y }) => ({
  r: Math.hypot(x, y),
  // 0 derajat = atas, searah jarum jam
  angle: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360,
});

// Sektor 0 berpusat di atas. Mengembalikan indeks, 'center', atau null (di luar roda).
export function detectSector(point, previous = null, count = 12) {
  const { r, angle } = polar(point);
  const step = 360 / count;
  const inSector = typeof previous === 'number';
  if (r < INNER + (inSector ? -RADIUS_MARGIN : previous === 'center' ? RADIUS_MARGIN : 0)) return 'center';
  if (r > OUTER + (inSector ? RADIUS_MARGIN : 0)) return null;
  if (inSector) {
    const diff = Math.abs(((angle - previous * step + 540) % 360) - 180);
    if (diff <= step / 2 + ANGLE_MARGIN) return previous;
  }
  return Math.floor(((angle + step / 2) % 360) / step);
}

// Debounce: perubahan baru diterima setelah stabil selama `ms`. Hanya mengembalikan event saat berubah.
export function createSelector(getDebounce) {
  let current = null;
  let candidate = null;
  let since = 0;
  return {
    get current() { return current; },
    update(point, now) {
      const next = point ? detectSector(point, candidate) : null;
      if (next !== candidate) { candidate = next; since = now; }
      if (candidate !== current && now - since >= getDebounce()) {
        current = candidate;
        return { changed: true, current };
      }
      return { changed: false, current };
    },
    reset() { current = candidate = null; },
  };
}

// Cubit (ibu jari + telunjuk) untuk retrigger, dengan hysteresis. Jarak relatif ukuran telapak.
export function createPinch() {
  let closed = false;
  return (lm) => {
    const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    const ratio = d(4, 8) / (d(0, 9) || 1);
    if (!closed && ratio < 0.25) { closed = true; return true; }
    if (closed && ratio > 0.45) closed = false;
    return false;
  };
}
