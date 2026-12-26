import { useEffect, useRef, useState } from 'react';
import { createSmoother } from '../utils/smoothing.js';
import { createPinch, createSelector } from '../utils/chordDetection.js';
import { toWheel, videoToStage, wheelGeometry } from '../utils/coordinateUtils.js';
import { CHORDS } from '../data/chords.js';

const LOST_AFTER = 300; // ms toleransi sebelum tangan dianggap hilang

// Alur: video -> MediaPipe -> fingertip -> smoothing -> sektor -> callback. Canvas digambar langsung,
// React hanya di-update saat status berubah.
export function useHandTracking({ active, enabled, videoRef, canvasRef, settings, onSector, onRetrigger }) {
  const [model, setModel] = useState({ status: 'idle', error: null });
  const [hand, setHand] = useState(false);
  const [sector, setSector] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const landmarker = useRef(null);
  const api = useRef(null);
  const live = useRef({});
  const pointerRef = useRef(null); // posisi ternormalisasi panggung, untuk kalibrasi
  live.current = { settings, onSector, onRetrigger, enabled };

  useEffect(() => () => { landmarker.current?.close(); landmarker.current = null; }, []);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    (async () => {
      try {
        api.current = await import('../services/handTracking.js'); // lazy load
        if (!landmarker.current) {
          setModel({ status: 'loading', error: null });
          const lm = await api.current.createLandmarker(live.current.settings);
          if (landmarker.current) lm.close(); else landmarker.current = lm;
        }
        if (!cancelled) setModel({ status: 'ready', error: null });
      } catch (err) {
        if (!cancelled) setModel({ status: 'error', error: err.message });
      }
    })();
    return () => { cancelled = true; };
  }, [active, attempt]);

  const { sensitivity, hands } = settings;
  useEffect(() => {
    if (landmarker.current) api.current.updateLandmarker(landmarker.current, { sensitivity, hands });
  }, [sensitivity, hands, model.status]);

  useEffect(() => {
    if (!active || model.status !== 'ready') return undefined;
    let raf;
    let lastVideoTime = -1;
    let lastSeen = 0;
    let present = false;
    let tip = null;
    const smoother = createSmoother(() => live.current.settings.smoothing);
    const selector = createSelector(() => live.current.settings.debounce);
    const pinch = createPinch();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const emit = (value) => {
      setSector(value);
      live.current.onSector(typeof value === 'number' ? CHORDS[value].id : null, value);
    };
    const setPresent = (v) => { if (v !== present) { present = v; setHand(v); } };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.currentTime === lastVideoTime) return;
      lastVideoTime = video.currentTime;
      const now = performance.now();
      let result;
      try {
        result = landmarker.current.detectForVideo(video, now);
      } catch (err) {
        cancelAnimationFrame(raf);
        setModel({ status: 'error', error: `Tracking berhenti: ${err.message}` });
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const stage = { w: canvas.clientWidth, h: canvas.clientHeight };
      if (!stage.w) return;
      if (canvas.width !== Math.round(stage.w * dpr)) canvas.width = Math.round(stage.w * dpr);
      if (canvas.height !== Math.round(stage.h * dpr)) canvas.height = Math.round(stage.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, stage.w, stage.h);

      const s = live.current.settings;
      const size = { w: video.videoWidth, h: video.videoHeight };
      const all = result.landmarks.map((lm) => lm.map((p) => videoToStage(p, size, stage, s.mirror)));
      all.forEach((pts) => drawHand(ctx, pts, api.current.CONNECTIONS));

      if (all.length) {
        // Dengan dua tangan, ikuti tangan yang paling dekat dengan posisi sebelumnya.
        let i = 0;
        if (tip && all.length > 1) {
          const dist = (p) => Math.hypot(p[8].x - tip.x, p[8].y - tip.y);
          i = dist(all[1]) < dist(all[0]) ? 1 : 0;
        }
        lastSeen = now;
        setPresent(true);
        tip = smoother.next(all[i][8], now);
        pointerRef.current = { x: tip.x / stage.w, y: tip.y / stage.h };
        const wheel = toWheel(tip, stage, s);
        const { cx, cy, R } = wheelGeometry(stage);
        drawPointer(ctx, { x: cx + wheel.x * R, y: cy + wheel.y * R });
        if (!live.current.enabled) { selector.reset(); return; }
        const change = selector.update(wheel, now);
        if (change.changed) emit(change.current);
        if (pinch(result.landmarks[i]) && s.pinchRetrigger && typeof selector.current === 'number') {
          live.current.onRetrigger(CHORDS[selector.current].id);
        }
      } else if (present && now - lastSeen > LOST_AFTER) {
        setPresent(false);
        tip = null;
        pointerRef.current = null;
        smoother.reset();
        const sounding = selector.current !== null;
        selector.reset();
        if (sounding) emit(null); // jangan mematikan progression yang sedang berjalan
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pointerRef.current = null;
      setHand(false);
      emit(null);
    };
  }, [active, model.status, videoRef, canvasRef]);

  // Saat halaman lain dibuka, lepaskan chord.
  useEffect(() => {
    if (!enabled) { setSector(null); live.current.onSector(null, null); }
  }, [enabled]);

  return { model, hand, sector, pointerRef, retry: () => setAttempt((n) => n + 1) };
}

function drawHand(ctx, pts, connections) {
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(34,211,238,.85)';
  ctx.beginPath();
  for (const { start, end } of connections) {
    ctx.moveTo(pts[start].x, pts[start].y);
    ctx.lineTo(pts[end].x, pts[end].y);
  }
  ctx.stroke();
  pts.forEach((p, i) => {
    ctx.fillStyle = i === 8 ? '#fff' : '#8b5cf6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, i === 8 ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPointer(ctx, p) {
  ctx.save();
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
