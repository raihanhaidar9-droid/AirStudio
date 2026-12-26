const LINKS = [['studio', 'Studio'], ['presets', 'Preset Chord'], ['library', 'Chord Library'], ['progression', 'Progression'], ['recording', 'Recording'], ['settings', 'Settings']];

export default function Header({ page, camera, audio, recording }) {
  return (
    <header className="header">
      <a className="logo" href="#/studio"><span className="logo-mark" />AIR CHORD <b>STUDIO</b></a>
      <nav aria-label="Navigasi utama">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#/${id}`} aria-current={page === id ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <div className="statuses">
        {recording.active && <button className="pill rec" onClick={recording.stop}>● REC · Stop</button>}
        <span className={`pill ${camera.status === 'on' ? 'ok' : camera.status === 'error' ? 'bad' : ''}`}>
          Kamera: {{ on: 'aktif', off: 'mati', starting: 'membuka…', error: 'error' }[camera.status]}
        </span>
        <span className={`pill ${audio.enabled ? 'ok' : ''}`}>Audio: {audio.enabled ? (audio.loading ? 'memuat…' : 'aktif') : 'belum aktif'}</span>
      </div>
    </header>
  );
}
