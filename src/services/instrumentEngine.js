import * as Tone from 'tone';
import { getVoicing, noteToMidi } from './chordEngine.js';
import { getChord } from '../data/chords.js';

const holdSeconds = (sustain) => 0.4 + sustain * 7;

function fallbackSource(id) {
  if (id === 'acoustic') {
    // Karplus-Strong: enam "senar" bergiliran.
    const gain = new Tone.Gain(1.2);
    const strings = Array.from({ length: 12 }, () => new Tone.PluckSynth({ attackNoise: 1, dampening: 3800, resonance: 0.95, release: 1 }).connect(gain));
    let i = 0;
    return {
      output: gain,
      attack: (note, time, vel) => { const s = strings[i++ % strings.length]; s.volume.setValueAtTime(Tone.gainToDb(vel), time); s.triggerAttack(note, time); },
      releaseAll: (time) => strings.forEach((s) => s.triggerRelease(time)),
      set: () => {},
      dispose: () => { strings.forEach((s) => s.dispose()); gain.dispose(); },
    };
  }
  const electric = id === 'electric';
  return voicePool({
    oscillator: electric ? { type: 'sawtooth' } : { type: 'custom', partials: [1, 0.5, 0.25, 0.12, 0.06] },
    envelope: { attack: 0.004, decay: electric ? 0.8 : 1.6, sustain: 0.15, release: 0.8 },
    volume: -10,
  }, (p) => ({ envelope: { attack: Math.max(0.001, p.attack), release: p.release } }));
}

// Kumpulan voice mono. Dipakai menggantikan PolySynth karena PolySynth.releaseAll(waktuMendatang)
// tidak melepas nada yang serangannya juga masih terjadwal, sehingga nada bisa tertahan.
function voicePool(options, toSettings) {
  const output = new Tone.Gain(1);
  const voices = Array.from({ length: 24 }, () => ({ synth: new Tone.Synth(options).connect(output), releaseAt: 0 }));
  let i = 0;
  return {
    output,
    attack: (note, time, vel) => {
      const v = voices[i++ % voices.length];
      v.releaseAt = Infinity;
      v.synth.triggerAttack(note, time, vel);
    },
    releaseAll: (time = Tone.now()) => voices.forEach((v) => {
      if (v.releaseAt > time) { v.releaseAt = time; v.synth.triggerRelease(time); }
    }),
    set: (p) => voices.forEach((v) => v.synth.set(toSettings(p))),
    dispose: () => { voices.forEach((v) => v.synth.dispose()); output.dispose(); },
  };
}

// Pemutar sampel dengan kontrol pelepasan sendiri. Tone.Sampler.releaseAll(waktuMendatang) langsung
// membuang daftar sumbernya, sehingga chord tidak bisa lagi dilepas lebih awal saat jari pindah.
function sampleSource(buffers) {
  const output = new Tone.Gain(0.63);
  const bank = Object.entries(buffers).map(([note, buffer]) => ({ midi: noteToMidi(note), buffer }));
  const playing = new Set();
  let env = { attack: 0, release: 1 };
  return {
    output,
    attack: (note, time, vel) => {
      const midi = noteToMidi(note);
      const near = bank.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a));
      const node = new Tone.ToneBufferSource({
        url: near.buffer, playbackRate: 2 ** ((midi - near.midi) / 12), fadeIn: env.attack, fadeOut: env.release, curve: 'exponential',
      }).connect(output);
      const voice = { node, releaseAt: Infinity };
      playing.add(voice);
      node.onended = () => playing.delete(voice); // Tone membuang node-nya sendiri
      node.start(time, 0, undefined, vel);
    },
    releaseAll: (time = Tone.now()) => playing.forEach((v) => {
      if (v.releaseAt > time) { v.releaseAt = time; v.node.stop(time); }
    }),
    set: (p) => { env = { attack: p.attack, release: p.release }; },
    dispose: () => { playing.forEach((v) => v.node.dispose()); playing.clear(); output.dispose(); },
  };
}

