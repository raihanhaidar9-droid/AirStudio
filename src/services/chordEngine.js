import { PITCH_CLASS } from '../data/chords.js';

export const noteToMidi = (note) => {
  const [, pc, oct] = /^([A-G]#?)(-?\d)$/.exec(note);
  return (Number(oct) + 1) * 12 + PITCH_CLASS[pc];
};

const NAMES = Object.keys(PITCH_CLASS);
export const midiToNote = (m) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;

// Voicing per instrumen agar register terdengar natural.
export function getVoicing(chord, instrumentId, mode) {
  if (instrumentId === 'acoustic') return chord.guitar.split(' ');
  if (instrumentId === 'electric') {
    const shape = chord.guitar.split(' ');
    // Overdrive dengan terlalu banyak nada menjadi keruh: pakai 4 nada terbawah.
    return mode === 'overdrive' ? shape.slice(0, 4) : shape;
  }
  const rootPc = PITCH_CLASS[chord.root];
  const third = chord.quality === 'major' ? 4 : 3;
  const base = 60 + rootPc - (rootPc > 6 ? 12 : 0); // triad di sekitar C4
  const triad = [base, base + third, base + 7];
  const bass = instrumentId === 'piano' ? [base - 24, base - 12] : [base - 12];
  return [...bass, ...triad].map(midiToNote);
}
