import { useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import Slider from '../components/Slider.jsx';
import { getChord } from '../data/chords.js';
import { audioEngine } from '../services/audioEngine.js';
import { createScheduler } from '../services/scheduler.js';
import { usePersistentState } from '../hooks/usePersistentState.js';

export default function Progression({ audio, recording, preset }) {
  const [prog, setProg] = usePersistentState('progression', { chords: ['C', 'G', 'Am', 'F'], bpm: 90, beats: 4, loop: true });
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(-1);
  const ref = useRef(prog);
  ref.current = prog;
  const patch = (p) => setProg((s) => ({ ...s, ...p }));
  const chords = prog.chords.filter(getChord);
  const move = (i, d) => {
    const next = [...chords];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    patch({ chords: next });
  };

  useEffect(() => {
    if (!playing) return undefined;
    const timers = new Set();
    const later = (fn, time) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, (time - Tone.immediate()) * 1000));
      timers.add(id);
    };
    const scheduler = createScheduler({
      now: () => Tone.now(),
      stepSeconds: () => (60 / ref.current.bpm) * ref.current.beats,
      onStep: (step, time) => {
        const { chords: list, loop, bpm, beats } = ref.current;
        if (!list.length || (!loop && step >= list.length)) { later(() => setPlaying(false), time); return false; }
        const i = step % list.length;
        const duration = (60 / bpm) * beats * 0.95;
        audioEngine.play(list[i], { source: 'progression', time, duration });
        later(() => setIndex(i), time);
        return true;
      },
    });
    scheduler.start();
    return () => { scheduler.stop(); timers.forEach(clearTimeout); setIndex(-1); audioEngine.release('progression'); };
  }, [playing]);

  const play = async () => {
    await audio.enable();
    for (let i = 0; i < 40 && !audioEngine.getState().instrument; i += 1) await new Promise((r) => setTimeout(r, 50));
    setPlaying(true);
  };

  return (
    <div className="page">
      <h1>Chord Progression</h1>
      <div className="panel">
        <span className="eyebrow">Tambah chord dari preset “{preset.name}”</span>
        <div className="row wrap">{preset.chords.map((id) => <button className="btn" key={id} onClick={() => patch({ chords: [...chords, id] })}>+ {id}</button>)}</div>
      </div>
      <ol className="sequence">
        {chords.map((id, i) => (
          <li key={`${id}-${i}`} className={`panel ${index === i ? 'selected' : ''}`}>
            <strong>{id}</strong>
            <span className="hint">{getChord(id).notes.join(' ')}</span>
            <div className="row">
              <button className="btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Geser ${id} ke kiri`}>←</button>
              <button className="btn" disabled={i === chords.length - 1} onClick={() => move(i, 1)} aria-label={`Geser ${id} ke kanan`}>→</button>
              <button className="btn" onClick={() => patch({ chords: chords.filter((_, j) => j !== i) })} aria-label={`Hapus ${id}`}>✕</button>
            </div>
          </li>
        ))}
        {!chords.length && <li className="hint">Progression masih kosong. Tambahkan chord di atas.</li>}
      </ol>
      <div className="panel">
        <Slider label="Tempo (BPM)" min={40} max={220} step={1} value={prog.bpm} format={(v) => v} onChange={(bpm) => patch({ bpm })} />
        <label className="field">Ketukan per chord
          <select value={prog.beats} onChange={(e) => patch({ beats: Number(e.target.value) })}>{[1, 2, 4, 8].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label className="check"><input type="checkbox" checked={prog.loop} onChange={(e) => patch({ loop: e.target.checked })} />Loop</label>
        <div className="row">
          <button className="btn primary" onClick={play} disabled={playing || !chords.length}>▶ Play Progression</button>
          <button className="btn" onClick={() => setPlaying(false)} disabled={!playing}>■ Stop Progression</button>
          {!recording.active && <button className="btn" onClick={recording.start}>● Rekam</button>}
        </div>
      </div>
    </div>
  );
}
