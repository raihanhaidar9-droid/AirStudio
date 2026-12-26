import * as Tone from 'tone';
import { createInstrument } from './instrumentEngine.js';
import { loadBuffers, volumeToDb } from './audioEngine.js';

const keyOf = (e) => `${e.instrument}|${JSON.stringify(e.sound)}`;

// Satu "voice" per kombinasi instrumen + pengaturan, dipakai untuk playback dan export WAV.
async function buildVoices(events, buffers, destination) {
  const voices = new Map();
  for (const e of events) {
    if (!voices.has(keyOf(e))) voices.set(keyOf(e), await createInstrument(e.instrument, e.sound, buffers[e.instrument], destination));
  }
  return voices;
}

async function collectBuffers(events) {
  const ids = [...new Set(events.map((e) => e.instrument))];
  const entries = await Promise.all(ids.map(async (id) => [id, await loadBuffers(id).catch(() => null)]));
  return Object.fromEntries(entries);
}

const schedule = (events, voices, t0) => events.forEach((e) => voices.get(keyOf(e)).playChord(e.chordId, t0 + e.time, e.duration));

export async function playRecording(recording, destination, { onChord, onEnd }) {
  const buffers = await collectBuffers(recording.events);
  const bus = new Tone.Gain(1).connect(destination);
  const voices = await buildVoices(recording.events, buffers, bus);
  const t0 = Tone.now() + 0.1;
  schedule(recording.events, voices, t0);
  const timers = recording.events.map((e) => setTimeout(() => onChord?.(e.chordId), (e.time + 0.1) * 1000));
  let done = false;
  const stop = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    clearTimeout(end);
    bus.gain.rampTo(0, 0.05);
    setTimeout(() => { voices.forEach((v) => v.dispose()); bus.dispose(); }, 200);
    onEnd?.();
  };
  const end = setTimeout(stop, (recording.duration + 2.5) * 1000);
  return stop;
}

export async function renderRecording(recording, volume = 0.8) {
  const buffers = await collectBuffers(recording.events);
  const rendered = await Tone.Offline(async () => {
    const master = new Tone.Volume(volumeToDb(volume));
    const limiter = new Tone.Limiter(-2).toDestination();
    master.connect(limiter);
    const voices = await buildVoices(recording.events, buffers, master);
    schedule(recording.events, voices, 0.02);
  }, recording.duration + 2, 2, 44100);
  return { channels: [rendered.getChannelData(0), rendered.getChannelData(1)], sampleRate: rendered.sampleRate };
}
