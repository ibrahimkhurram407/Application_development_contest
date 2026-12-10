import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Droplet, LogIn, ShieldCheck, Hospital, HeartHandshake, ArrowRight, UserPlus } from 'lucide-react';
import { api, BLOOD_GROUPS } from '../lib/api.js';
import { useApp } from '../lib/store.jsx';
import { Field, Button, GroupChip, Toggle } from '../components/ui.jsx';
import { ECG } from '../components/viz.jsx';

const DEMO = [
  { role: 'admin', label: 'Admin', icon: ShieldCheck, hint: 'Dashboard, all data, demo reset' },
  { role: 'hospital', label: 'Hospital', icon: Hospital, hint: 'Services Hospital, posts requests' },
  { role: 'donor', label: 'Donor', icon: HeartHandshake, hint: 'O- donor, responds to requests' },
];

export const validateLogin = (f) => {
  const e = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (!f.password) e.password = 'Enter your password';
  return e;
};

/** Brand panel: the network's heartbeat, and the eight blood groups lighting up in turn. */
function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden border-r border-line lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div className="flex items-center gap-2.5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-blood"><Droplet size={20} fill="white" className="text-white" /></div>
        <div className="display text-2xl">Lifeline</div>
      </div>
      <div>
        <div className="num mb-4 text-[11px] uppercase tracking-widest text-mute">Smart blood donor & emergency network</div>
        <h1 className="display text-6xl leading-[0.92] xl:text-7xl">Every donor<br />is someone's<br /><span className="text-blood">next heartbeat.</span></h1>
        <div className="mt-10 grid w-fit grid-cols-8 gap-2">
          {BLOOD_GROUPS.map((g, i) => (
            <motion.div key={g} className="num grid h-11 w-11 place-items-center rounded-xl border border-line text-xs font-bold"
              animate={{ backgroundColor: ['rgba(225,29,72,0)', 'rgba(225,29,72,1)', 'rgba(225,29,72,0)'], color: ['#8B93A7', '#fff', '#8B93A7'] }}
              transition={{ duration: 1.6, delay: i * 0.25, repeat: Infinity, repeatDelay: 8 * 0.25 }}>{g}</motion.div>
          ))}
        </div>
      </div>
      <div className="-mx-12 h-24"><ECG bpm={72} className="h-full w-full" /></div>
    </div>
  );
}

function Shell({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="bg-aurora" />
      <BrandPanel />
      <div className="flex items-center justify-center p-5 sm:p-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">{children}</motion.div>
      </div>
    </div>
  );
}

export function Login() {
  const { signedIn, toast } = useApp(); const nav = useNavigate();
  const demo = useQuery({ queryKey: ['demo-accounts'], queryFn: () => api('/auth/demo'), staleTime: Infinity });
  const [f, setF] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function login(creds) {
    const v = validateLogin(creds); setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const { user } = await api('/auth/login', { method: 'POST', body: creds });
      signedIn(user); toast({ kind: 'success', title: `Welcome, ${user.name}` }); nav('/');
    } catch (e) { setErrors(e.fields || { password: e.message }); } finally { setBusy(false); }
  }
  const quick = (role) => { const c = demo.data?.[role]; if (c) { setF(c); login(c); } };

  return (
    <Shell>
      <div className="mb-8 lg:hidden"><div className="display text-3xl">Lifeline</div></div>
      <h2 className="display text-4xl">Sign in</h2>
      <p className="mt-1 text-sm text-mute">Admins, hospitals and donors each get their own view.</p>
      <form className="mt-6 space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); login(f); }}>
        <Field label="Email" error={errors.email}><input className={`input ${errors.email ? 'err' : ''}`} type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" /></Field>
        <Field label="Password" error={errors.password}><input className={`input ${errors.password ? 'err' : ''}`} type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="••••••••" /></Field>
        <Button type="submit" className="w-full py-3" disabled={busy}><LogIn size={16} />{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-mute">New here? <Link to="/register" className="font-semibold text-blood-soft hover:underline">Create a donor or hospital account</Link></p>

      <div className="mt-8">
        <div className="num mb-2 flex items-center gap-3 text-[11px] uppercase tracking-widest text-mute"><span className="h-px flex-1 bg-[var(--line)]" />Demo accounts<span className="h-px flex-1 bg-[var(--line)]" /></div>
        <div className="grid gap-2">
          {DEMO.map((d) => (
            <motion.button key={d.role} type="button" whileHover={{ x: 4 }} onClick={() => quick(d.role)} disabled={busy}
              className="glass flex items-center gap-3 rounded-xl p-3 text-left hover:border-blood/60">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-blood/15 text-blood-soft"><d.icon size={18} /></span>
              <span className="flex-1"><span className="block text-sm font-semibold">{d.label}</span><span className="num block text-[11px] text-mute">{demo.data?.[d.role]?.email} · {d.hint}</span></span>
              <ArrowRight size={16} className="text-mute" />
            </motion.button>
          ))}
        </div>
      </div>
    </Shell>
  );
}

