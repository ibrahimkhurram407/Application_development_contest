import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, Search, Pencil, Trash2, X, Users, MapPin, Phone, Award, Download } from 'lucide-react';
import { api, qs, BLOOD_GROUPS } from '../lib/api.js';
import { useApp, canEditDonor } from '../lib/store.jsx';
import { PageHeader, Card, Field, Button, GroupChip, Toggle, EligibilityRing, Pill, Skeleton, Empty, stagger, item, useDebounced, DownloadLink } from '../components/ui.jsx';

const EMPTY = { name: '', phone: '', blood_group: '', city: 'Lahore', area: '', last_donation_date: '', available: true };

export function validateDonorForm(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!/^(\+?92|0)3\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid mobile number, e.g. 03001234567';
  if (!f.blood_group) e.blood_group = 'Choose your blood group';
  if (!f.city) e.city = 'City is required';
  if (f.last_donation_date && new Date(f.last_donation_date) > new Date()) e.last_donation_date = 'Date cannot be in the future';
  return e;
}

function DonorForm({ initial, onClose }) {
  const qc = useQueryClient(); const { toast } = useApp();
  const meta = useQuery({ queryKey: ['meta'], queryFn: () => api('/meta'), staleTime: Infinity });
  const [f, setF] = useState({ ...EMPTY, ...initial, last_donation_date: initial?.last_donation_date || '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const m = useMutation({
    mutationFn: (body) => (initial?.id ? api(`/donors/${initial.id}`, { method: 'PUT', body }) : api('/donors', { method: 'POST', body })),
    onSuccess: (d) => { qc.invalidateQueries(); toast({ kind: 'success', title: initial?.id ? 'Profile updated' : `Welcome, ${d.name}!`, body: initial?.id ? undefined : 'You are now part of the Lifeline network.' }); onClose(); },
    onError: (err) => { setErrors(err.fields || {}); toast({ kind: 'error', title: err.message }); },
  });
  const submit = (e) => { e.preventDefault(); const v = validateDonorForm(f); setErrors(v); if (!Object.keys(v).length) m.mutate({ ...f, last_donation_date: f.last_donation_date || null }); };
  const areas = Object.keys(meta.data?.locations?.[f.city]?.areas || {});
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.form onSubmit={submit} noValidate onClick={(e) => e.stopPropagation()} initial={{ scale: 0.92, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }} className="glass max-h-[90vh] w-full max-w-xl space-y-4 overflow-auto rounded-3xl p-6" style={{ background: 'color-mix(in srgb, var(--bg) 92%, transparent)' }}>
        <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">{initial?.id ? 'Edit donor profile' : 'Become a donor'}</h2><button type="button" onClick={onClose} aria-label="Close"><X /></button></div>
        <Field label="Blood group" error={errors.blood_group}><div className="flex flex-wrap gap-2">{BLOOD_GROUPS.map((g) => <GroupChip key={g} group={g} active={f.blood_group === g} onClick={() => set('blood_group')(g)} />)}</div></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.name}><input className={`input ${errors.name ? 'err' : ''}`} value={f.name} onChange={set('name')} placeholder="Ali Khan" /></Field>
          <Field label="Phone" error={errors.phone}><input className={`input ${errors.phone ? 'err' : ''}`} value={f.phone} onChange={set('phone')} placeholder="03001234567" /></Field>
          <Field label="City" error={errors.city}><select className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value, area: '' })}>{(meta.data?.cities || ['Lahore']).map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Area"><select className="input" value={f.area} onChange={set('area')}><option value="">Select area</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Last donation date" error={errors.last_donation_date} hint="Leave empty if you have never donated"><input type="date" className={`input ${errors.last_donation_date ? 'err' : ''}`} value={f.last_donation_date} max={new Date().toISOString().slice(0, 10)} onChange={set('last_donation_date')} /></Field>
          <Field label="Available to donate"><div className="flex h-[42px] items-center gap-3"><Toggle on={f.available} onChange={set('available')} label="Available" /><span className="text-sm">{f.available ? 'Yes, contact me' : 'Not right now'}</span></div></Field>
        </div>
        <Button type="submit" className="w-full py-3" disabled={m.isPending}>{m.isPending ? 'Saving…' : initial?.id ? 'Save changes' : 'Register as donor'}</Button>
      </motion.form>
    </motion.div>
  );
}

