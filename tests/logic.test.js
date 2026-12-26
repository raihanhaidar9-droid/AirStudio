import { describe, expect, it } from 'vitest';
import { CHORDS, PITCH_CLASS } from '../src/data/chords.js';
import { getVoicing, noteToMidi } from '../src/services/chordEngine.js';
import { createPinch, createSelector, detectSector } from '../src/utils/chordDetection.js';
import { toWheel, videoToStage } from '../src/utils/coordinateUtils.js';
import { createSmoother } from '../src/utils/smoothing.js';
import { createRecorder, toMidi, toWav } from '../src/services/recordingEngine.js';
import { merge } from '../src/services/storage.js';

const at = (deg, r = 0.7) => ({ x: Math.sin((deg * Math.PI) / 180) * r, y: -Math.cos((deg * Math.PI) / 180) * r });

describe('teori chord', () => {
  const table = { C: 'C E G', D: 'D F# A', E: 'E G# B', F: 'F A C', G: 'G B D', A: 'A C# E', B: 'B D# F#', Am: 'A C E', Em: 'E G B', Dm: 'D F A', 'F#m': 'F# A C#', Bm: 'B D F#' };
  it('12 chord sesuai tabel', () => {
    expect(CHORDS).toHaveLength(12);
    CHORDS.forEach((c) => expect(c.notes.join(' ')).toBe(table[c.id]));
  });
  it('semua voicing hanya berisi nada chord, lengkap, pada 4 instrumen', () => {
    for (const c of CHORDS) {
      const expected = c.notes.map((n) => PITCH_CLASS[n]).sort();
      for (const [inst, mode] of [['acoustic'], ['electric', 'clean'], ['electric', 'overdrive'], ['piano'], ['synth']]) {
        const got = [...new Set(getVoicing(c, inst, mode).map((n) => noteToMidi(n) % 12))].sort();
        expect(got, `${c.id} ${inst} ${mode}`).toEqual(expected);
      }
    }
  });
});

describe('deteksi sektor', () => {
  it('12 sektor berurutan tanpa celah', () => {
    for (let i = 0; i < 12; i += 1) expect(detectSector(at(i * 30))).toBe(i);
    for (let d = 0; d < 360; d += 0.5) expect(typeof detectSector(at(d))).toBe('number');
  });
  it('pusat dan luar roda', () => {
    expect(detectSector({ x: 0, y: 0 })).toBe('center');
    expect(detectSector(at(0, 1.3))).toBeNull();
  });
  it('hysteresis menahan di perbatasan', () => {
    expect(detectSector(at(17))).toBe(1);
    expect(detectSector(at(17), 0)).toBe(0);
    expect(detectSector(at(21), 0)).toBe(1);
  });
  it('debounce dan tidak memicu berulang', () => {
    const s = createSelector(() => 70);
    let changes = 0;
    for (let t = 0; t <= 1000; t += 16) changes += s.update(at(90), t).changed ? 1 : 0;
    expect(changes).toBe(1);
    expect(s.update(at(180), 1016).changed).toBe(false);
    expect(s.update(at(90), 1032).changed).toBe(false);
  });
  it('cubit memicu sekali sampai dilepas', () => {
    const pinch = createPinch();
    const lm = (gap) => Object.assign(Array.from({ length: 21 }, () => ({ x: 0, y: 0 })), { 4: { x: gap, y: 0 }, 9: { x: 0, y: 1 } });
    expect([lm(0.1), lm(0.1), lm(0.35), lm(0.1), lm(0.6), lm(0.1)].map(pinch)).toEqual([true, false, false, false, false, true]);
  });
});

describe('koordinat', () => {
  const video = { w: 640, h: 480 };
  it('mirror membalik sumbu x', () => {
    expect(videoToStage({ x: 0.25, y: 0.5 }, video, video, false)).toEqual({ x: 160, y: 240 });
    expect(videoToStage({ x: 0.25, y: 0.5 }, video, video, true)).toEqual({ x: 480, y: 240 });
  });
  it('object-fit cover pada panggung portrait', () => {
    expect(videoToStage({ x: 0.5, y: 0.5 }, video, { w: 300, h: 400 }, true)).toEqual({ x: 150, y: 200 });
  });
  it('area dan kalibrasi', () => {
    expect(toWheel({ x: 320, y: 24 }, video).y).toBeCloseTo(-1);
    expect(toWheel({ x: 320, y: 132 }, video, { area: 0.5 }).y).toBeCloseTo(-1);
    expect(toWheel({ x: 128, y: 96 }, video, { calibration: { x0: 0.2, y0: 0.2, x1: 0.8, y1: 0.8 } })).toEqual({ x: -1, y: -1 });
  });
  it('smoothing mendekati target bertahap', () => {
    const s = createSmoother(() => 0.5);
    s.next({ x: 0, y: 0 }, 0);
    const p = s.next({ x: 100, y: 0 }, 16);
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(50);
  });
});

describe('rekaman dan export', () => {
  const sound = { piano: { sustain: 1 } };
  const record = () => {
    let t = 10;
    const r = createRecorder(() => t);
    r.start();
    t = 11; r.handle({ type: 'on', chordId: 'C', instrument: 'piano' }, sound);
    t = 12; r.handle({ type: 'on', chordId: 'G', instrument: 'piano', duration: 0.5 }, sound);
    t = 14; r.handle({ type: 'off' }, sound);
    return r.stop();
  };
  it('mencatat waktu dan durasi', () => {
    const { duration, events } = record();
    expect(duration).toBe(4);
    expect(events.map((e) => [e.chordId, e.time, e.duration])).toEqual([['C', 1, 1], ['G', 2, 0.5]]);
  });
  it('MIDI: header, panjang track, jumlah note on/off', () => {
    const m = toMidi(record());
    expect(String.fromCharCode(...m.slice(0, 4))).toBe('MThd');
    expect(new DataView(m.buffer).getUint32(18)).toBe(m.length - 22);
    expect(m.filter((b) => b === 0x90)).toHaveLength(10);
  });
  it('WAV: header dan ukuran', () => {
    const w = toWav([new Float32Array(10), new Float32Array(10)], 44100);
    expect(String.fromCharCode(...w.slice(0, 4))).toBe('RIFF');
    expect(w.length).toBe(84);
  });
  it('merge preferensi lama dengan default', () => {
    expect(merge({ a: 1, b: { c: 2 }, d: null }, { b: {}, a: 'x', d: { x: 1 } })).toEqual({ a: 1, b: { c: 2 }, d: { x: 1 } });
  });
});
