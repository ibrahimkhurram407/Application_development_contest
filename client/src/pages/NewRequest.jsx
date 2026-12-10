import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Siren, Send } from 'lucide-react';
import { api, BLOOD_GROUPS } from '../lib/api.js';
import { useApp } from '../lib/store.jsx';
import { PageHeader, Card, Field, Button, GroupChip } from '../components/ui.jsx';

const URG = [
  ['Critical', 'Life-threatening, needed within hours', 'border-red-500 bg-red-500/15 text-red-300'],
  ['High', 'Needed today', 'border-amber-500 bg-amber-500/15 text-amber-300'],
  ['Normal', 'Planned / within days', 'border-slate-400 bg-slate-500/15 text-slate-200'],
];

export function validate(f) {
  const e = {};
  if (!f.blood_group) e.blood_group = 'Choose the blood group needed';
  const u = Number(f.units);
  if (!Number.isInteger(u) || u < 1 || u > 10) e.units = 'Units must be 1 to 10';
  if (f.hospital.trim().length < 2) e.hospital = 'Hospital name is required';
  if (!f.city) e.city = 'City is required';
  if (!/^(\+?92|0)3\d{9}$/.test(f.contact.replace(/[\s-]/g, ''))) e.contact = 'Enter a valid mobile number, e.g. 03001234567';
  return e;
}

export default function NewRequest() {
  const nav = useNavigate(); const qc = useQueryClient(); const { toast } = useApp();
  const meta = useQuery({ queryKey: ['meta'], queryFn: () => api('/meta'), staleTime: Infinity });
  const [f, setF] = useState({ blood_group: '', units: 1, hospital: '', city: 'Lahore', area: '', urgency: 'High', contact: '', note: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const m = useMutation({
    mutationFn: (body) => api('/requests', { method: 'POST', body }),
    onSuccess: (r) => { qc.invalidateQueries(); toast({ kind: 'success', title: 'Request posted', body: `${r.matches.length} compatible donors found nearby` }); nav(`/requests/${r.id}`); },
    onError: (err) => { setErrors(err.fields || {}); toast({ kind: 'error', title: err.message }); },
  });
  const submit = (e) => { e.preventDefault(); const v = validate(f); setErrors(v); if (!Object.keys(v).length) m.mutate({ ...f, units: Number(f.units) }); };
  const areas = Object.keys(meta.data?.locations?.[f.city]?.areas || {});

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Post an emergency request" subtitle="Compatible, eligible donors are matched instantly and every open screen is alerted live." />
      <Card>
        <form onSubmit={submit} noValidate className="space-y-6">
          <Field label="Blood group needed" error={errors.blood_group}>
            <div className="flex flex-wrap gap-2">{BLOOD_GROUPS.map((g) => <GroupChip key={g} group={g} active={f.blood_group === g} onClick={() => set('blood_group')(g)} />)}</div>
          </Field>
          <Field label="Urgency" error={errors.urgency}>
            <div className="grid gap-2 sm:grid-cols-3">
              {URG.map(([u, hint, cls]) => (
                <motion.button type="button" key={u} whileTap={{ scale: 0.96 }} onClick={() => set('urgency')(u)}
                  className={`rounded-xl border p-3 text-left transition ${f.urgency === u ? cls : 'border-line bg-panel text-mute'}`}>
                  <div className="flex items-center gap-2 font-bold">{u === 'Critical' && <Siren size={14} />}{u}</div><div className="text-xs opacity-80">{hint}</div>
                </motion.button>
              ))}
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Units required (1–10)" error={errors.units}><input type="number" min="1" max="10" className={`input ${errors.units ? 'err' : ''}`} value={f.units} onChange={set('units')} /></Field>
            <Field label="Hospital" error={errors.hospital}><input className={`input ${errors.hospital ? 'err' : ''}`} placeholder="e.g. Services Hospital" value={f.hospital} onChange={set('hospital')} /></Field>
            <Field label="City" error={errors.city}>
              <select className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value, area: '' })}>{(meta.data?.cities || ['Lahore']).map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label="Area / location"><select className="input" value={f.area} onChange={set('area')}><option value="">Select area</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Contact number" error={errors.contact}><input className={`input ${errors.contact ? 'err' : ''}`} placeholder="03001234567" value={f.contact} onChange={set('contact')} /></Field>
            <Field label="Note (optional)"><input className="input" placeholder="e.g. Road accident, OT 3" value={f.note} onChange={set('note')} maxLength={300} /></Field>
          </div>
          <Button type="submit" disabled={m.isPending} className="w-full py-3 text-base"><Send size={16} />{m.isPending ? 'Posting…' : 'Post request & find donors'}</Button>
        </form>
      </Card>
    </div>
  );
}
