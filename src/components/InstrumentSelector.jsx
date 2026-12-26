import { INSTRUMENTS } from '../data/instruments.js';

const ART = {
  acoustic: <><path d="M20 40c-9 3-12 14-5 20s18 3 20-5c1-4 3-5 6-7s3-9-2-12-7 0-10 2-5 0-9 2z" /><circle cx="27" cy="48" r="5" /><path d="M31 45 66 12m-5-3 9 9" /></>,
  electric: <><path d="M12 45c-4 8 2 20 12 19 7-1 6-8 11-9s12 2 12-5-8-3-10-7 3-9-2-10-7 8-12 9-8-1-11 3z" /><path d="M29 47 62 14l8-6 2 4-7 8M20 50l8 8M25 46l8 8" /></>,
  piano: <><rect x="8" y="20" width="64" height="40" rx="3" /><path d="M21 20v40M34 20v40M47 20v40M60 20v40" /><path className="fill" d="M17 20h8v24h-8zM30 20h8v24h-8zM56 20h8v24h-8z" /></>,
  synth: <><rect x="6" y="16" width="68" height="48" rx="6" /><path d="M13 30q6-14 12 0t12 0" /><circle cx="50" cy="28" r="5" /><circle cx="65" cy="28" r="5" /><path d="M13 44h54M13 44v14M22 44v14M31 44v14M40 44v14M49 44v14M58 44v14M67 44v14M13 58h54" /></>,
};

export default function InstrumentSelector({ active, onSelect }) {
  return (
    <section className="instruments" aria-label="Pilih instrumen">
      {INSTRUMENTS.map((inst) => (
        <article key={inst.id} className={`panel card ${active === inst.id ? 'selected' : ''}`} data-instrument={inst.id}>
          <svg viewBox="0 0 80 72" aria-hidden="true">{ART[inst.id]}</svg>
          <h3>{inst.name}</h3>
          <p>{inst.description}</p>
          <button className="btn" onClick={() => onSelect(inst.id)} aria-pressed={active === inst.id}>
            {active === inst.id ? '● Aktif' : 'Select'}
          </button>
        </article>
      ))}
    </section>
  );
}
