import { getChord } from '../data/chords.js';

export default function ChordInfo({ chordId }) {
  const chord = chordId && getChord(chordId);
  return (
    <div className="panel chord-info" aria-live="polite">
      <span className="eyebrow">Chord aktif</span>
      <strong>{chord ? chord.name : '—'}</strong>
      <span>{chord ? chord.notes.join(' · ') : 'Arahkan telunjuk ke salah satu sektor'}</span>
    </div>
  );
}
