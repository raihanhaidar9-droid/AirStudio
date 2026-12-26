import * as Tone from 'tone';
import { createInstrument } from './instrumentEngine.js';
import { SAMPLE_SETS } from '../data/instruments.js';

const BASE = import.meta.env?.BASE_URL ?? './';
const cache = new Map();

export function loadBuffers(id) {
  const set = SAMPLE_SETS[id];
  if (!set) return Promise.resolve(null);
  if (!cache.has(id)) {
    const load = Promise.all(Object.entries(set).map(async ([note, file]) => [note, await Tone.ToneAudioBuffer.fromUrl(`${BASE}sounds/${id}/${file}`)]))
      .then(Object.fromEntries);
    load.catch(() => cache.delete(id)); // boleh dicoba ulang
    cache.set(id, load);
  }
  return cache.get(id);
}

export const volumeToDb = (v) => (v <= 0 ? -Infinity : Tone.gainToDb(v * v));

// Satu engine untuk seluruh aplikasi.
function createEngine() {
  let master = null;
  let analyser = null;
  let active = null; // instrumen live
  let token = 0;
  let volume = 0.8;
  const listeners = new Set();
  const chordListeners = new Set();
  let state = { enabled: false, loading: false, instrument: null, sampled: false, error: null };
  const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((f) => f(state)); };
  const emitChord = (e) => chordListeners.forEach((f) => f(e));

  async function enable() {
    await Tone.start();
    if (!master) {
      Tone.getContext().lookAhead = 0.01; // latensi rendah
      master = new Tone.Volume(volumeToDb(volume));
      analyser = new Tone.Analyser('fft', 64);
      const limiter = new Tone.Limiter(-2).toDestination();
      master.connect(limiter);
      limiter.connect(analyser);
    }
    set({ enabled: true });
  }

  async function install(id, params, buffers, mine) {
    const next = await createInstrument(id, params, buffers, master);
    if (mine !== token) return next.dispose();
    const old = active;
    active = next;
    if (old) { old.fadeOut(); setTimeout(() => old.dispose(), 400); }
    set({ instrument: id, sampled: next.sampled });
  }

  async function setInstrument(id, params) {
    if (!master) return;
    const mine = ++token;
    const needsSamples = Boolean(SAMPLE_SETS[id]);
    set({ loading: needsSamples, error: null });
    await install(id, params, null, mine); // langsung bisa dimainkan (synth cadangan)
    if (!needsSamples) return;
    try {
      const buffers = await loadBuffers(id);
      if (mine === token) await install(id, params, buffers, mine);
    } catch {
      if (mine === token) set({ error: 'Sampel audio gagal dimuat. Memakai suara sintesis cadangan.' });
    }
    if (mine === token) set({ loading: false });
  }

  return {
    enable,
    setInstrument,
    subscribe(f) { listeners.add(f); f(state); return () => listeners.delete(f); },
    onChord(f) { chordListeners.add(f); return () => chordListeners.delete(f); },
    getState: () => state,
    getAnalyser: () => analyser,
    get output() { return master; },
    setVolume(v) { volume = v; if (master) master.volume.rampTo(volumeToDb(v), 0.05); },
    setParams(id, params) { if (active?.id === id) active.setParams(params); },
    // source: 'live' | 'progression' direkam; 'preview' tidak.
    play(chordId, { source = 'live', time, duration } = {}) {
      if (!active) return;
      active.playChord(chordId, time, duration);
      if (source !== 'preview') emitChord({ type: 'on', chordId, instrument: active.id, duration: duration ?? active.holdFor() });
    },
    release(source = 'live') {
      active?.release();
      if (source !== 'preview') emitChord({ type: 'off' });
    },
    dispose() {
      token += 1;
      active?.dispose();
      active = null;
      master?.dispose();
      analyser?.dispose();
      master = analyser = null;
      set({ enabled: false, instrument: null });
    },
  };
}

export const audioEngine = createEngine();
