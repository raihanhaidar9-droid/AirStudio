import ChordWheel from './ChordWheel.jsx';

export default function CameraView({ videoRef, canvasRef, camera, tracking, mirror, activeChord, calibrationText }) {
  const { model, hand } = tracking;
  let status = 'Kamera mati';
  if (camera.status === 'starting') status = 'Membuka kamera…';
  if (camera.status === 'on') {
    status = model.status === 'ready' ? (hand ? 'Tangan terdeteksi' : 'Tangan tidak terdeteksi') : model.status === 'error' ? 'Tracking gagal' : 'Memuat model…';
  }
  return (
    <div className="stage">
      <video ref={videoRef} playsInline muted className={mirror ? 'mirror' : ''} />
      <ChordWheel activeId={activeChord} />
      <canvas ref={canvasRef} />
      <div className={`badge ${hand ? 'ok' : camera.status === 'on' ? 'warn' : ''}`} role="status">{status}</div>
      {calibrationText && <div className="calibration" role="status">{calibrationText}</div>}
      {camera.status !== 'on' && (
        <button className="btn primary stage-start" onClick={camera.start} disabled={camera.status === 'starting'}>Start Camera</button>
      )}
    </div>
  );
}
