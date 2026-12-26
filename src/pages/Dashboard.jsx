import { useEffect, useState } from 'react';
import CameraView from '../components/CameraView.jsx';
import ChordInfo from '../components/ChordInfo.jsx';
import AudioVisualizer from '../components/AudioVisualizer.jsx';
import InstrumentSelector from '../components/InstrumentSelector.jsx';
import AudioControlPanel from '../components/AudioControlPanel.jsx';
import ControlPanel from '../components/ControlPanel.jsx';
import { DEFAULT_SETTINGS } from '../data/presets.js';

export default function Dashboard({ hidden, recordingPage, videoRef, canvasRef, cursorRef, ...p }) {
  const { settings, setSettings, update, audio, camera, tracking, activeChord, preset, presets, recording } = p;
  const [calibration, setCalibration] = useState(null); // { step, count, first }

  // Kalibrasi bebas sentuh: hitung mundur untuk dua pojok area gerak yang nyaman.
  useEffect(() => {
    const start = () => { window.location.hash = '#/studio'; setCalibration({ step: 0, count: 4 }); };
    window.addEventListener('calibrate', start);
    return () => window.removeEventListener('calibrate', start);
  }, []);
  useEffect(() => {
    if (!calibration) return undefined;
    const id = setTimeout(() => {
      if (calibration.message) return setCalibration(null);
      if (calibration.count > 1) return setCalibration({ ...calibration, count: calibration.count - 1 });
      const point = tracking.pointerRef.current;
      if (!point) return setCalibration({ message: 'Kalibrasi dibatalkan: tangan tidak terdeteksi.' });
      if (calibration.step === 0) return setCalibration({ step: 1, count: 4, first: point });
      const { first } = calibration;
      if (point.x - first.x < 0.2 || point.y - first.y < 0.2) return setCalibration({ message: 'Area terlalu kecil. Ulangi dengan jarak lebih lebar.' });
      update('tracking', { calibration: { x0: first.x, y0: first.y, x1: point.x, y1: point.y } });
      return setCalibration({ message: 'Kalibrasi tersimpan.' });
    }, calibration.message ? 2500 : 1000);
    return () => clearTimeout(id);
  }, [calibration]); // eslint-disable-line react-hooks/exhaustive-deps

  const calibrationText = calibration && (calibration.message
    || `Arahkan telunjuk ke pojok ${calibration.step === 0 ? 'KIRI ATAS' : 'KANAN BAWAH'} area gerak Anda… ${calibration.count}`);

  const errors = [camera.error, tracking.model.error, audio.error].filter(Boolean);
  return (
    <div hidden={hidden && !recordingPage}>
      {!hidden && errors.map((e) => (
        <div className="notice bad" role="alert" key={e}>
          {e}{e === tracking.model.error && <button className="btn" onClick={tracking.retry}>Coba lagi</button>}
        </div>
      ))}
      {!hidden && camera.status === 'on' && !audio.enabled && (
        <div className="notice warn">Audio belum diaktifkan. <button className="btn accent" onClick={audio.enable}>Enable Audio</button></div>
      )}
      <div className={`dashboard ${recordingPage ? 'compact' : ''}`}>
        <div className="workspace">
          <div className="preset-bar">
            <label className="field">Preset chord
              <select value={preset.id} onChange={(e) => update('presetId', e.target.value)}>
                {presets.filter((x) => x.chords.length).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.chords.length})</option>)}
              </select>
            </label>
            <a className="btn" href="#/presets">+ Atur preset</a>
          </div>
          <CameraView
            videoRef={videoRef} canvasRef={canvasRef} cursorRef={cursorRef} camera={camera} tracking={tracking}
            mirror={settings.tracking.mirror} activeChord={activeChord} calibrationText={calibrationText}
            chords={preset.chords} canExpand={recordingPage} recording={recording} audio={audio}
          />
          <ChordInfo chordId={activeChord} />
          <AudioVisualizer enabled={audio.enabled} />
          <ControlPanel camera={camera} audio={audio} settings={settings} update={update} onReset={() => { camera.stop(); setSettings(DEFAULT_SETTINGS); }} />
        </div>
        <aside>
          <InstrumentSelector active={settings.instrument} onSelect={async (id) => { update('instrument', id); await audio.enable(); }} />
          <AudioControlPanel {...p} />
        </aside>
      </div>
    </div>
  );
}
