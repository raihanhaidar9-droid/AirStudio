export default function Slider({ label, value, onChange, min = 0, max = 1, step = 0.01, format }) {
  return (
    <label className="slider">
      <span>{label}<output>{format ? format(value) : `${Math.round(((value - min) / (max - min)) * 100)}%`}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
