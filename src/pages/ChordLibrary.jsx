import { CHORDS } from '../data/chords.js';
import { audioEngine } from '../services/audioEngine.js';
import { getVoicing } from '../services/chordEngine.js';
import { INSTRUMENTS } from '../data/instruments.js';

export default function ChordLibrary({ settings, update, audio }) {
  const preview = async (id) => {
    await audio.enable();
    // Pada pemakaian pertama, tunggu instrumen terpasang.
    for (let i = 0; i < 40 && !audioEngine.getState().instrument; i += 1) await new Promise((r) => setTimeout(r, 50));
    audioEngine.play(id, { source: 'preview', duration: 1.6 });
  };
  const mode = settings.sound.electric.mode;
  return (
    <div className="page">
      <h1>Chord Library</h1>
      <p className="hint">Triad mayor = root + 4 semitone + 7 semitone. Triad minor = root + 3 semitone + 7 semitone. Nada ketiga menentukan warna: mayor cerah, minor sendu.</p>
      <label className="field">Instrumen preview
        <select value={settings.instrument} onChange={(e) => update('instrument', e.target.value)}>
          {INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </label>
      {['major', 'minor'].map((quality) => (
        <section key={quality}>
          <h2>{quality === 'major' ? 'Major' : 'Minor'}</h2>
          <div className="grid">
            {CHORDS.filter((c) => c.quality === quality).map((c) => (
              <article className="panel" key={c.id}>
                <h3>{c.name}</h3>
                <p className="notes">{c.notes.join(' – ')}</p>
                <p className="hint">Interval: 1 – {quality === 'major' ? '3' : '♭3'} – 5<br />Voicing: {getVoicing(c, settings.instrument, mode).join(' ')}</p>
                <button className="btn" onClick={() => preview(c.id)}>▶ Preview</button>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
