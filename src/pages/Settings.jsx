import GestureSettings from '../components/GestureSettings.jsx';
import { DEFAULT_TRACKING } from '../data/presets.js';

export default function Settings({ settings, update, camera }) {
  return (
    <div className="page">
      <h1>Settings</h1>
      <section className="panel">
        <h2>Gesture &amp; kamera</h2>
        <GestureSettings tracking={settings.tracking} update={update} />
      </section>
      <section className="panel">
        <h2>Hand Calibration</h2>
        <p className="hint">Tandai pojok kiri atas dan kanan bawah area gerak yang nyaman. Area itu dipetakan ke seluruh roda (menggantikan Detection Area).</p>
        <p>Status: {settings.tracking.calibration ? 'terkalibrasi' : 'default'}{camera.status !== 'on' && ' · aktifkan kamera di Studio terlebih dahulu'}</p>
        <div className="row">
          <button className="btn primary" disabled={camera.status !== 'on'} onClick={() => window.dispatchEvent(new Event('calibrate'))}>Mulai kalibrasi</button>
          <button className="btn" disabled={!settings.tracking.calibration} onClick={() => update('tracking', { calibration: null })}>Hapus kalibrasi</button>
          <button className="btn ghost" onClick={() => update('tracking', DEFAULT_TRACKING)}>Reset gesture</button>
        </div>
      </section>
      <p className="hint">Semua preferensi dan rekaman disimpan di localStorage browser ini.</p>
    </div>
  );
}
