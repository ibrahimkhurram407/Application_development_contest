import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, Phone, MapPin, Clock, CheckCircle2, XCircle, Ban, PartyPopper, HeartHandshake } from 'lucide-react';
import { api, timeAgo } from '../lib/api.js';
import { useApp, ownsRequest } from '../lib/store.jsx';
import { Card, Button, UrgencyBadge, StatusPill, StatusStepper, GroupChip, Skeleton, Empty, stagger } from '../components/ui.jsx';
import DonorCard from '../components/DonorCard.jsx';

const MapView = lazy(() => import('../components/MapView.jsx'));

function Burst() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        return <motion.span key={i} className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full" style={{ background: i % 2 ? '#10B981' : '#E11D48' }}
          initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * 160, y: Math.sin(a) * 90, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />;
      })}
    </div>
  );
}

export default function RequestDetail() {
  const { id } = useParams(); const qc = useQueryClient(); const { user, role, toast, donorId } = useApp();
  const [burst, setBurst] = useState(0);
  const q = useQuery({ queryKey: ['request', id], queryFn: () => api(`/requests/${id}`) });
  const onErr = (e) => toast({ kind: 'error', title: e.message });
  const status = useMutation({
    mutationFn: (s) => api(`/requests/${id}/status`, { method: 'PATCH', body: { status: s } }),
    onSuccess: (r) => { qc.invalidateQueries(); if (r.status === 'Fulfilled') setBurst((b) => b + 1); }, onError: onErr,
  });
  const respond = useMutation({
    mutationFn: ({ donorId: d, response }) => api(`/requests/${id}/responses`, { method: 'POST', body: { donorId: d, response } }),
    onSuccess: (data, v) => {
      qc.invalidateQueries();
      if (data.unchanged) return toast({ title: 'Already recorded', body: 'This reply was already saved, so nothing changed.' });
      const moved = data.request.status !== q.data.status;
      toast({ kind: v.response === 'accepted' ? 'success' : 'info', title: v.response === 'accepted' ? 'Marked as coming to donate' : 'Marked as not available',
        body: moved ? `Request moved to ${data.request.status}` : v.response === 'accepted' ? 'The request already had a donor; this one is a backup.' : undefined });
    },
    onError: onErr,
  });

  if (q.isLoading) return <Skeleton className="h-96" />;
  if (q.error) return <Empty title="Request not found" action={<Link to="/requests"><Button variant="ghost">Back</Button></Link>} />;
  const r = q.data; const active = r.status === 'Open' || r.status === 'Donor Found';
  const me = r.matches.find((m) => m.id === donorId);
  const mine = ownsRequest(user, r);
  const myResponse = r.responses.find((x) => x.donor_id === donorId);
  const replyOf = Object.fromEntries(r.responses.map((x) => [x.donor_id, x.response]));

  return (
    <div className="space-y-6">
      <Link to="/requests" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ink"><ArrowLeft size={14} />All requests</Link>
      <Card className={`relative overflow-hidden ${r.urgency === 'Critical' && active ? 'pulse-ring' : ''}`}>
        <AnimatePresence>{burst > 0 && <Burst key={burst} />}</AnimatePresence>
        <div className="flex flex-wrap items-start gap-5">
          <GroupChip group={r.blood_group} size="lg" layoutId={`chip-${r.id}`} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2"><UrgencyBadge urgency={r.urgency} /><StatusPill status={r.status} /><span className="text-xs text-mute">Request #{r.id}</span></div>
            <h1 className="mt-2 text-2xl font-extrabold">{r.units} unit{r.units > 1 ? 's' : ''} of {r.blood_group} at {r.hospital}</h1>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
              <span className="flex items-center gap-1"><MapPin size={14} />{r.area}, {r.city}</span>
              <a href={`tel:${r.contact}`} className="flex items-center gap-1 hover:text-ink"><Phone size={14} />{r.contact}</a>
              <span className="flex items-center gap-1"><Clock size={14} />{timeAgo(r.created_at)}</span>
            </div>
            {r.note && <p className="mt-2 text-sm">{r.note}</p>}
            <div className="mt-2 text-xs text-mute">Compatible donor groups: <b className="text-ink">{r.compatible_groups.join(', ')}</b></div>
          </div>
        </div>
        <div className="mt-6"><StatusStepper status={r.status} /></div>
        {mine && active && (
          <div className="mt-5 flex flex-wrap gap-2">
            {r.status === 'Open' && <Button variant="ghost" onClick={() => status.mutate('Donor Found')} title="Use this if a donor was found outside Lifeline"><HeartHandshake size={16} />Mark donor found</Button>}
            {r.status === 'Donor Found' && <Button variant="ghost" onClick={() => status.mutate('Open')}>Reopen search</Button>}
            <Button variant="success" onClick={() => status.mutate('Fulfilled')}><PartyPopper size={16} />Mark fulfilled</Button>
            <Button variant="danger" onClick={() => status.mutate('Cancelled')}><Ban size={16} />Cancel</Button>
          </div>
        )}
      </Card>

      {role === 'donor' && active && (
        <Card className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">Can you help, {user.name.split(' ')[0]}?</h2>
            <p className="text-sm text-mute">
              {me ? <>You're a match ({me.blood_group} → {r.blood_group}, {me.match.km} km away, score {me.match.score}).{myResponse && <> You answered <b className="text-ink">{myResponse.response}</b>; you can change it.</>}</>
                : user.donor && !user.donor.eligible ? `You're not eligible right now${user.donor.days_until_eligible ? `: you can donate again in ${user.donor.days_until_eligible} days` : ' (marked unavailable)'}.`
                : `Your blood group (${user.donor?.blood_group}) can't be given to a ${r.blood_group} patient, or you're too far away.`}
            </p>
          </div>
          <div className="flex gap-2">
            <Button disabled={!me || respond.isPending || myResponse?.response === 'accepted'} onClick={() => respond.mutate({ donorId, response: 'accepted' })}><CheckCircle2 size={16} />{myResponse?.response === 'accepted' ? "You're coming" : 'I can donate'}</Button>
            <Button variant="ghost" disabled={!me || respond.isPending || myResponse?.response === 'declined'} onClick={() => respond.mutate({ donorId, response: 'declined' })}><XCircle size={16} />Can't make it</Button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-4 xl:col-span-3">
          <h2 className="font-bold">{active ? `Best matched donors (${r.matches.length})` : 'Matching closed'}</h2>
          {!active && (
            <Card className="text-sm text-mute">
              {r.status === 'Fulfilled'
                ? <>This request was fulfilled{r.accepted_count ? <> by <b className="text-ink">{r.responses.filter((x) => x.response === 'accepted').map((x) => x.name).join(', ')}</b></> : ''}. Donors who gave have their donation count and 90-day countdown updated automatically.</>
                : 'This request was cancelled, so no more donors are being matched.'}
            </Card>
          )}
          {active && r.matches.length === 0 && <Empty title="No eligible compatible donors yet" body="We will alert you live when someone responds." />}
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-3 md:grid-cols-2">
            {r.matches.slice(0, 10).map((d) => (
              <DonorCard key={d.id} donor={d}>
                {mine && (
                  <div className="space-y-1.5 border-t border-line pt-2">
                    <div className="text-[11px] text-mute">Called this donor? Record their answer:</div>
                    <div className="flex gap-2 text-xs">
                      <button disabled={replyOf[d.id] === 'accepted' || respond.isPending} onClick={() => respond.mutate({ donorId: d.id, response: 'accepted' })}
                        className={`flex-1 rounded-lg border py-1.5 font-semibold transition ${replyOf[d.id] === 'accepted' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300' : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'}`}>
                        {replyOf[d.id] === 'accepted' ? '✓ Coming to donate' : 'Coming'}
                      </button>
                      <button disabled={replyOf[d.id] === 'declined' || respond.isPending} onClick={() => respond.mutate({ donorId: d.id, response: 'declined' })}
                        className={`flex-1 rounded-lg border py-1.5 font-semibold transition ${replyOf[d.id] === 'declined' ? 'border-zinc-400 bg-zinc-500/20 text-zinc-200' : 'border-line text-mute hover:bg-panel'}`}>
                        {replyOf[d.id] === 'declined' ? '✕ Not available' : 'Not available'}
                      </button>
                    </div>
                  </div>
                )}
              </DonorCard>
            ))}
          </motion.div>
        </div>
        <div className="space-y-4 xl:col-span-2">
          <h2 className="font-bold">Donor responses ({r.responses.length})</h2>
          <Card className="space-y-3">
            {r.responses.length === 0 && <div className="text-sm text-mute">No responses yet.</div>}
            <AnimatePresence initial={false}>
              {r.responses.map((x) => (
                <motion.div key={x.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
                  {x.response === 'accepted' ? <CheckCircle2 className="text-emerald-400" size={20} /> : <XCircle className="text-zinc-500" size={20} />}
                  <div className="flex-1"><div className="text-sm font-semibold">{x.name} <span className="text-mute">({x.blood_group})</span></div><div className="text-xs text-mute">{x.response} · {timeAgo(x.created_at)}</div></div>
                  <a href={`tel:${x.phone}`} className="text-mute hover:text-ink"><Phone size={16} /></a>
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>
          <Suspense fallback={<Skeleton className="h-72" />}>
            <MapView requests={[r]} donors={r.matches.slice(0, 10)} focus={r} height={320} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
