import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Siren, Plus, MapPin, Clock, Users } from 'lucide-react';
import { api, qs, timeAgo } from '../lib/api.js';
import { useApp } from '../lib/store.jsx';
import { PageHeader, Button, UrgencyBadge, StatusPill, GroupChip, Skeleton, Empty, stagger, item } from '../components/ui.jsx';

const STATUSES = ['', 'Open', 'Donor Found', 'Fulfilled', 'Cancelled'];
const URGENCIES = ['', 'Critical', 'High', 'Normal'];

function Seg({ options, value, onChange, id }) {
  return (
    <div className="glass flex flex-wrap rounded-xl p-1">
      {options.map((o) => (
        <button key={o || 'all'} onClick={() => onChange(o)} className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold ${value === o ? 'text-white' : 'text-mute hover:text-ink'}`}>
          {value === o && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-blood/90" />}
          <span className="relative">{o || 'All'}</span>
        </button>
      ))}
    </div>
  );
}

export default function Requests() {
  const { role } = useApp();
  const [status, setStatus] = useState('');
  const [urgency, setUrgency] = useState('');
  const q = useQuery({ queryKey: ['requests', { status, urgency }], queryFn: () => api(`/requests${qs({ status, urgency })}`) });
  return (
    <div>
      <PageHeader title="Emergency requests" subtitle="Sorted by status, then Critical → High → Normal, newest first.">
        {role !== 'donor' && <Link to="/requests/new"><Button><Plus size={16} />New request</Button></Link>}
      </PageHeader>
      <div className="mb-5 flex flex-wrap gap-3"><Seg id="st" options={STATUSES} value={status} onChange={setStatus} /><Seg id="ur" options={URGENCIES} value={urgency} onChange={setUrgency} /></div>
      {q.isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40" />)}</div>
        : q.data?.length === 0 ? <Empty icon={Siren} title="No requests match" body="Try another filter, or post a new emergency request." />
        : (
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {q.data?.map((r) => (
                <motion.div key={r.id} variants={item} layout exit={{ opacity: 0, scale: 0.9 }}>
                  <Link to={`/requests/${r.id}`} className={`glass block h-full rounded-2xl p-5 transition hover:-translate-y-1 ${r.urgency === 'Critical' && r.status === 'Open' ? 'pulse-ring border-red-500/40' : ''}`}>
                    <div className="flex items-start gap-3">
                      <GroupChip group={r.blood_group} size="lg" layoutId={`chip-${r.id}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap gap-1.5"><UrgencyBadge urgency={r.urgency} /><StatusPill status={r.status} /></div>
                        <div className="mt-2 truncate font-bold">{r.hospital}</div>
                        <div className="text-sm text-mute">{r.units} unit{r.units > 1 ? 's' : ''} needed</div>
                      </div>
                    </div>
                    {r.note && <p className="mt-3 line-clamp-2 text-sm text-mute">{r.note}</p>}
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
                      <span className="flex items-center gap-1"><MapPin size={12} />{r.area}, {r.city}</span>
                      <span className="flex items-center gap-1"><Clock size={12} />{timeAgo(r.created_at)}</span>
                      <span className="flex items-center gap-1"><Users size={12} />{r.accepted_count} accepted</span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
    </div>
  );
}
