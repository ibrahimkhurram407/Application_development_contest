import { motion, useMotionValue, useSpring, useTransform, animate } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

export const URGENCY = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/40',
  High: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
  Normal: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
};
export const STATUS = {
  Open: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  'Donor Found': 'bg-violet-500/15 text-violet-300 border-violet-500/40',
  Fulfilled: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Cancelled: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/40',
};

export function Pill({ className = '', children }) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}
export const UrgencyBadge = ({ urgency }) => (
  <Pill className={URGENCY[urgency]}>{urgency === 'Critical' && <span className="h-1.5 w-1.5 animate-ping rounded-full bg-red-400" />}{urgency}</Pill>
);
export const StatusPill = ({ status }) => <Pill className={STATUS[status]}>{status}</Pill>;

export function GroupChip({ group, size = 'md', active, dim, onClick, layoutId }) {
  const sz = size === 'lg' ? 'h-16 w-16 text-xl' : size === 'sm' ? 'h-8 w-8 text-xs' : 'h-11 w-11 text-sm';
  return (
    <motion.button
      type="button" layoutId={layoutId} onClick={onClick} whileHover={onClick ? { scale: 1.08 } : undefined} whileTap={onClick ? { scale: 0.94 } : undefined}
      className={`${sz} grid shrink-0 place-items-center rounded-2xl border num font-bold transition-colors
        ${active ? 'border-blood bg-blood text-white' : 'border-line bg-panel text-ink'}
        ${dim ? 'opacity-30' : ''} ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >{group}</motion.button>
  );
}

export function Card({ className = '', children, ...rest }) {
  return <motion.div className={`glass rounded-2xl p-5 ${className}`} {...rest}>{children}</motion.div>;
}

export function Button({ variant = 'primary', className = '', children, ...rest }) {
  const v = {
    primary: 'bg-blood text-white hover:bg-rose-600',
    ghost: 'glass text-ink hover:border-blood/50',
    danger: 'bg-zinc-700/60 text-zinc-200 hover:bg-zinc-600',
    success: 'bg-emerald-600 text-white hover:bg-emerald-500',
  }[variant];
  return (
    <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}
      {...rest}>{children}</motion.button>
  );
}

export function CountUp({ value, duration = 1.2, className }) {
  const ref = useRef(null);
  const prev = useRef(0);
  useEffect(() => {
    const ctrl = animate(prev.current, value, { duration, ease: 'easeOut', onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString(); } });
    prev.current = value;
    return () => ctrl.stop();
  }, [value, duration]);
  return <span ref={ref} className={className}>0</span>;
}

/** Card that tilts toward the cursor. */
export function TiltCard({ children, className = '' }) {
  const x = useMotionValue(0); const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-6, 6]), { stiffness: 200, damping: 20 });
  return (
    <motion.div style={{ rotateX: rx, rotateY: ry, transformPerspective: 800 }}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5); }}
      onMouseLeave={() => { x.set(0); y.set(0); }}
      className={`glass rounded-2xl p-5 ${className}`}>{children}</motion.div>
  );
}

export function ScoreRing({ score, size = 56 }) {
  const r = size / 2 - 5; const c = 2 * Math.PI * r;
  const color = score >= 75 ? '#10B981' : score >= 50 ? '#F59E0B' : '#E11D48';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={`Match score ${score}/100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth="5" fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-sm font-bold"><CountUp value={score} duration={1.1} /></div>
    </div>
  );
}

export function EligibilityRing({ days, size = 40 }) {
  const pct = 1 - Math.min(days, 90) / 90; const r = size / 2 - 4; const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }} title={days ? `Can donate in ${days} days` : 'Eligible now'}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth="4" fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={days ? '#F59E0B' : '#10B981'} strokeWidth="4" fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 1 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-[10px] font-bold">{days ? `${days}d` : <Check size={14} />}</div>
    </div>
  );
}

const STEPS = ['Open', 'Donor Found', 'Fulfilled'];
export function StatusStepper({ status }) {
  if (status === 'Cancelled') return <div className="rounded-xl border border-zinc-600/50 bg-zinc-700/20 p-3 text-center text-sm text-zinc-400">This request was cancelled</div>;
  const idx = STEPS.indexOf(status);
  return (
    <div className="flex items-center">
      {STEPS.map((s, i) => (
        <div key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1.5">
            <motion.div initial={false} animate={{ scale: i === idx ? [1, 1.25, 1] : 1, backgroundColor: i <= idx ? (s === 'Fulfilled' ? '#10B981' : '#E11D48') : 'rgba(255,255,255,0.06)' }}
              transition={{ duration: 0.5 }} className="grid h-9 w-9 place-items-center rounded-full border border-line text-sm font-bold text-white">
              {i < idx || status === 'Fulfilled' ? <Check size={16} /> : i + 1}
            </motion.div>
            <span className={`text-xs ${i <= idx ? 'text-ink' : 'text-mute'}`}>{s}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className="mx-2 mb-5 h-1 flex-1 overflow-hidden rounded-full bg-panel">
              <motion.div initial={false} animate={{ width: i < idx ? '100%' : '0%' }} transition={{ duration: 0.6 }} className="h-full bg-blood" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function Field({ label, error, children, hint }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-mute">{label}</span>
      {children}
      {error ? <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="block text-xs text-red-400">{error}</motion.span>
        : hint ? <span className="block text-xs text-mute">{hint}</span> : null}
    </label>
  );
}

export function Toggle({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-zinc-600'}`}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow ${on ? 'right-1' : 'left-1'}`} />
    </button>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-2xl bg-panel ${className}`} />;
}

export function Empty({ icon: Icon, title, body, action }) {
  return (
    <div className="glass flex flex-col items-center gap-3 rounded-2xl p-10 text-center">
      {Icon && <Icon className="text-mute" size={36} />}
      <div className="font-semibold">{title}</div>
      {body && <div className="max-w-sm text-sm text-mute">{body}</div>}
      {action}
    </div>
  );
}

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <motion.h1 initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="display text-3xl sm:text-4xl">{title}</motion.h1>
      {subtitle && <p className="mt-1 text-sm text-mute">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
export const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } } };

export function useDebounced(v, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

/** Compact status track for request cards: three segments that fill as the request progresses. */
export function MiniStepper({ status }) {
  const idx = { Open: 0, 'Donor Found': 1, Fulfilled: 2 }[status];
  if (status === 'Cancelled') return <div className="num text-[10px] uppercase tracking-widest text-zinc-500">Cancelled</div>;
  return (
    <div className="space-y-1" aria-label={`Status: ${status}`}>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--line)]">
            <motion.div initial={false} animate={{ width: i <= idx ? '100%' : '0%' }} transition={{ duration: 0.5, delay: i * 0.12 }}
              className={`h-full ${idx === 2 ? 'bg-emerald-500' : 'bg-blood'}`} />
          </div>
        ))}
      </div>
      <div className="num flex justify-between text-[10px] uppercase tracking-wider text-mute">
        {['Open', 'Donor found', 'Fulfilled'].map((l, i) => <span key={l} className={i === idx ? 'text-ink' : ''}>{l}</span>)}
      </div>
    </div>
  );
}

/** Download link styled like a ghost button (cookie session authorises the file). */
export function DownloadLink({ href, children }) {
  return (
    <motion.a href={href} download whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}
      className="glass inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-ink hover:border-blood/50">{children}</motion.a>
  );
}
