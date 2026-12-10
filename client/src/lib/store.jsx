import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const ROLES = {
  admin: { label: 'Admin', hint: 'Full control & analytics' },
  hospital: { label: 'Hospital', hint: 'Post and manage requests' },
  donor: { label: 'Donor', hint: 'Register and respond' },
};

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
  const [role, setRole] = useState(() => localStorage.getItem('role') || 'admin');
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [donorId, setDonorId] = useState(() => Number(localStorage.getItem('donorId')) || null);
  const [toasts, setToasts] = useState([]);
  const [live, setLive] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem('sound') !== 'off');
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => { localStorage.setItem('role', role); }, [role]);
  useEffect(() => { localStorage.setItem('sound', sound ? 'on' : 'off'); }, [sound]);
  useEffect(() => { donorId ? localStorage.setItem('donorId', donorId) : localStorage.removeItem('donorId'); }, [donorId]);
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
    if (typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/events');
    const refresh = () => qc.invalidateQueries();
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.addEventListener('request', (e) => {
      const { action, request: r } = JSON.parse(e.data);
      refresh();
      if (action === 'created') {
        const critical = r.urgency === 'Critical';
        if (critical && soundRef.current) beep();
        toast({ kind: critical ? 'critical' : 'info', title: `${r.urgency} request: ${r.blood_group} needed`, body: `${r.units} unit(s) at ${r.hospital}, ${r.area || r.city}`, link: `/requests/${r.id}` });
      } else if (action === 'status') {
        toast({ kind: r.status === 'Fulfilled' ? 'success' : 'info', title: `Request #${r.id} is now ${r.status}`, body: `${r.blood_group} at ${r.hospital}`, link: `/requests/${r.id}` });
      }
    });
    es.addEventListener('response', (e) => {
      const { donor, response, request: r } = JSON.parse(e.data);
      refresh();
      if (response === 'accepted') toast({ kind: 'success', title: `${donor.name} (${donor.blood_group}) accepted`, body: `Request #${r.id} at ${r.hospital}`, link: `/requests/${r.id}` });
    });
    es.addEventListener('donor', refresh);
    es.addEventListener('reset', refresh);
    return () => es.close();
  }, [qc, toast]);

  return (
    <Ctx.Provider value={{ role, setRole, theme, setTheme, toast, toasts, dismiss, live, sound, setSound, donorId, setDonorId }}>
      {children}
    </Ctx.Provider>
  );
}
