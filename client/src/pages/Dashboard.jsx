import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Users, HeartPulse, Siren, CheckCircle2, Database, ArrowRight } from 'lucide-react';
import { api, BLOOD_GROUPS, timeAgo } from '../lib/api.js';
import { useApp } from '../lib/store.jsx';
import { TiltCard, CountUp, Card, Button, UrgencyBadge, StatusPill, GroupChip, Skeleton, stagger, item } from '../components/ui.jsx';
import { ECG, BloodDrop } from '../components/viz.jsx';

function Stat({ icon: Icon, label, value, sub, tone }) {
  return (
    <motion.div variants={item}>
      <TiltCard className="h-full">
        <div className="flex items-center justify-between">
          <span className="text-sm text-mute">{label}</span>
          <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}><Icon size={18} /></span>
        </div>
        <CountUp value={value} className="mt-3 block text-4xl font-extrabold tracking-tight" />
        {sub && <div className="mt-1 text-xs text-mute">{sub}</div>}
      </TiltCard>
    </motion.div>
  );
}

function Donut({ fulfilled, pending, cancelled }) {
  const total = fulfilled + pending + cancelled || 1; const r = 54; const c = 2 * Math.PI * r;
  const segs = [[fulfilled, '#10B981', 'Fulfilled'], [pending, '#E11D48', 'Pending'], [cancelled, '#52525B', 'Cancelled']];
  let off = 0;
  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
        <circle cx="70" cy="70" r={r} stroke="var(--line)" strokeWidth="16" fill="none" />
        {segs.map(([v, col], i) => {
          const len = (v / total) * c; const el = (
            <motion.circle key={i} cx="70" cy="70" r={r} stroke={col} strokeWidth="16" fill="none" strokeDasharray={`${len} ${c}`}
              initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: -off }} transition={{ duration: 1.2, delay: i * 0.2, ease: 'easeOut' }} />);
          off += len; return el;
        })}
      </svg>
      <div className="space-y-2 text-sm">
        {segs.map(([v, col, l]) => <div key={l} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: col }} />{l}<b className="ml-auto pl-4">{v}</b></div>)}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { role, toast } = useApp();
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => api('/stats') });
  const reqs = useQuery({ queryKey: ['requests', { status: 'Open' }], queryFn: () => api('/requests?status=Open') });
  const seed = useMutation({ mutationFn: () => api('/admin/seed', { method: 'POST' }), onSuccess: (r) => toast({ kind: 'success', title: 'Demo data loaded', body: `${r.donors} donors and ${r.requests} requests` }) });
  const s = stats.data;
  const critical = s?.activeByUrgency?.Critical || 0;
  const bpm = Math.min(150, 62 + critical * 18);
  const maxAvail = s ? Math.max(1, ...Object.values(s.byGroup).map((g) => g.available)) : 1;

  return (
    <div className="space-y-6">
      {/* Hero: a live monitor. Pulse rate rises with the number of active critical emergencies. */}
      <Card initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative overflow-hidden p-0">
        <div className="grid lg:grid-cols-[1fr_auto]">
          <div className="p-6 sm:p-8">
            <div className="num mb-3 flex items-center gap-2 text-[11px] uppercase tracking-widest text-mute">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />Network status · {new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
            </div>
            <h1 className="display text-4xl leading-[0.95] sm:text-6xl">Blood, matched<br />in <span className="text-blood">seconds</span>.</h1>
            <p className="mt-4 max-w-lg text-sm text-mute">Hospitals post an emergency. Lifeline checks blood-group compatibility, the 90-day donation rule and distance, then ranks donors who can actually help.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {role !== 'donor' && <Link to="/requests/new"><Button><Siren size={16} />Post emergency</Button></Link>}
              <Link to="/search"><Button variant="ghost">Find donors<ArrowRight size={16} /></Button></Link>
              {role === 'admin' && <Button variant="ghost" onClick={() => seed.mutate()} disabled={seed.isPending}><Database size={16} />{seed.isPending ? 'Loading…' : 'Load demo data'}</Button>}
            </div>
          </div>
          <div className="flex min-w-[260px] flex-col justify-between border-t border-line p-6 lg:border-l lg:border-t-0">
            <div>
              <div className="num text-[11px] uppercase tracking-widest text-mute">Lives saved</div>
              <CountUp value={s?.livesSaved || 0} duration={2} className="num block text-6xl font-semibold" />
              <div className="text-xs text-mute">fulfilled units × 3 patients each</div>
            </div>
            <div className="mt-6">
              <div className="num flex items-baseline justify-between text-[11px] uppercase tracking-widest text-mute"><span>Network pulse</span><span><b className="text-xl text-blood">{bpm}</b> bpm</span></div>
              <div className="text-xs text-mute">{critical} critical emergenc{critical === 1 ? 'y' : 'ies'} open</div>
            </div>
          </div>
        </div>
        <div className="h-16 border-t border-line"><ECG bpm={bpm} className="h-full w-full" /></div>
      </Card>

      {/* Stats */}
      {!s ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div> : (
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat icon={Users} label="Total donors" value={s.totalDonors} sub="Registered in the network" tone="bg-sky-500/15 text-sky-300" />
          <Stat icon={HeartPulse} label="Ready to donate" value={s.availableDonors} sub="Available and eligible (90-day rule)" tone="bg-emerald-500/15 text-emerald-300" />
          <Stat icon={Siren} label="Total requests" value={s.totalRequests} sub={`${s.activeByUrgency.Critical} critical active now`} tone="bg-rose-500/15 text-rose-300" />
          <Stat icon={CheckCircle2} label="Fulfilled vs pending" value={s.fulfilled} sub={`${s.pending} pending · ${s.byStatus.Cancelled} cancelled`} tone="bg-violet-500/15 text-violet-300" />
        </motion.div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Donor availability by blood group</h2><span className="text-xs text-mute">ready / total</span></div>
          {s ? (
            <div className="grid grid-cols-4 gap-y-4 sm:grid-cols-8">
              {BLOOD_GROUPS.map((g, i) => <BloodDrop key={g} group={g} available={s.byGroup[g].available} total={s.byGroup[g].total} max={maxAvail} delay={i * 0.08} />)}
            </div>
          ) : <Skeleton className="h-32" />}
        </Card>
        <Card>
          <h2 className="mb-4 font-bold">Requests: fulfilled vs pending</h2>
          {s ? <Donut fulfilled={s.fulfilled} pending={s.pending} cancelled={s.byStatus.Cancelled} /> : <Skeleton className="h-36" />}
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Open emergencies</h2><Link to="/requests" className="text-sm text-blood-soft hover:underline">View all</Link></div>
        <motion.div variants={stagger} initial="hidden" animate="show" className="divide-y divide-[var(--line)]">
          {(reqs.data || []).slice(0, 5).map((r) => (
            <motion.div variants={item} key={r.id}>
              <Link to={`/requests/${r.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                <GroupChip group={r.blood_group} size="sm" />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{r.hospital}</div><div className="text-xs text-mute">{r.units} unit(s) · {r.area}, {r.city} · {timeAgo(r.created_at)}</div></div>
                <UrgencyBadge urgency={r.urgency} /><span className="hidden sm:block"><StatusPill status={r.status} /></span>
              </Link>
            </motion.div>
          ))}
          {reqs.data?.length === 0 && <div className="py-6 text-center text-sm text-mute">No open emergencies right now 🎉</div>}
        </motion.div>
      </Card>
    </div>
  );
}
