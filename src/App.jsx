import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Metronome from './components/Metronome.jsx';
import { useCamera } from './hooks/useCamera.js';
import { useAudioEngine } from './hooks/useAudioEngine.js';
import { usePersistentState } from './hooks/usePersistentState.js';
import { useHandTracking } from './hooks/useHandTracking.js';
import { audioEngine } from './services/audioEngine.js';
import { createRecorder } from './services/recordingEngine.js';
import { DEFAULT_SETTINGS } from './data/presets.js';
import { DEFAULT_PRESET, cleanPresets, resolvePreset } from './data/chordPresets.js';

const pages = {
  presets: lazy(() => import('./pages/Presets.jsx')),
  library: lazy(() => import('./pages/ChordLibrary.jsx')),
  progression: lazy(() => import('./pages/Progression.jsx')),
  recording: lazy(() => import('./pages/Recording.jsx')),
  settings: lazy(() => import('./pages/Settings.jsx')),
};
const route = () => window.location.hash.replace('#/', '') || 'studio';

export default function App() {
  const [page, setPage] = useState(route);
  const [settings, setSettings] = usePersistentState('settings', DEFAULT_SETTINGS);
  const [online, setOnline] = useState(navigator.onLine);
  const [activeChord, setActiveChord] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cursorRef = useRef(null);
  const [storedPresets, setPresets] = usePersistentState('chordPresets', []);
  const presets = cleanPresets(storedPresets);
  const preset = resolvePreset(presets, settings.presetId);
  const camera = useCamera(videoRef);
  const audio = useAudioEngine(settings);
  const recorder = useRef(createRecorder()).current;
  const [isRecording, setRecording] = useState(false);
  const [draft, setDraft] = useState(null);
  const soundRef = useRef(settings.sound);
  soundRef.current = settings.sound;

  useEffect(() => {
    const onHash = () => setPage(route());
    const onNet = () => setOnline(navigator.onLine);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
    };
  }, []);
  useEffect(() => {
    const close = () => audioEngine.dispose();
    window.addEventListener('pagehide', close);
    return () => window.removeEventListener('pagehide', close);
  }, []);
  useEffect(() => audioEngine.onChord((e) => recorder.handle(e, soundRef.current)), [recorder]);

  const update = useCallback((key, patch) => setSettings((s) => ({ ...s, [key]: typeof patch === 'object' ? { ...s[key], ...patch } : patch })), [setSettings]);
  const updateSound = useCallback((patch) => setSettings((s) => ({ ...s, sound: { ...s.sound, [s.instrument]: { ...s.sound[s.instrument], ...patch } } })), [setSettings]);

  const tracking = useHandTracking({
    active: camera.status === 'on',
    enabled: page === 'studio' || page === 'recording',
    videoRef,
    canvasRef,
    cursorRef,
    chords: preset.chords,
    settings: settings.tracking,
    onSector: (chordId) => { setActiveChord(chordId); audioEngine.play(chordId); },
    onStop: () => { setActiveChord(null); audioEngine.release(); },
    onRetrigger: (chordId) => audioEngine.play(chordId),
  });

  const recording = {
    active: isRecording,
    draft,
    setDraft,
    start: async () => { await audio.enable(); recorder.start(); setDraft(null); setRecording(true); },
    stop: () => {
      const data = recorder.stop();
      setRecording(false);
      setDraft(data?.events.length ? data : { empty: true });
    },
  };

  const shared = { settings, setSettings, update, updateSound, audio, camera, tracking, recording, activeChord, preset, presets: [DEFAULT_PRESET, ...presets], setPresets };
  const Page = pages[page];

  return (
    <>
      <Header page={Page ? page : 'studio'} camera={camera} audio={audio} recording={recording} />
      {!online && (
        <div className="notice warn" role="status">
          Anda sedang offline. Aset yang belum pernah dimuat (model tracking, sampel audio, halaman lain) tidak tersedia.
          Aplikasi membutuhkan internet saat pertama kali dibuka.
        </div>
      )}
      <main>
        {/* Studio selalu terpasang agar kamera tidak pernah restart saat pindah halaman. */}
        <Dashboard {...shared} videoRef={videoRef} canvasRef={canvasRef} cursorRef={cursorRef} hidden={Boolean(Page)} recordingPage={page === 'recording'} />
        {Page && (
          <Suspense fallback={<div className="page panel">Memuat…</div>}>
            <Page {...shared} />
          </Suspense>
        )}
        <Metronome audio={audio} />
      </main>
      <footer>Sampel instrumen: tonejs-instruments (CC BY 3.0). Video kamera diproses di perangkat Anda dan tidak diunggah. Pustaka MediaPipe dapat mengirim data penggunaan teknis ke Google.</footer>
    </>
  );
}
