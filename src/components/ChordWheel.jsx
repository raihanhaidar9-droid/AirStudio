import { CHORDS } from '../data/chords.js';
import { INNER } from '../utils/chordDetection.js';

export const hueOf = (i) => (188 + i * 30) % 360;
const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
};
const at = (r, deg) => ({ x: Math.sin((deg * Math.PI) / 180) * r, y: -Math.cos((deg * Math.PI) / 180) * r });

// viewBox dibuat agar radius 100 = 45% sisi terpendek panggung, sama dengan wheelGeometry().
export default function ChordWheel({ activeId }) {
  const inner = INNER * 100;
  return (
    <svg className="wheel" viewBox="-111.11 -111.11 222.22 222.22" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pemilih chord radial">
      {CHORDS.map((c, i) => {
        const a0 = i * 30 - 15;
        const a1 = a0 + 30;
        const label = at(68, i * 30);
        const active = c.id === activeId;
        return (
          <g key={c.id} className={`sector ${active ? 'active' : ''}`} style={{ '--hue': hueOf(i) }} data-chord={c.id}>
            <path d={`M ${pt(inner, a0)} L ${pt(100, a0)} A 100 100 0 0 1 ${pt(100, a1)} L ${pt(inner, a1)} A ${inner} ${inner} 0 0 0 ${pt(inner, a0)} Z`}>
              <title>{`${c.name}: ${c.notes.join(' – ')}`}</title>
            </path>
            <text x={label.x} y={label.y - 6} className="sector-label">{c.id}</text>
            <text x={label.x} y={label.y + 3} className="sector-name">{c.quality}</text>
            <text x={label.x} y={label.y + 10} className="sector-notes">{c.notes.join(' ')}</text>
          </g>
        );
      })}
      <circle r={inner - 2} className="hub" />
      <text y="2" className="hub-label">{activeId || 'REST'}</text>
    </svg>
  );
}