function synthSource() {
  return voicePool({ volume: -12 }, (p) => ({
    oscillator: p.preset === 'pad' ? { type: `fat${p.waveform}`, count: 3, spread: 24 } : { type: p.waveform },
    envelope: { attack: Math.max(0.001, p.attack), decay: p.decay, sustain: p.sustain, release: p.release },
  }));
}

// Membuat satu instrumen lengkap dengan rantai efek pada context Tone yang aktif (live atau offline).
export async function createInstrument(id, params, buffers, destination) {
  const source = id === 'synth' ? synthSource() : buffers ? sampleSource(buffers) : fallbackSource(id);
  const out = new Tone.Gain(1).connect(destination);
  const reverb = new Tone.Reverb({ decay: 2.4, preDelay: 0.01, wet: 0 });
  await reverb.ready;
  const delay = new Tone.FeedbackDelay({ delayTime: 0.28, feedback: 0.3, wet: 0 });
  const filter = new Tone.Filter({ type: 'lowpass', frequency: 12000, rolloff: -12 });
  const chain = [filter];
  let drive = null;
  let pre = null;
  if (id === 'electric') {
    pre = new Tone.Gain(1);
    drive = new Tone.Distortion({ distortion: 0.5, oversample: '2x', wet: 0 });
    chain.unshift(pre, drive);
  }
  source.output.chain(...chain, delay, reverb, out);
  let current = { ...params };

  const apply = (p) => {
    current = { ...p };
    source.set(p);
    reverb.wet.value = p.reverb;
    delay.wet.value = p.delay * 0.6;
    if (id === 'acoustic') filter.frequency.value = 1200 + p.character * 9000;
    if (id === 'piano') filter.frequency.value = 900 * 2 ** (p.brightness * 4);
    if (id === 'synth') filter.frequency.value = p.filter;
    if (id === 'electric') {
      const od = p.mode === 'overdrive';
      drive.wet.value = od ? 1 : 0;
      drive.distortion = 0.1 + p.distortion * 0.9;
      pre.gain.value = 0.4 + p.gain * (od ? 2.6 : 1.2);
      filter.frequency.value = od ? 3200 : 6500;
      out.gain.value = od ? 0.75 : 1;
    }
  };
  apply(params);
  let level = out.gain.value;

  return {
    id,
    sampled: Boolean(buffers),
    // Lama bunyi alami sebuah chord; undefined = ditahan sampai dilepas (synth).
    holdFor: () => (id === 'synth' ? undefined : holdSeconds(current.sustain)),
    setParams(p) { apply(p); level = out.gain.value; },
    playChord(chordId, time = Tone.now(), duration = null) {
      const notes = getVoicing(getChord(chordId), id, current.mode);
      const guitar = id === 'acoustic' || id === 'electric';
      const strum = guitar ? (id === 'acoustic' ? 0.028 - current.character * 0.018 : 0.012) : 0;
      const velocity = Math.min(1, 1.6 / Math.sqrt(notes.length)) * 0.8;
      source.releaseAll(time);
      const start = time + 0.005;
      notes.forEach((n, i) => source.attack(n, start + i * strum, velocity));
      // Gitar/piano berhenti setelah durasi sustain; synth ditahan sampai jari pindah.
      const hold = duration ?? (id === 'synth' ? null : holdSeconds(current.sustain));
      if (hold != null) source.releaseAll(start + Math.max(hold, notes.length * strum + 0.02));
    },
    release(time = Tone.now()) { source.releaseAll(time); },
    fadeOut(seconds = 0.08) {
      const t = Tone.now();
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(level, t);
      out.gain.linearRampToValueAtTime(0, t + seconds);
      source.releaseAll(t + seconds);
    },
    dispose() { source.dispose(); [pre, drive, filter, delay, reverb, out].forEach((n) => n?.dispose()); },
  };
}
