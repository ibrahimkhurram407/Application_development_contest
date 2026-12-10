import { NavLink, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, Siren, Search, Map, PlusCircle, Sun, Moon, Volume2, VolumeX, X, Droplet, LogOut, UserCircle2 } from 'lucide-react';
import { useApp, ROLES } from '../lib/store.jsx';
import Ticker from './Ticker.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'hospital', 'donor'] },
  { to: '/requests', label: 'Requests', icon: Siren, roles: ['admin', 'hospital', 'donor'] },
  { to: '/requests/new', label: 'New Request', icon: PlusCircle, roles: ['admin', 'hospital'] },
  { to: '/search', label: 'Find Donors', icon: Search, roles: ['admin', 'hospital', 'donor'] },
  { to: '/map', label: 'Live Map', icon: Map, roles: ['admin', 'hospital', 'donor'] },
  { to: '/donors', label: 'Donors', icon: Users, roles: ['admin', 'hospital', 'donor'] },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <motion.div animate={{ scale: [1, 1.15, 1, 1.1, 1] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 0.6 }}
        className="grid h-9 w-9 place-items-center rounded-xl bg-blood"><Droplet size={18} fill="white" className="text-white" /></motion.div>
      <div className="leading-none"><div className="display text-xl">Lifeline</div><div className="hidden text-[10px] uppercase tracking-[0.2em] text-mute sm:block">Blood network</div></div>
    </Link>
  );
}

function UserMenu() {
  const { user, logout } = useApp();
  const tone = { admin: 'bg-violet-500/15 text-violet-300', hospital: 'bg-sky-500/15 text-sky-300', donor: 'bg-blood/15 text-blood-soft' }[user.role];
  return (
    <div className="glass flex items-center gap-2 rounded-xl py-1 pl-1 pr-1">
      <span className={`grid h-7 w-7 place-items-center rounded-lg ${tone}`}><UserCircle2 size={16} /></span>
      <div className="hidden max-w-[180px] leading-tight sm:block">
        <div className="truncate text-xs font-semibold">{user.hospital || user.name}</div>
        <div className="num text-[10px] uppercase tracking-wider text-mute">{ROLES[user.role].label}{user.donor ? ` · ${user.donor.blood_group}` : ''}</div>
      </div>
      <button onClick={logout} className="grid h-7 w-7 place-items-center rounded-lg text-mute hover:bg-panel hover:text-ink" aria-label="Sign out" title="Sign out"><LogOut size={15} /></button>
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useApp();
  const tone = { critical: 'border-red-500/60 shadow-[0_0_40px_-6px_rgba(239,68,68,.7)]', success: 'border-emerald-500/50', info: 'border-line', error: 'border-red-500/50' };
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[2000] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, x: 80, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 80 }}
            className={`glass pointer-events-auto rounded-2xl border p-4 ${tone[t.kind]} ${t.kind === 'critical' ? 'pulse-ring' : ''}`} style={{ background: 'rgba(17,24,39,.92)' }}>
            <div className="flex items-start gap-3">
              <div className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${t.kind === 'critical' || t.kind === 'error' ? 'bg-red-500' : t.kind === 'success' ? 'bg-emerald-500' : 'bg-sky-400'}`} />
              <div className="min-w-0 flex-1 text-white">
                <div className="text-sm font-bold">{t.title}</div>
                {t.body && <div className="text-xs text-zinc-300">{t.body}</div>}
                {t.link && <Link to={t.link} onClick={() => dismiss(t.id)} className="mt-1 inline-block text-xs font-semibold text-rose-300 hover:underline">View →</Link>}
              </div>
              <button onClick={() => dismiss(t.id)} className="text-zinc-400 hover:text-white" aria-label="Dismiss"><X size={14} /></button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function Layout({ children }) {
  const { role, theme, setTheme, live, sound, setSound } = useApp();
  const nav = NAV.filter((n) => n.roles.includes(role));
  const link = ({ isActive }) => `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-panel text-ink' : 'text-mute hover:text-ink'}`;
  return (
    <div className="min-h-screen">
      <div className="bg-aurora" />
      <Toasts />
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-6 border-r border-line p-5 lg:flex">
        <Logo />
        <nav className="flex flex-col gap-1">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end className={link}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-1 left-0 w-1 rounded-full bg-blood" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
                <n.icon size={18} className="relative" /><span className="relative">{n.label}</span>
              </>)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3 text-xs text-mute">
          <div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${live ? 'animate-pulse bg-emerald-400' : 'bg-zinc-500'}`} />{live ? 'Live updates on' : 'Connecting…'}</div>
          <p>Smart Blood Donor & Emergency Management System</p>
        </div>
      </aside>

      {/* Top bar */}
      <div className="lg:pl-64"><header className="sticky top-0 z-30 border-b border-line backdrop-blur-xl" style={{ background: 'color-mix(in srgb, var(--bg) 70%, transparent)' }}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="lg:hidden"><Logo /></div>
          <div className="hidden text-sm text-mute lg:block">Signed in as <span className="font-semibold text-ink">{ROLES[role].label}</span> · {ROLES[role].hint}</div>
          <div className="flex items-center gap-2">
            <UserMenu />
            <button onClick={() => setSound(!sound)} className="glass hidden h-9 w-9 place-items-center rounded-xl text-mute hover:text-ink sm:grid" aria-label="Toggle alert sound" title="Alert sound">{sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="glass grid h-9 w-9 place-items-center rounded-xl text-mute hover:text-ink" aria-label="Toggle theme">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
        <Ticker />
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10">{children}</main></div>

      {/* Mobile bottom tab bar */}
      <nav className="glass fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-2xl p-1.5 lg:hidden" style={{ background: 'color-mix(in srgb, var(--bg) 85%, transparent)' }}>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end className={({ isActive }) => `relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] ${isActive ? 'text-white' : 'text-mute'}`}>
            {({ isActive }) => (<>
              {isActive && <motion.span layoutId="tab-active" className="absolute inset-0 rounded-xl bg-blood" />}
              <n.icon size={18} className="relative" /><span className="relative">{n.label.split(' ').pop()}</span>
            </>)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
