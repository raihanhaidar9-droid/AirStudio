export const PITCH_CLASS = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const ROOTS = Object.keys(PITCH_CLASS);

// [akhiran, nama, kategori, derajat]. Derajat ditulis seperti teori musik: 1 b3 5 b7 9 ...
const TYPE_TABLE = [
  ['', 'Major', 'Dasar', '1 3 5'], ['m', 'Minor', 'Dasar', '1 b3 5'], ['dim', 'Diminished', 'Dasar', '1 b3 b5'],
  ['aug', 'Augmented', 'Dasar', '1 3 #5'], ['5', 'Power', 'Dasar', '1 5'],
  ['sus2', 'Sus2', 'Sus', '1 2 5'], ['sus4', 'Sus4', 'Sus', '1 4 5'], ['7sus2', '7 Sus2', 'Sus', '1 2 5 b7'],
  ['7sus4', '7 Sus4', 'Sus', '1 4 5 b7'], ['maj7sus2', 'Major 7 Sus2', 'Sus', '1 2 5 7'],
  ['maj7sus4', 'Major 7 Sus4', 'Sus', '1 4 5 7'], ['9sus4', '9 Sus4', 'Sus', '1 4 5 b7 9'],
  ['6', 'Major 6', '6 & add', '1 3 5 6'], ['m6', 'Minor 6', '6 & add', '1 b3 5 6'], ['69', '6/9', '6 & add', '1 3 5 6 9'],
  ['m69', 'Minor 6/9', '6 & add', '1 b3 5 6 9'], ['add9', 'Add 9', '6 & add', '1 3 5 9'],
  ['madd9', 'Minor Add 9', '6 & add', '1 b3 5 9'], ['add11', 'Add 11', '6 & add', '1 3 5 11'],
  ['7', 'Dominant 7', '7', '1 3 5 b7'], ['maj7', 'Major 7', '7', '1 3 5 7'], ['m7', 'Minor 7', '7', '1 b3 5 b7'],
  ['mMaj7', 'Minor Major 7', '7', '1 b3 5 7'], ['dim7', 'Diminished 7', '7', '1 b3 b5 bb7'],
  ['m7b5', 'Half Diminished', '7', '1 b3 b5 b7'], ['7b5', '7 Flat 5', '7', '1 3 b5 b7'],
  ['7#5', 'Augmented 7', '7', '1 3 #5 b7'], ['maj7#5', 'Augmented Major 7', '7', '1 3 #5 7'],
  ['9', 'Dominant 9', '9', '1 3 5 b7 9'], ['maj9', 'Major 9', '9', '1 3 5 7 9'], ['m9', 'Minor 9', '9', '1 b3 5 b7 9'],
  ['mMaj9', 'Minor Major 9', '9', '1 b3 5 7 9'], ['7b9', '7 Flat 9', '9', '1 3 5 b7 b9'], ['7#9', '7 Sharp 9', '9', '1 3 5 b7 #9'],
  ['11', 'Dominant 11', '11 & 13', '1 5 b7 9 11'], ['maj11', 'Major 11', '11 & 13', '1 5 7 9 11'],
  ['m11', 'Minor 11', '11 & 13', '1 b3 5 b7 9 11'], ['maj7#11', 'Major 7 Sharp 11', '11 & 13', '1 3 5 7 #11'],
  ['13', 'Dominant 13', '11 & 13', '1 3 5 b7 9 13'], ['maj13', 'Major 13', '11 & 13', '1 3 5 7 9 13'],
  ['m13', 'Minor 13', '11 & 13', '1 b3 5 b7 9 13'],
];

const LETTERS = 'CDEFGAB';
const NATURAL = [0, 2, 4, 5, 7, 9, 11];

const parseDegree = (token) => {
  const [, acc, num] = /^(bb|b|#)?(\d+)$/.exec(token);
  const degree = Number(num);
  const semis = NATURAL[(degree - 1) % 7] + (degree > 7 ? 12 : 0) + ({ bb: -2, b: -1, '#': 1 }[acc] || 0);
  return { degree, semis };
};

export const CHORD_TYPES = TYPE_TABLE.map(([suffix, label, category, formula]) => ({
  suffix, label, category, formula, degrees: formula.split(' ').map(parseDegree),
}));

// Ejaan nada mengikuti teori: huruf ditentukan derajat, lalu diberi kres/mol yang sesuai.
function spell(root, { degree, semis }) {
  const letter = (LETTERS.indexOf(root[0]) + degree - 1) % 7;
  const diff = ((PITCH_CLASS[root] + semis - NATURAL[letter] + 18) % 12) - 6;
  return LETTERS[letter] + (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff));
}

// Bentuk gitar untuk 12 chord dasar; chord lain dihitung otomatis di chordEngine.
const SHAPES = {
  C: 'C3 E3 G3 C4 E4', D: 'D3 A3 D4 F#4', E: 'E2 B2 E3 G#3 B3 E4', F: 'F2 C3 F3 A3 C4 F4', G: 'G2 B2 D3 G3 B3 G4',
  A: 'A2 E3 A3 C#4 E4', B: 'B2 F#3 B3 D#4 F#4', Am: 'A2 E3 A3 C4 E4', Em: 'E2 B2 E3 G3 B3 E4', Dm: 'D3 A3 D4 F4',
  'F#m': 'F#2 C#3 F#3 A3 C#4 F#4', Bm: 'B2 F#3 B3 D4 F#4',
};

const cache = new Map();
export function getChord(id) {
  if (cache.has(id)) return cache.get(id);
  const match = /^([A-G]#?)(.*)$/.exec(id || '');
  const type = match && CHORD_TYPES.find((t) => t.suffix === match[2]);
  if (!type || !(match[1] in PITCH_CLASS)) return undefined;
  const root = match[1];
  const chord = {
    id, root, type, name: `${root} ${type.label}`,
    quality: type.suffix === '' ? 'major' : type.suffix === 'm' ? 'minor' : type.label.toLowerCase(),
    intervals: type.degrees.map((d) => d.semis),
    notes: type.degrees.map((d) => spell(root, d)),
    guitar: SHAPES[id],
  };
  cache.set(id, chord);
  return chord;
}

// 12 chord bawaan (preset default).
export const CHORDS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Am', 'Em', 'Dm', 'F#m', 'Bm'].map(getChord);