export default function Donors() {
  const qc = useQueryClient(); const { toast, role, donorId, user } = useApp();
  const [filters, setFilters] = useState({ bloodGroup: '', city: '', available: '' });
  const [text, setText] = useState(''); const q = useDebounced(text);
  const [editing, setEditing] = useState(null);
  const list = useQuery({ queryKey: ['donors', filters, q], queryFn: () => api(`/donors${qs({ ...filters, q })}`) });
  const meta = useQuery({ queryKey: ['meta'], queryFn: () => api('/meta'), staleTime: Infinity });
  const avail = useMutation({ mutationFn: ({ id, available }) => api(`/donors/${id}/availability`, { method: 'PATCH', body: { available } }), onSuccess: () => qc.invalidateQueries() });
  const del = useMutation({ mutationFn: (id) => api(`/donors/${id}`, { method: 'DELETE' }), onSuccess: () => { qc.invalidateQueries(); toast({ title: 'Donor removed' }); } });
  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Donor network" subtitle="Register, update availability and see when each donor can give again.">
        {role === 'donor' && user.donor && <Button variant="ghost" onClick={() => setEditing(user.donor)}><Pencil size={16} />Edit my profile</Button>}
        {role !== 'donor' && <DownloadLink href={`/api/export/donors.csv${qs({ ...filters, q })}`}><Download size={16} />Download CSV</DownloadLink>}
        {role !== 'donor' && <Button onClick={() => setEditing({})}><UserPlus size={16} />Register donor</Button>}
      </PageHeader>
      <Card className="mb-5 grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-1"><Search size={16} className="absolute left-3 top-3 text-mute" /><input className="input pl-9" placeholder="Search name, phone, area, city or group" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <select className="input" value={filters.bloodGroup} onChange={setF('bloodGroup')}><option value="">All blood groups</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
        <select className="input" value={filters.city} onChange={setF('city')}><option value="">All cities</option>{(meta.data?.cities || []).map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" value={filters.available} onChange={setF('available')}><option value="">Any availability</option><option value="true">Available</option><option value="false">Unavailable</option></select>
      </Card>
      {list.isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>
        : list.data?.length === 0 ? <Empty icon={Users} title="No donors found" body="Change the filters or register the first donor." />
        : (
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {list.data?.map((d) => (
                <motion.div key={d.id} variants={item} layout exit={{ opacity: 0, scale: 0.9 }} className={`glass rounded-2xl p-4 ${d.id === donorId ? 'ring-2 ring-blood' : ''}`}>
                  <div className="flex items-start gap-3">
                    <GroupChip group={d.blood_group} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{d.name}{d.id === donorId && <span className="ml-1 text-xs text-blood-soft">(you)</span>}</div>
                      <div className="flex items-center gap-1 text-xs text-mute"><MapPin size={12} />{d.area ? `${d.area}, ` : ''}{d.city}</div>
                      <div className="flex items-center gap-1 text-xs text-mute"><Phone size={12} />{d.phone}</div>
                    </div>
                    <EligibilityRing days={d.days_until_eligible} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    <Pill className={d.eligible ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/40 bg-amber-500/10 text-amber-300'}>
                      {!d.available ? 'Unavailable' : d.days_until_eligible ? `Can donate in ${d.days_until_eligible} days` : 'Eligible now'}
                    </Pill>
                    {d.badges.map((b) => <Pill key={b.id} className="border-amber-400/40 bg-amber-400/10 text-amber-300"><Award size={10} />{b.label}</Pill>)}
                    <Pill className="border-line text-mute">{d.donation_count} donations</Pill>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <div className="flex items-center gap-2 text-xs text-mute">{canEditDonor(user, d) ? <Toggle on={d.available} label={`Availability of ${d.name}`} onChange={(v) => avail.mutate({ id: d.id, available: v })} /> : <span className={`h-2 w-2 rounded-full ${d.available ? 'bg-emerald-400' : 'bg-zinc-500'}`} />}{d.available ? 'Available' : 'Unavailable'}</div>
                    <div className="flex gap-1">
                      {canEditDonor(user, d) && <button onClick={() => setEditing(d)} className="rounded-lg p-2 text-mute hover:bg-panel hover:text-ink" aria-label="Edit"><Pencil size={15} /></button>}
                      {role === 'admin' && <button onClick={() => del.mutate(d.id)} className="rounded-lg p-2 text-mute hover:bg-red-500/10 hover:text-red-400" aria-label="Delete"><Trash2 size={15} /></button>}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      <AnimatePresence>{editing && <DonorForm initial={editing} onClose={() => setEditing(null)} />}</AnimatePresence>
    </div>
  );
}
