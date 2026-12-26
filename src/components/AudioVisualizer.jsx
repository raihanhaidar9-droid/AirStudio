import { useEffect, useRef } from 'react';
import { audioEngine } from '../services/audioEngine.js';

export default function AudioVisualizer({ enabled }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const analyser = audioEngine.getAnalyser();
      if (!analyser || !canvas.clientWidth) return;
      if (canvas.width !== canvas.clientWidth) { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }
      const data = analyser.getValue();
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      const bars = 40;
      let peak = 0;
      for (let i = 0; i < bars; i += 1) {
        const level = Math.max(0, Math.min(1, (data[i] + 100) / 80));
        peak = Math.max(peak, level);
        ctx.fillStyle = `hsl(${188 + i * 2.5} 90% 62%)`;
        ctx.fillRect((i * w) / bars, h - Math.max(2, level * h), w / bars - 2, Math.max(2, level * h));
      }
      canvas.dataset.peak = peak.toFixed(2);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
  return <canvas ref={ref} className="visualizer" aria-label="Visualisasi audio" />;
}
