// Tambah chord baru di sini. Urutan CHORDS = urutan sektor roda (searah jarum jam dari atas).
export const PITCH_CLASS = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

const make = (id, root, quality, notes, guitar) => ({
  id, root, quality, notes, guitar,
  name: `${root} ${quality === 'major' ? 'Major' : 'Minor'}`,
});

export const CHORDS = [
  make('C', 'C', 'major', ['C', 'E', 'G'], 'C3 E3 G3 C4 E4'),
  make('D', 'D', 'major', ['D', 'F#', 'A'], 'D3 A3 D4 F#4'),
  make('E', 'E', 'major', ['E', 'G#', 'B'], 'E2 B2 E3 G#3 B3 E4'),
  make('F', 'F', 'major', ['F', 'A', 'C'], 'F2 C3 F3 A3 C4 F4'),
  make('G', 'G', 'major', ['G', 'B', 'D'], 'G2 B2 D3 G3 B3 G4'),
  make('A', 'A', 'major', ['A', 'C#', 'E'], 'A2 E3 A3 C#4 E4'),
  make('B', 'B', 'major', ['B', 'D#', 'F#'], 'B2 F#3 B3 D#4 F#4'),
  make('Am', 'A', 'minor', ['A', 'C', 'E'], 'A2 E3 A3 C4 E4'),
  make('Em', 'E', 'minor', ['E', 'G', 'B'], 'E2 B2 E3 G3 B3 E4'),
  make('Dm', 'D', 'minor', ['D', 'F', 'A'], 'D3 A3 D4 F4'),
  make('F#m', 'F#', 'minor', ['F#', 'A', 'C#'], 'F#2 C#3 F#3 A3 C#4 F#4'),
  make('Bm', 'B', 'minor', ['B', 'D', 'F#'], 'B2 F#3 B3 D4 F#4'),
];

export const getChord = (id) => CHORDS.find((c) => c.id === id);
