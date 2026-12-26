import { useEffect, useRef, useState } from 'react';
import ChordWheel from './ChordWheel.jsx';
import { getChord } from '../data/chords.js';

export default function CameraView({ videoRef, canvasRef, cursorRef, camera, tracking, mirror, activeChord, calibrationText, chords, canExpand, recording, audio }) {
  const { model, hand, fist } = tracking;
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const split = expanded && canExpand;

  const close = () => {
    setExpanded(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  const open = () => {
    setExpanded(true);
    // iOS tidak mendukung fullscreen elemen: tampilan tetap menutupi halaman lewat CSS.
    ref.current.requestFullscreen?.().catch(() => {});
  };
  useEffect(() => {
    const onChange = () => { if (!document.fullscreenElement) setExpanded(false); };
    const onKey = (e) => { if (e.key === 'Escape') setExpanded(false); };
    document.addEventListener('fullscreenchange', onChange);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('fullscreenchange', onChange); window.removeEventListener('keydown', onKey); };
  }, []);
  useEffect(() => { if (!canExpand && expanded) close(); }, [canExpand]); // eslint-disable-line react-hooks/exhaustive-deps

  let status = 'Kamera mati';
  if (camera.status === 'starting') status = 'Membuka kamera…';
  if (camera.status === 'on') {
    status = model.status === 'ready' ? (hand ? (fist ? 'Kepalan: suara berhenti' : 'Tangan terdeteksi') : 'Tangan tidak terdeteksi') : model.status === 'error' ? 'Tracking gagal' : 'Memuat model…';
  }
  return (
    <div className={`stage ${split ? 'split' : ''}`} ref={ref}>
      <div className="wheel-pane">
        <ChordWheel chords={chords} activeId={activeChord} fist={fist} split={split} cursorRef={cursorRef} />
      </div>
      <div className="cam-pane">
        <video ref={videoRef} playsInline muted className={mirror ? 'mirror' : ''} />
        <canvas ref={canvasRef} />
      </div>
      <div className={`badge ${hand ? 'ok' : camera.status === 'on' ? 'warn' : ''}`} role="status">{status}</div>
      {calibrationText && <div className="calibration" role="status">{calibrationText}</div>}
      {camera.status !== 'on' && !split && (
        <button className="btn primary stage-start" onClick={camera.start} disabled={camera.status === 'starting'}>Start Camera</button>
      )}
      {canExpand && !split && <button className="btn accent expand" onClick={open}>⛶ Perbesar layar</button>}
      {split && (
        <div className="stage-toolbar">
          <span>{activeChord ? getChord(activeChord).name : '—'}</span>
          {camera.status !== 'on' && <button className="btn primary" onClick={camera.start} disabled={camera.status === 'starting'}>Start Camera</button>}
          {!audio.enabled && <button className="btn accent" onClick={audio.enable}>Enable Audio</button>}
          {recording.active
            ? <button className="btn danger" onClick={recording.stop}>■ Stop Recording</button>
            : <button className="btn primary" onClick={recording.start}>● Start Recording</button>}
          <button className="btn" onClick={close}>✕ Keluar</button>
        </div>
      )}
    </div>
  );
}
