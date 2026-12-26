import { useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import Slider from './Slider.jsx';
import { createScheduler } from '../services/scheduler.js';
import { usePersistentState } from '../hooks/usePersistentState.js';

// Terpasang di semua halaman; klik langsung ke output agar tidak ikut terekam.
export default function Metronome({ audio }) {
  const [cfg, setCfg] = usePersistentState('metronome', { bpm: 90, volume: 0.5 });
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  useEffect(() => {
    if (!running || !audio.enabled) return undefined;
    const gain = new Tone.Gain(0).toDestination();
    const click = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.01 } }).connect(gain);
    const timers = new Set();
    const scheduler = createScheduler({
      now: () => Tone.now(),
      stepSeconds: () => 60 / cfgRef.current.bpm,
      onStep: (step, time) => {
        gain.gain.setValueAtTime(cfgRef.current.volume, time);
        click.triggerAttackRelease(step % 4 === 0 ? 1600 : 1000, 0.04, time);
        const id = setTimeout(() => { timers.delete(id); setBeat(step % 4); }, Math.max(0, (time - Tone.immediate()) * 1000));
        timers.add(id);
      },
    });
    scheduler.start();
    return () => {
      scheduler.stop();
      timers.forEach(clearTimeout);
      setBeat(-1);
      gain.gain.cancelScheduledValues(Tone.now());
      gain.gain.value = 0;
      setTimeout(() => { click.dispose(); gain.dispose(); }, 200);
    };
  }, [running, audio.enabled]);

  return (
    <section className="panel metronome" aria-label="Metronome">
      <h2>Metronome</h2>
      <div className="beats" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={beat === i ? 'on' : ''} />)}</div>
      <button className="btn" onClick={async () => { if (!running) await audio.enable(); setRunning(!running); }}>{running ? 'Stop' : 'Start'}</button>
      <Slider label="BPM" min={40} max={220} step={1} value={cfg.bpm} format={(v) => v} onChange={(bpm) => setCfg({ ...cfg, bpm })} />
      <Slider label="Volume klik" value={cfg.volume} onChange={(volume) => setCfg({ ...cfg, volume })} />
    </section>
  );
}
