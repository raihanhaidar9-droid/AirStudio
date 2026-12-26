import { useEffect, useRef, useState } from 'react';
import { createSmoother } from '../utils/smoothing.js';
import { createFistGate, createPinch, createSelector, isFist, isPointing } from '../utils/chordDetection.js';
import { toWheel, videoToStage, wheelGeometry } from '../utils/coordinateUtils.js';

const LOST_AFTER = 300; // ms toleransi sebelum tangan dianggap hilang
const LOST_STOP = 5000; // chord berhenti bila tangan pergi selama ini (agar synth tidak berbunyi terus)
const OPEN_SETTLE = 150; // ms setelah kepalan dibuka sebelum chord boleh dipilih

// Alur: video -> MediaPipe -> fingertip -> smoothing -> sektor -> callback. Canvas digambar langsung,
// React hanya di-update saat status berubah.
export function useHandTracking({ active, enabled, videoRef, canvasRef, cursorRef, chords, settings, onSector, onStop, onRetrigger }) {
  const [model, setModel] = useState({ status: 'idle', error: null });
  const [hand, setHand] = useState(false);
  const [fist, setFist] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const landmarker = useRef(null);
  const api = useRef(null);
  const live = useRef({});
  const pointerRef = useRef(null); // posisi ternormalisasi panggung, untuk kalibrasi
  live.current = { settings, chords, onSector, onStop, onRetrigger, enabled };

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
    const selector = createSelector(() => live.current.settings.debounce, () => live.current.chords.length);
    const fistGate = createFistGate();
    let closed = false;
    let openedAt = 0;
    let stopTimer = null;
    let presetKey = live.current.chords.join();
    const pinch = createPinch();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Hanya sektor chord yang membunyikan suara. REST dan luar roda membiarkan suara berlanjut.
    const emit = (value) => {
      if (typeof value === 'number') live.current.onSector(live.current.chords[value]);
    };
    const moveCursor = (wheel) => {
      const dot = cursorRef.current;
      if (!dot) return;
      dot.style.display = wheel ? '' : 'none';
      if (wheel) { dot.setAttribute('cx', wheel.x * 100); dot.setAttribute('cy', wheel.y * 100); }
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

      if (presetKey !== live.current.chords.join()) { presetKey = live.current.chords.join(); selector.reset(); }

      if (all.length) {
        // Dengan dua tangan, ikuti tangan yang paling dekat dengan posisi sebelumnya.
        let i = 0;
        if (tip && all.length > 1) {
          const dist = (p) => Math.hypot(p[8].x - tip.x, p[8].y - tip.y);
          i = dist(all[1]) < dist(all[0]) ? 1 : 0;
        }
        lastSeen = now;
        clearTimeout(stopTimer);
        stopTimer = null;
        setPresent(true);
        tip = smoother.next(all[i][8], now);
        pointerRef.current = { x: tip.x / stage.w, y: tip.y / stage.h };
        const wheel = toWheel(tip, stage, s);
        const { cx, cy, R } = wheelGeometry(stage);

        // Landmark mentah dalam piksel video agar rasio aspek tidak mendistorsi bentuk tangan.
        const hand = result.landmarks[i].map((p) => ({ x: p.x * size.w, y: p.y * size.h, z: p.z * size.w }));
        const fistNow = fistGate(isFist(hand), now);
        if (fistNow !== closed) {
          closed = fistNow;
          setFist(closed);
          if (closed) { if (live.current.enabled) live.current.onStop(); }
          else openedAt = now;
          selector.reset();
        }
        // Saat mengepal (atau jari mulai menutup) tidak ada chord yang dipilih.
        if (closed || isFist(hand)) { moveCursor(null); return; }
        drawPointer(ctx, { x: cx + wheel.x * R, y: cy + wheel.y * R });
        moveCursor(wheel);
        if (!live.current.enabled) { selector.reset(); return; }
        if (now - openedAt < OPEN_SETTLE || !isPointing(hand)) return;
        const change = selector.update(wheel, now);
        if (change.changed) emit(change.current);
        if (pinch(hand) && s.pinchRetrigger && typeof selector.current === 'number') {
          live.current.onRetrigger(live.current.chords[selector.current]);
        }
      } else if (present && now - lastSeen > LOST_AFTER) {
        setPresent(false);
        tip = null;
        pointerRef.current = null;
        smoother.reset();
        selector.reset();
        moveCursor(null);
        stopTimer = setTimeout(() => { if (live.current.enabled) live.current.onStop(); }, LOST_STOP);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(stopTimer);
      moveCursor(null);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pointerRef.current = null;
      setHand(false);
      setFist(false);
      live.current.onStop();
    };
  }, [active, model.status, videoRef, canvasRef, cursorRef]);

  // Saat halaman lain dibuka, hentikan chord.
  useEffect(() => {
    if (!enabled) live.current.onStop();
  }, [enabled]);

  return { model, hand, fist, pointerRef, retry: () => setAttempt((n) => n + 1) };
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
