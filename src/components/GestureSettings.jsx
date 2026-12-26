import Slider from './Slider.jsx';

export default function GestureSettings({ tracking, update }) {
  const set = (patch) => update('tracking', patch);
  return (
    <>
      <Slider label="Tracking Sensitivity" value={tracking.sensitivity} onChange={(sensitivity) => set({ sensitivity })} />
      <Slider label="Smoothing" value={tracking.smoothing} onChange={(smoothing) => set({ smoothing })} />
      <Slider label="Debounce" min={0} max={250} step={10} value={tracking.debounce} format={(v) => `${v} ms`} onChange={(debounce) => set({ debounce })} />
      <Slider label="Detection Area (kecil = gerakan lebih pendek)" min={0.5} max={1.1} step={0.05} value={tracking.area} format={(v) => `${Math.round(v * 100)}%`} onChange={(area) => set({ area })} />
      <label className="check"><input type="checkbox" checked={tracking.mirror} onChange={(e) => set({ mirror: e.target.checked, calibration: null })} />Mirror Webcam</label>
      <label className="check"><input type="checkbox" checked={tracking.pinchRetrigger} onChange={(e) => set({ pinchRetrigger: e.target.checked })} />Cubit (ibu jari + telunjuk) untuk membunyikan ulang</label>
      <label className="check"><input type="checkbox" checked={tracking.hands === 2} onChange={(e) => set({ hands: e.target.checked ? 2 : 1 })} />Deteksi dua tangan</label>
    </>
  );
}
