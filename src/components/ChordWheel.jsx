import { getChord } from '../data/chords.js';
import { INNER } from '../utils/chordDetection.js';
import { WHEEL_SCALE } from '../utils/coordinateUtils.js';

const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
};
const at = (r, deg) => ({ x: Math.sin((deg * Math.PI) / 180) * r, y: -Math.cos((deg * Math.PI) / 180) * r });
// Radius 100 = radius roda pada wheelGeometry(). Di panel terpisah roda mengisi panelnya.
const OVERLAY = 50 / WHEEL_SCALE;

function ringPath(inner, a0, a1) {
  // Satu sektor penuh harus digambar sebagai dua lingkaran.
  if (a1 - a0 >= 360) {
    const ring = (r, sweep) => `M 0 ${-r} A ${r} ${r} 0 1 ${sweep} 0 ${r} A ${r} ${r} 0 1 ${sweep} 0 ${-r} Z`;
    return `${ring(100, 1)} ${ring(inner, 0)}`;
  }
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${pt(inner, a0)} L ${pt(100, a0)} A 100 100 0 ${large} 1 ${pt(100, a1)} L ${pt(inner, a1)} A ${inner} ${inner} 0 ${large} 0 ${pt(inner, a0)} Z`;
}

export default function ChordWheel({ chords, activeId, fist, split, cursorRef }) {
  const inner = INNER * 100;
  const step = 360 / chords.length;
  const half = split ? 108 : OVERLAY;
  return (
    <svg className="wheel" viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pemilih chord radial">
      {chords.map((id, i) => {
        const c = getChord(id);
        const label = at(68, i * step);
        const size = Math.min(14, 46 / Math.max(3, id.length), chords.length > 12 ? 10 : 14);
        const notes = c.notes.join(' ');
        return (
          <g key={id} className={`sector ${id === activeId ? 'active' : ''}`} style={{ '--hue': (188 + i * step) % 360 }} data-chord={id}>
            <path d={ringPath(inner, i * step - step / 2, i * step + step / 2)}>
              <title>{`${c.name}: ${c.notes.join(' – ')}`}</title>
            </path>
            <text x={label.x} y={label.y - 3} className="sector-label" style={{ fontSize: size }}>{id}</text>
            {chords.length <= 12 && notes.length <= 11 && <text x={label.x} y={label.y + 8} className="sector-notes">{notes}</text>}
          </g>
        );
      })}
      <circle r={inner - 2} className="hub" />
      <text y={fist ? -4 : 2} className="hub-label">{fist ? '✊' : activeId || 'REST'}</text>
      {fist && <text y="11" className="stop-label">STOP</text>}
      {split && <circle ref={cursorRef} r="6" className="cursor" style={{ display: 'none' }} />}
    </svg>
  );
}
