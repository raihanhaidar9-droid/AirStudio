import Slider from './Slider.jsx';

export default function ControlPanel({ camera, audio, settings, update, onReset }) {
  return (
    <section className="panel controls" aria-label="Kontrol">
      <div className="row">
        <button className="btn primary" onClick={camera.start} disabled={camera.status === 'on' || camera.status === 'starting'}>Start Camera</button>
        <button className="btn" onClick={camera.stop} disabled={camera.status === 'off'}>Stop Camera</button>
        <button className="btn accent" onClick={audio.enable} disabled={audio.enabled}>{audio.enabled ? 'Audio aktif' : 'Enable Audio'}</button>
        <button className="btn ghost" onClick={onReset}>Reset</button>
      </div>
      <div className="row sliders">
        <Slider label="Tracking Sensitivity" value={settings.tracking.sensitivity} onChange={(v) => update('tracking', { sensitivity: v })} />
        <Slider label="Master Volume" value={settings.volume} onChange={(v) => update('volume', v)} />
      </div>
    </section>
  );
}
