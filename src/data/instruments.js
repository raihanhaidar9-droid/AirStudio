export const INSTRUMENTS = [
  { id: 'acoustic', name: 'Acoustic Guitar', description: 'Senar baja yang hangat dan natural, dengan strum halus.' },
  { id: 'electric', name: 'Electric Guitar', description: 'Clean yang jernih atau overdrive yang menggeram.' },
  { id: 'piano', name: 'Piano', description: 'Grand piano dengan bass dalam dan sustain panjang.' },
  { id: 'synth', name: 'Synthesizer', description: 'Osilator elektronik: classic, pad lembut, atau lead.' },
];

const files = (s) => Object.fromEntries(s.split(' ').map((n) => [n.replace('s', '#'), `${n}.mp3`]));

export const SAMPLE_SETS = {
  acoustic: files('E2 G2 As2 Cs3 E3 G3 As3 Cs4 E4 G4 As4 Cs5'),
  electric: files('E2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5'),
  piano: files('C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5'),
};
