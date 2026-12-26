import { getChord } from '../data/chords.js';
import { getVoicing, noteToMidi } from './chordEngine.js';

// Mencatat event chord; waktu dalam detik relatif terhadap awal rekaman.
export function createRecorder(clock = () => performance.now() / 1000) {
  let start = null;
  let events = [];
  let open = null;
  const t = () => clock() - start;
  const close = () => {
    if (!open) return;
    const max = open.maxDuration ?? Infinity;
    delete open.maxDuration;
    open.duration = Math.max(0.05, Math.min(max, t() - open.time));
    events.push(open);
    open = null;
  };
  return {
    get recording() { return start !== null; },
    get count() { return events.length + (open ? 1 : 0); },
    start() { start = clock(); events = []; open = null; },
    handle(e, sound) {
      if (start === null) return;
      close();
      if (e.type === 'on') {
        open = { chordId: e.chordId, instrument: e.instrument, time: t(), maxDuration: e.duration, sound: { ...sound[e.instrument] } };
      }
    },
    stop() {
      if (start === null) return null;
      close();
      const duration = t();
      start = null;
      return { duration, events };
    },
  };
}

const varLen = (n) => {
  const bytes = [n & 0x7f];
  for (let v = n >> 7; v > 0; v >>= 7) bytes.unshift((v & 0x7f) | 0x80);
  return bytes;
};
const PROGRAMS = { acoustic: 25, electric: 27, piano: 0, synth: 81 };

// Standard MIDI File format 0, 120 BPM, 480 tick per ketukan (960 tick per detik).
export function toMidi({ events }) {
  const list = [];
  for (const e of events) {
    const notes = getVoicing(getChord(e.chordId), e.instrument, e.sound?.mode).map(noteToMidi);
    const on = Math.round(e.time * 960);
    const off = Math.round((e.time + e.duration) * 960);
    const program = e.instrument === 'electric' && e.sound?.mode === 'overdrive' ? 29 : PROGRAMS[e.instrument];
    list.push({ tick: on, order: 1, data: [0xc0, program] });
    notes.forEach((n) => {
      list.push({ tick: on, order: 2, data: [0x90, n, 90] });
      list.push({ tick: off, order: 0, data: [0x80, n, 0] });
    });
  }
  list.sort((a, b) => a.tick - b.tick || a.order - b.order);
  let last = 0;
  const track = [0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20];
  for (const ev of list) {
    track.push(...varLen(ev.tick - last), ...ev.data);
    last = ev.tick;
  }
  track.push(0x00, 0xff, 0x2f, 0x00);
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  return new Uint8Array([0x4d, 0x54, 0x68, 0x64, ...u32(6), 0, 0, 0, 1, 0x01, 0xe0, 0x4d, 0x54, 0x72, 0x6b, ...u32(track.length), ...track]);
}

export function toWav(channels, sampleRate) {
  const n = channels.length;
  const frames = channels[0].length;
  const view = new DataView(new ArrayBuffer(44 + frames * n * 2));
  const str = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, 36 + frames * n * 2, true); str(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, n, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * n * 2, true);
  view.setUint16(32, n * 2, true); view.setUint16(34, 16, true); str(36, 'data'); view.setUint32(40, frames * n * 2, true);
  let o = 44;
  for (let i = 0; i < frames; i += 1) {
    for (let c = 0; c < n; c += 1) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Uint8Array(view.buffer);
}
