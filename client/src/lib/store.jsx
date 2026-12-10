import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { api } from './api.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const ROLES = {
  admin: { label: 'Admin', hint: 'Full control & analytics' },
  hospital: { label: 'Hospital', hint: 'Post and manage your requests' },
  donor: { label: 'Donor', hint: 'Keep your profile current and respond to emergencies' },
};

/** Can the signed-in user change this request's status / log responses? */
export const ownsRequest = (user, r) => !!user && (user.role === 'admin' || (user.role === 'hospital' && (r.created_by === user.id || r.hospital === user.hospital)));
export const canEditDonor = (user, d) => !!user && (user.role !== 'donor' || user.donor_id === d.id);

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.22].forEach((t) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
    });
  } catch { /* audio not allowed yet */ }
}

export function AppProvider({ children }) {
  const qc = useQueryClient();
  const meQ = useQuery({ queryKey: ['me'], queryFn: () => api('/auth/me').then((r) => r.user), staleTime: 60000, retry: false });
  const user = meQ.data || null;
  const role = user?.role || null;
  const donorId = user?.donor_id || null;
  const resetData = useCallback((u) => {
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' && q.queryKey[0] !== 'meta' && q.queryKey[0] !== 'demo-accounts' });
    qc.setQueryData(['me'], u);
  }, [qc]);
  const logout = useCallback(async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); resetData(null); }, [resetData]);
  const signedIn = useCallback((u) => resetData(u), [resetData]);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [toasts, setToasts] = useState([]);
  const [live, setLive] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem('sound') !== 'off');
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const meRef = useRef(null);
  meRef.current = user?.id ?? null;

  useEffect(() => { localStorage.setItem('sound', sound ? 'on' : 'off'); }, [sound]);
  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  const toast = useCallback((t) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((x) => [...x.slice(-3), { id, kind: 'info', ...t }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), t.kind === 'critical' ? 9000 : 4500);
  }, []);
  const dismiss = (id) => setToasts((x) => x.filter((y) => y.id !== id));

  // Live updates over Server-Sent Events
  useEffect(() => {
    if (typeof EventSource === 'undefined' || !user) return;
    const es = new EventSource('/api/events');
    const refresh = () => qc.invalidateQueries();
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.addEventListener('request', (e) => {
      const { action, request: r, actor } = JSON.parse(e.data);
      refresh();
      if (actor && actor === meRef.current) return; // you did it: you already saw the result
      if (action === 'created') {
        const critical = r.urgency === 'Critical';
        if (critical && soundRef.current) beep();
        toast({ kind: critical ? 'critical' : 'info', title: `${r.urgency} request: ${r.blood_group} needed`, body: `${r.units} unit(s) at ${r.hospital}, ${r.area || r.city}`, link: `/requests/${r.id}` });
      } else if (action === 'status') {
        toast({ kind: r.status === 'Fulfilled' ? 'success' : 'info', title: `Request #${r.id} is now ${r.status}`, body: `${r.blood_group} at ${r.hospital}`, link: `/requests/${r.id}` });
      }
    });
    es.addEventListener('response', (e) => {
      const { donor, response, request: r, actor } = JSON.parse(e.data);
      refresh();
      if (actor && actor === meRef.current) return;
      if (response === 'accepted') toast({ kind: 'success', title: `${donor.name} (${donor.blood_group}) accepted`, body: `Request #${r.id} at ${r.hospital}`, link: `/requests/${r.id}` });
    });
    es.addEventListener('donor', refresh);
    es.addEventListener('reset', refresh);
    return () => es.close();
  }, [qc, toast, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Ctx.Provider value={{ user, role, authLoading: meQ.isLoading, logout, signedIn, theme, setTheme, toast, toasts, dismiss, live, sound, setSound, donorId }}>
      {children}
    </Ctx.Provider>
  );
}
