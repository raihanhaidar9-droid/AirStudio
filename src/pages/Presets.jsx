import { useState } from 'react';
import { CHORD_TYPES, ROOTS, getChord } from '../data/chords.js';
import { MAX_CHORDS } from '../data/chordPresets.js';
import { audioEngine } from '../services/audioEngine.js';
import { previewChord } from '../services/preview.js';

const CATEGORIES = [...new Set(CHORD_TYPES.map((t) => t.category))];

export default function Presets({ presets, preset, setPresets, update, audio }) {
  const [editingId, setEditingId] = useState(() => (preset.builtIn ? presets[1]?.id : preset.id) ?? null);
  const [name, setName] = useState('');
  const [root, setRoot] = useState('C');
  const [suffix, setSuffix] = useState('');
  const editing = presets.find((p) => p.id === editingId && !p.builtIn);
  const chord = getChord(root + suffix);
  const custom = presets.filter((p) => !p.builtIn);

  const change = (id, fn) => setPresets((list) => list.map((p) => (p.id === id ? { ...p, ...fn(p) } : p)));
  const create = (chords = []) => {
    const item = { id: `p${Date.now().toString(36)}`, name: name.trim() || `Preset ${custom.length + 1}`, chords };
    setPresets((list) => [...list, item]);
    setEditingId(item.id);
    setName('');
  };
  const remove = (p) => {
    if (!window.confirm(`Hapus preset "${p.name}"?`)) return;
    setPresets((list) => list.filter((x) => x.id !== p.id));
    if (preset.id === p.id) update('presetId', 'default');
  };
  const move = (i, d) => change(editing.id, (p) => {
    const chords = [...p.chords];
    [chords[i], chords[i + d]] = [chords[i + d], chords[i]];
    return { chords };
  });
  const full = editing && editing.chords.length >= MAX_CHORDS;
  const exists = editing?.chords.includes(chord.id);

  return (
    <div className="page">
      <h1>Preset Chord</h1>
      <p className="hint">Roda hanya menampilkan chord dari preset yang sedang dipakai.</p>

      <section className="panel">
        <h2>Create Preset</h2>
        <div className="row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama preset, mis. Lagu Pop" maxLength={40} aria-label="Nama preset" />
          <button className="btn primary" onClick={() => create()}>+ Create Preset</button>
          <button className="btn" onClick={() => create([...preset.chords])}>Salin preset aktif</button>
        </div>
      </section>

      <div className="grid">
        {presets.map((p) => (
          <article key={p.id} className={`panel ${preset.id === p.id ? 'selected' : ''}`} data-preset={p.id}>
            <h3>{p.name}</h3>
            <p className="hint">{p.chords.length ? p.chords.join(' · ') : 'Belum ada chord'}</p>
            <div className="row">
              <button className="btn accent" disabled={!p.chords.length || preset.id === p.id} onClick={() => update('presetId', p.id)}>{preset.id === p.id ? '● Dipakai' : 'Pakai'}</button>
              {!p.builtIn && <button className="btn" onClick={() => setEditingId(p.id)} aria-pressed={editingId === p.id}>Edit</button>}
              {!p.builtIn && <button className="btn ghost" onClick={() => remove(p)}>Hapus</button>}
            </div>
          </article>
        ))}
      </div>

      {editing ? (
        <section className="panel editor">
          <h2>Edit preset</h2>
          <label className="field">Nama<input value={editing.name} maxLength={40} onChange={(e) => change(editing.id, () => ({ name: e.target.value }))} /></label>

          <span className="eyebrow">Add Chord · 1. Nada dasar</span>
          <div className="row">{ROOTS.map((r) => <button key={r} className="btn chip" aria-pressed={root === r} onClick={() => setRoot(r)}>{r}</button>)}</div>
          <span className="eyebrow">2. Jenis chord</span>
          {CATEGORIES.map((cat) => (
            <div className="row" key={cat}>
              <span className="hint category">{cat}</span>
              {CHORD_TYPES.filter((t) => t.category === cat).map((t) => (
                <button key={t.suffix} className="btn chip" title={t.label} aria-pressed={suffix === t.suffix} onClick={() => setSuffix(t.suffix)}>{root}{t.suffix}</button>
              ))}
            </div>
          ))}
          <p className="notes">{chord.name}: {chord.notes.join(' – ')}</p>
          <div className="row">
            <button className="btn" onClick={async () => { await previewChord(audio, audioEngine, chord.id); }}>▶ Preview</button>
            <button className="btn primary" disabled={full || exists} onClick={() => change(editing.id, (p) => ({ chords: [...p.chords, chord.id] }))}>
              {exists ? 'Sudah ada' : full ? `Maksimal ${MAX_CHORDS}` : `+ Add Chord ${chord.id}`}
            </button>
          </div>

          <h3>Isi preset ({editing.chords.length}/{MAX_CHORDS}) — urutan searah jarum jam dari atas</h3>
          <ol className="sequence">
            {editing.chords.map((id, i) => (
              <li key={id} className="panel">
                <strong>{id}</strong>
                <div className="row">
                  <button className="btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Geser ${id} ke kiri`}>←</button>
                  <button className="btn" disabled={i === editing.chords.length - 1} onClick={() => move(i, 1)} aria-label={`Geser ${id} ke kanan`}>→</button>
                  <button className="btn" onClick={() => change(editing.id, (p) => ({ chords: p.chords.filter((c) => c !== id) }))} aria-label={`Keluarkan ${id}`}>✕</button>
                </div>
              </li>
            ))}
          </ol>
          {editing.chords.length > 12 && <p className="hint">Lebih dari 12 chord membuat sektor sempit dan lebih sulit ditunjuk.</p>}
        </section>
      ) : <p className="hint">Buat preset baru atau tekan Edit untuk menambahkan chord.</p>}
    </div>
  );
}
