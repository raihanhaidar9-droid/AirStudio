import { useCallback, useEffect, useState } from 'react';
import { audioEngine } from '../services/audioEngine.js';

export function useAudioEngine(settings) {
  const [state, setState] = useState(audioEngine.getState());
  const [error, setError] = useState(null);
  const { instrument, volume, sound } = settings;

  useEffect(() => audioEngine.subscribe(setState), []);
  useEffect(() => audioEngine.setVolume(volume), [volume]);
  // Ganti instrumen hanya saat pilihan berubah; parameter diterapkan tanpa membuat ulang.
  useEffect(() => {
    if (state.enabled) audioEngine.setInstrument(instrument, sound[instrument]).catch((e) => setError(e.message));
  }, [instrument, state.enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { audioEngine.setParams(instrument, sound[instrument]); }, [instrument, sound, state.instrument, state.sampled]);

  const enable = useCallback(async () => {
    if (!window.AudioContext && !window.webkitAudioContext) return setError('Browser ini tidak mendukung Web Audio.');
    try { await audioEngine.enable(); setError(null); } catch (e) { setError(`Audio gagal diaktifkan: ${e.message}`); }
    return undefined;
  }, []);

  return { ...state, error: error || state.error, enable };
}
