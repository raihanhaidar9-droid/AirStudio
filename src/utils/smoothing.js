// EMA yang tidak bergantung pada frame rate. amount 0 = tanpa smoothing, 1 = sangat halus.
export function createSmoother(getAmount) {
  let prev = null;
  let last = 0;
  return {
    next(p, now) {
      const tau = getAmount() * 180; // ms
      const alpha = !prev || tau <= 0 ? 1 : 1 - Math.exp(-(now - last) / tau);
      prev = prev ? { x: prev.x + alpha * (p.x - prev.x), y: prev.y + alpha * (p.y - prev.y) } : { ...p };
      last = now;
      return prev;
    },
    reset() { prev = null; },
  };
}
