import Slider from './Slider.jsx';
import { SYNTH_PRESETS, DEFAULT_SOUND } from '../data/presets.js';
import { INSTRUMENTS } from '../data/instruments.js';

const sec = (v) => `${v.toFixed(2)} s`;

export default function AudioControlPanel({ settings, update, updateSound, audio }) {
  const id = settings.instrument;
  const p = settings.sound[id];
  const slider = (label, key, extra) => <Slider key={key} label={label} value={p[key]} onChange={(v) => updateSound({ [key]: v })} {...extra} />;
  return (
    <section className="panel audio-panel" aria-label="Pengaturan audio">
      <h2>{INSTRUMENTS.find((i) => i.id === id).name}</h2>
      {audio.enabled && id !== 'synth' && (
        <p className="hint">{audio.loading ? 'Memuat sampel…' : audio.sampled ? 'Sumber suara: sampel rekaman' : 'Sumber suara: sintesis cadangan'}</p>
      )}
      <Slider label="Master Volume" value={settings.volume} onChange={(v) => update('volume', v)} />
      {slider('Reverb', 'reverb')}
      {slider('Delay', 'delay')}
      {slider('Attack', 'attack', { max: 1.5, format: sec })}
      {slider('Release', 'release', { min: 0.05, max: 3, format: sec })}
      {slider(id === 'synth' ? 'Sustain (level)' : 'Sustain (lama tahan)', 'sustain')}
      {id === 'acoustic' && slider('String Character (hangat → terang)', 'character')}
      {id === 'piano' && slider('Brightness', 'brightness')}
      {id === 'electric' && (
        <>
          <div className="segmented" role="group" aria-label="Mode gitar">
            {['clean', 'overdrive'].map((m) => (
              <button key={m} aria-pressed={p.mode === m} onClick={() => updateSound({ mode: m })}>{m === 'clean' ? 'Clean' : 'Overdrive'}</button>
            ))}
          </div>
          {slider('Gain', 'gain')}
          {p.mode === 'overdrive' && slider('Distortion', 'distortion')}
        </>
      )}
      {id === 'synth' && (
        <>
          <label className="field">Preset
            <select value={p.preset} onChange={(e) => { const { label, ...values } = SYNTH_PRESETS[e.target.value]; updateSound({ preset: e.target.value, ...values }); }}>
              {Object.entries(SYNTH_PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="field">Waveform
            <select value={p.waveform} onChange={(e) => updateSound({ waveform: e.target.value })}>
              {['sine', 'triangle', 'sawtooth', 'square'].map((w) => <option key={w}>{w}</option>)}
            </select>
          </label>
          {slider('Filter cutoff', 'filter', { min: 200, max: 8000, step: 50, format: (v) => `${v} Hz` })}
        </>
      )}
      <button className="btn ghost" onClick={() => updateSound(DEFAULT_SOUND[id])}>Kembalikan suara default</button>
    </section>
  );
}
