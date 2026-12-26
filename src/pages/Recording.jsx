import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../services/audioEngine.js';
import { toMidi, toWav } from '../services/recordingEngine.js';
import { playRecording, renderRecording } from '../services/playback.js';
import { load, save } from '../services/storage.js';

function download(bytes, name, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const fmt = (s) => `${s.toFixed(1)} s`;
const fileName = (r) => r.name.replace(/[^\p{L}\p{N} _.-]/gu, '-') || 'rekaman';

export default function Recording({ recording, audio, settings }) {
  const [list, setList] = useState(() => load('recordings', []));
  const [playing, setPlaying] = useState(null); // { id, chord }
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null);
  const [name, setName] = useState('');
  const stopRef = useRef(null);
  const run = useRef(0);
  const { draft } = recording;

  const stop = () => { run.current += 1; stopRef.current?.(); stopRef.current = null; setPlaying(null); };
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (next) => {
    if (!save('recordings', next)) { setMessage('Gagal menyimpan: penyimpanan browser penuh atau diblokir.'); return false; }
    setList(next);
    return true;
  };
  const saveDraft = () => {
    const item = { id: Date.now().toString(36), createdAt: new Date().toISOString(), name: name.trim() || `Rekaman ${list.length + 1}`, ...draft };
    if (persist([item, ...list])) { recording.setDraft(null); setName(''); setMessage('Rekaman disimpan.'); }
  };
  const play = async (rec) => {
    stop();
    const mine = run.current;
    setMessage(null);
    try {
      await audio.enable();
      setPlaying({ id: rec.id, chord: null });
      const cancel = await playRecording(rec, audioEngine.output, {
        onChord: (chord) => setPlaying({ id: rec.id, chord }),
        onEnd: () => setPlaying(null),
      });
      if (mine !== run.current) cancel(); else stopRef.current = cancel;
    } catch (e) { setPlaying(null); setMessage(`Playback gagal: ${e.message}`); }
  };
  const exportWav = async (rec) => {
    setBusy(rec.id);
    setMessage(null);
    try {
      const { channels, sampleRate } = await renderRecording(rec, settings.volume);
      download(toWav(channels, sampleRate), `${fileName(rec)}.wav`, 'audio/wav');
    } catch (e) { setMessage(`Export WAV gagal: ${e.message}`); }
    setBusy(null);
  };

  const card = (rec, actions) => (
    <article className={`panel ${playing?.id === rec.id ? 'selected' : ''}`} key={rec.id}>
      <h3>{rec.name}</h3>
      <p className="hint">{fmt(rec.duration)} · {rec.events.length} chord{playing?.id === rec.id && playing.chord ? ` · sekarang: ${playing.chord}` : ''}</p>
      <div className="row wrap">
        {playing?.id === rec.id
          ? <button className="btn" onClick={stop}>■ Stop Playback</button>
          : <button className="btn primary" onClick={() => play(rec)}>▶ Playback</button>}
        <button className="btn" disabled={busy === rec.id} onClick={() => exportWav(rec)}>{busy === rec.id ? 'Merender…' : 'Export WAV'}</button>
        <button className="btn" onClick={() => download(toMidi(rec), `${fileName(rec)}.mid`, 'audio/midi')}>Export MIDI</button>
        {actions}
      </div>
      <details>
        <summary>Detail event</summary>
        <div className="table-wrap"><table>
          <thead><tr><th>Waktu</th><th>Chord</th><th>Durasi</th><th>Instrumen</th></tr></thead>
          <tbody>{rec.events.map((e, i) => <tr key={i}><td>{fmt(e.time)}</td><td>{e.chordId}</td><td>{fmt(e.duration)}</td><td>{e.instrument}</td></tr>)}</tbody>
        </table></div>
      </details>
    </article>
  );

  return (
    <div className="page">
      <h1>Recording</h1>
      <p className="hint">Rekam permainan dengan tangan (panggung tetap tampil di halaman ini) atau dari Chord Progression.</p>
      <div className="row">
        {recording.active
          ? <button className="btn danger" onClick={recording.stop}>■ Stop Recording</button>
          : <button className="btn primary" onClick={() => { stop(); recording.start(); }}>● Start Recording</button>}
      </div>
      {message && <div className="notice warn" role="status">{message}</div>}
      {draft?.empty && <div className="notice warn">Tidak ada chord yang terekam.</div>}
      {draft && !draft.empty && (
        <>
          <h2>Rekaman baru (belum disimpan)</h2>
          <label className="field">Nama<input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Rekaman ${list.length + 1}`} /></label>
          {card({ id: 'draft', name: name || 'Draft', ...draft }, (
            <>
              <button className="btn accent" onClick={saveDraft}>Save Recording</button>
              <button className="btn ghost" onClick={() => { stop(); recording.setDraft(null); }}>Buang</button>
            </>
          ))}
        </>
      )}
      <h2>Tersimpan</h2>
      {!list.length && <p className="hint">Belum ada rekaman tersimpan.</p>}
      {list.map((rec) => card(rec, (
        <button className="btn ghost" onClick={() => { if (window.confirm(`Hapus "${rec.name}"?`)) { stop(); persist(list.filter((r) => r.id !== rec.id)); } }}>Delete Recording</button>
      )))}
    </div>
  );
}
