import { motion } from 'framer-motion';
import { BLOOD_GROUPS, COMPATIBLE_DONORS } from '../lib/api.js';

/** Scrolling heartbeat monitor. Faster pulse when there are more critical emergencies. */
export function ECG({ bpm = 60, className = '', color = '#E11D48' }) {
  const beat = (i) => { const x = i * 100; return `L${x + 30} 40 L${x + 36} 34 L${x + 42} 40 L${x + 48} 40 L${x + 52} 10 L${x + 57} 62 L${x + 61} 40 L${x + 72} 40 L${x + 80} 30 L${x + 90} 40 L${x + 100} 40`; };
  const d = `M0 40 ${Array.from({ length: 6 }, (_, i) => beat(i)).join(' ')}`;
  const secs = (3 * 60) / bpm;
  return (
    <svg viewBox="0 0 300 70" className={className} preserveAspectRatio="none" aria-hidden>
      <defs><linearGradient id="ecg-fade" x1="0" x2="1"><stop offset="0" stopColor={color} stopOpacity="0" /><stop offset=".6" stopColor={color} stopOpacity=".9" /><stop offset="1" stopColor={color} /></linearGradient></defs>
      <motion.path key={bpm} d={d} stroke="url(#ecg-fade)" strokeWidth="1.6" fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
        animate={{ x: [0, -300] }} transition={{ duration: secs, repeat: Infinity, ease: 'linear' }} />
    </svg>
  );
}

/** Blood drop that fills with liquid to show availability ratio. */
export function BloodDrop({ group, available, total, max, delay = 0 }) {
  const pct = max ? available / max : 0;
  const id = `clip-${group.replace('+', 'p').replace('-', 'n')}`;
  const level = 100 - pct * 78;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 60 80" className="h-24 w-[72px]">
        <defs><clipPath id={id}><path d="M30 4 C30 4 6 34 6 52 a24 24 0 0 0 48 0 C54 34 30 4 30 4z" /></clipPath></defs>
        <path d="M30 4 C30 4 6 34 6 52 a24 24 0 0 0 48 0 C54 34 30 4 30 4z" fill="rgba(255,255,255,0.04)" stroke="rgba(225,29,72,.5)" strokeWidth="1.5" />
        <g clipPath={`url(#${id})`}>
          <motion.g initial={{ y: 80 }} animate={{ y: level - 20 }} transition={{ duration: 1.4, delay, ease: 'easeOut' }}>
            <motion.path d="M-60 20 Q-45 14 -30 20 T0 20 T30 20 T60 20 T90 20 T120 20 V120 H-60z" fill="url(#lg)"
              animate={{ x: [0, 60] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }} />
          </motion.g>
        </g>
        <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FB7185" /><stop offset="1" stopColor="#9F1239" /></linearGradient></defs>
        <text x="30" y="58" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">{group}</text>
      </svg>
      <div className="text-center text-xs leading-tight"><span className="font-bold text-ink">{available}</span><span className="text-mute"> / {total} ready</span></div>
    </div>
  );
}

/**
 * Compatibility web: recipient group in the middle, all 8 donor groups around it,
 * animated lines to the ones that can donate.
 */
export function CompatWeb({ recipient, onPick }) {
  const size = 300; const cx = size / 2; const cy = size / 2; const R = 115;
  const ok = recipient ? COMPATIBLE_DONORS[recipient] : [];
  const pos = BLOOD_GROUPS.map((g, i) => {
    const a = (i / BLOOD_GROUPS.length) * Math.PI * 2 - Math.PI / 2;
    return { g, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[340px]">
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--line)" strokeDasharray="3 6" />
      {pos.map((p, i) => ok.includes(p.g) && (
        <motion.line key={recipient + p.g} x1={p.x} y1={p.y} x2={cx} y2={cy} stroke="#E11D48" strokeWidth="2.5" strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.07, duration: 0.5 }}
          style={{ filter: 'drop-shadow(0 0 4px #E11D48)' }} />
      ))}
      {pos.map((p, i) => {
        const on = ok.includes(p.g);
        return (
          <motion.g key={p.g} onClick={() => onPick?.(p.g)} style={{ cursor: 'pointer' }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.04 }}>
            <motion.circle cx={p.x} cy={p.y} r="22" animate={{ fill: on ? '#E11D48' : 'rgba(127,127,127,0.15)', stroke: p.g === recipient ? '#fff' : 'rgba(255,255,255,.12)' }} strokeWidth="2" />
            <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill={on ? '#fff' : 'var(--mute)'} style={{ pointerEvents: 'none' }}>{p.g}</text>
          </motion.g>
        );
      })}
      <motion.circle key={recipient} cx={cx} cy={cy} r="34" fill="#0B0F1A" stroke="#E11D48" strokeWidth="3" initial={{ scale: 0.6 }} animate={{ scale: [0.6, 1.12, 1] }} transition={{ duration: 0.6 }} />
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">{recipient || '?'}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="8" fill="#8B93A7">PATIENT</text>
    </svg>
  );
}