const DONOR0 = { name: '', phone: '', blood_group: '', city: 'Lahore', area: '', last_donation_date: '', available: true };
const HOSP0 = { hospital: '', name: '', phone: '', city: 'Lahore', area: '' };

export function Register() {
  const { signedIn, toast } = useApp(); const nav = useNavigate();
  const meta = useQuery({ queryKey: ['meta'], queryFn: () => api('/meta'), staleTime: Infinity });
  const [kind, setKind] = useState('donor');
  const [cred, setCred] = useState({ email: '', password: '' });
  const [d, setD] = useState(DONOR0);
  const [h, setH] = useState(HOSP0);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const f = kind === 'donor' ? d : h; const setF = kind === 'donor' ? setD : setH;
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const areas = Object.keys(meta.data?.locations?.[f.city]?.areas || {});

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErrors({});
    try {
      const body = { ...cred, ...f, ...(kind === 'donor' ? { last_donation_date: d.last_donation_date || null } : {}) };
      const { user } = await api(`/auth/register/${kind}`, { method: 'POST', body });
      signedIn(user); toast({ kind: 'success', title: `Welcome to Lifeline, ${user.name}!` }); nav('/');
    } catch (err) { setErrors(err.fields || {}); toast({ kind: 'error', title: err.message }); } finally { setBusy(false); }
  }

  return (
    <Shell>
      <h2 className="display text-4xl">Create account</h2>
      <div className="glass mt-5 grid grid-cols-2 rounded-xl p-1">
        {[['donor', 'I want to donate', HeartHandshake], ['hospital', "I'm a hospital", Hospital]].map(([k, l, I]) => (
          <button key={k} type="button" onClick={() => { setKind(k); setErrors({}); }} className={`relative flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold ${kind === k ? 'text-white' : 'text-mute'}`}>
            {kind === k && <motion.span layoutId="reg-kind" className="absolute inset-0 rounded-lg bg-blood" />}
            <I size={15} className="relative" /><span className="relative">{l}</span>
          </button>
        ))}
      </div>
      <form className="mt-5 space-y-4" noValidate onSubmit={submit}>
        <AnimatePresence mode="wait">
          <motion.div key={kind} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="space-y-4">
            {kind === 'donor' ? (<>
              <Field label="Blood group" error={errors.blood_group}><div className="flex flex-wrap gap-2">{BLOOD_GROUPS.map((g) => <GroupChip key={g} group={g} size="sm" active={d.blood_group === g} onClick={() => set('blood_group')(g)} />)}</div></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" error={errors.name}><input className={`input ${errors.name ? 'err' : ''}`} value={d.name} onChange={set('name')} /></Field>
                <Field label="Phone" error={errors.phone}><input className={`input ${errors.phone ? 'err' : ''}`} value={d.phone} onChange={set('phone')} placeholder="03001234567" /></Field>
              </div>
            </>) : (<>
              <Field label="Hospital name" error={errors.hospital}><input className={`input ${errors.hospital ? 'err' : ''}`} value={h.hospital} onChange={set('hospital')} placeholder="e.g. Shalamar Hospital" /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact person" error={errors.name}><input className={`input ${errors.name ? 'err' : ''}`} value={h.name} onChange={set('name')} /></Field>
                <Field label="Phone" error={errors.phone}><input className={`input ${errors.phone ? 'err' : ''}`} value={h.phone} onChange={set('phone')} placeholder="03001234567" /></Field>
              </div>
            </>)}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="City" error={errors.city}><select className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value, area: '' })}>{(meta.data?.cities || ['Lahore']).map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Area"><select className="input" value={f.area} onChange={set('area')}><option value="">Select area</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></Field>
            </div>
            {kind === 'donor' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Last donation" error={errors.last_donation_date} hint="Empty if never"><input type="date" className="input" value={d.last_donation_date} max={new Date().toISOString().slice(0, 10)} onChange={set('last_donation_date')} /></Field>
                <Field label="Available now"><div className="flex h-[42px] items-center gap-3"><Toggle on={d.available} onChange={set('available')} label="Available" /><span className="text-sm">{d.available ? 'Yes' : 'Not now'}</span></div></Field>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email}><input className={`input ${errors.email ? 'err' : ''}`} type="email" autoComplete="email" value={cred.email} onChange={(e) => setCred({ ...cred, email: e.target.value })} /></Field>
          <Field label="Password" error={errors.password} hint="At least 6 characters"><input className={`input ${errors.password ? 'err' : ''}`} type="password" autoComplete="new-password" value={cred.password} onChange={(e) => setCred({ ...cred, password: e.target.value })} /></Field>
        </div>
        <Button type="submit" className="w-full py-3" disabled={busy}><UserPlus size={16} />{busy ? 'Creating…' : kind === 'donor' ? 'Join as a donor' : 'Register hospital'}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-mute">Already have an account? <Link to="/login" className="font-semibold text-blood-soft hover:underline">Sign in</Link></p>
    </Shell>
  );
}
