import { PITCH_CLASS, ROOTS } from '../data/chords.js';

export const noteToMidi = (note) => {
  const [, pc, oct] = /^([A-G]#?)(-?\d)$/.exec(note);
  return (Number(oct) + 1) * 12 + PITCH_CLASS[pc];
};

export const midiToNote = (m) => `${ROOTS[m % 12]}${Math.floor(m / 12) - 1}`;

// Bass di senar rendah, lalu nada lain disusun ke atas. Semua nada chord tetap ada.
function guitarShape(chord) {
  const bass = 40 + ((PITCH_CLASS[chord.root] - 4 + 12) % 12); // E2..D#3
  const hasFifth = chord.intervals.includes(7);
  const upper = chord.intervals.filter((i) => i !== 0 && !(hasFifth && i === 7)).map((i) => bass + 12 + i);
  const low = hasFifth ? [bass, bass + 7] : [bass];
  return [...new Set([...low, bass + 12, ...upper])].sort((a, b) => a - b).map(midiToNote);
}

// Voicing per instrumen agar register terdengar natural.
export function getVoicing(chord, instrumentId, mode) {
  if (instrumentId === 'acoustic' || instrumentId === 'electric') {
    const shape = chord.guitar ? chord.guitar.split(' ') : guitarShape(chord);
    // Overdrive dengan banyak nada menjadi keruh; hanya chord 3 nada yang dipangkas.
    return instrumentId === 'electric' && mode === 'overdrive' && chord.intervals.length <= 3 ? shape.slice(0, 4) : shape;
  }
  const rootPc = PITCH_CLASS[chord.root];
  const base = 60 + rootPc - (rootPc > 6 ? 12 : 0); // di sekitar C4
  const bass = instrumentId === 'piano' ? [base - 24, base - 12] : [base - 12];
  return [...bass, ...chord.intervals.map((i) => base + i)].map(midiToNote);
}
