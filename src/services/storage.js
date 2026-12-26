const PREFIX = 'aircord:';

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
// Gabungkan data tersimpan dengan default agar versi lama tetap aman.
export function merge(base, saved) {
  if (saved === undefined) return base;
  if (!isObject(base)) return typeof saved === typeof base || base === null ? saved : base;
  if (!isObject(saved)) return base;
  return Object.fromEntries(Object.keys(base).map((k) => [k, merge(base[k], saved[k])]));
}

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback;
    return merge(fallback, value);
  } catch { return fallback; }
}

export function save(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch { return false; }
}
