import { useState } from 'react';
import { CHORD_TYPES, ROOTS, getChord } from '../data/chords.js';
import { audioEngine } from '../services/audioEngine.js';
import { getVoicing } from '../services/chordEngine.js';
import { previewChord } from '../services/preview.js';
import { INSTRUMENTS } from '../data/instruments.js';

export default function ChordLibrary({ settings, update, audio }) {
  const [root, setRoot] = useState('C');
  const mode = settings.sound.electric.mode;
  return (
    <div className="page">
      <h1>Chord Library</h1>
      <p className="hint">Pilih nada dasar. Angka menunjukkan derajat dari tangga nada mayor: b menurunkan setengah nada, # menaikkan.</p>
      <div className="row">{ROOTS.map((r) => <button key={r} className="btn chip" aria-pressed={root === r} onClick={() => setRoot(r)}>{r}</button>)}</div>
      <label className="field">Instrumen preview
        <select value={settings.instrument} onChange={(e) => update('instrument', e.target.value)}>
          {INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </label>
      {[...new Set(CHORD_TYPES.map((t) => t.category))].map((category) => (
        <section key={category}>
          <h2>{category}</h2>
          <div className="grid">
            {CHORD_TYPES.filter((t) => t.category === category).map((t) => {
              const c = getChord(root + t.suffix);
              return (
                <article className="panel" key={c.id}>
                  <h3>{c.name}</h3>
                  <p className="notes">{c.notes.join(' – ')}</p>
                  <p className="hint">Formula: {t.formula}<br />Voicing: {getVoicing(c, settings.instrument, mode).join(' ')}</p>
                  <button className="btn" onClick={() => previewChord(audio, audioEngine, c.id)}>▶ Preview</button>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
