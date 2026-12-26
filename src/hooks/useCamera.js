import { useCallback, useEffect, useRef, useState } from 'react';

const MESSAGES = {
  NotAllowedError: 'Izin kamera ditolak. Izinkan kamera lewat ikon di address bar, lalu tekan Start Camera lagi.',
  NotFoundError: 'Kamera tidak ditemukan. Sambungkan webcam lalu coba lagi.',
  NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.',
  OverconstrainedError: 'Kamera tidak mendukung konfigurasi yang diminta.',
};

export function useCamera(videoRef) {
  const [status, setStatus] = useState('off'); // off | starting | on | error
  const [error, setError] = useState(null);
  const streamRef = useRef(null);
  const request = useRef(0);

  const release = useCallback(() => {
    request.current += 1;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [videoRef]);

  const stop = useCallback(() => { release(); setStatus('off'); setError(null); }, [release]);

  const start = useCallback(async () => {
    release();
    const id = request.current;
    setError(null);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setError('Browser ini tidak mendukung akses kamera, atau halaman tidak dibuka lewat HTTPS.');
      return;
    }
    setStatus('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } }, audio: false,
      });
      if (id !== request.current) return stream.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        release(); setStatus('error'); setError('Sambungan kamera terputus.');
      });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setStatus('on');
    } catch (err) {
      if (id !== request.current) return;
      release();
      setStatus('error');
      setError(MESSAGES[err.name] || `Kamera gagal dibuka: ${err.message}`);
    }
  }, [release, videoRef]);

  useEffect(() => release, [release]);
  return { status, error, start, stop };
}
