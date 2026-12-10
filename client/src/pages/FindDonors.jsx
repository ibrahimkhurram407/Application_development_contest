import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchX, Info } from 'lucide-react';
import { api, qs, BLOOD_GROUPS } from '../lib/api.js';
import { Search as SearchIcon } from 'lucide-react';
import { PageHeader, Card, GroupChip, Skeleton, Empty, Field, stagger, useDebounced } from '../components/ui.jsx';
import { CompatWeb } from '../components/viz.jsx';
import DonorCard from '../components/DonorCard.jsx';

export default function FindDonors() {
  const [group, setGroup] = useState('A+');
  const [city, setCity] = useState('Lahore');
  const [area, setArea] = useState('');
  const [text, setText] = useState(''); const name = useDebounced(text);
  const meta = useQuery({ queryKey: ['meta'], queryFn: () => api('/meta'), staleTime: Infinity });
  const q = useQuery({ queryKey: ['search', group, city, area, name], queryFn: () => api(`/search${qs({ bloodGroup: group, city, area, q: name })}`), enabled: !!group });
  const areas = Object.keys(meta.data?.locations?.[city]?.areas || {});

  return (
    <div>
      <PageHeader title="Find compatible donors" subtitle="Pick the patient's blood group. Lifeline finds every donor group that can safely give, then ranks available donors by smart match score." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="space-y-5 lg:col-span-2 lg:self-start lg:sticky lg:top-24">
          <Field label="Patient blood group">
            <div className="grid grid-cols-4 gap-2">{BLOOD_GROUPS.map((g) => <GroupChip key={g} group={g} active={g === group} onClick={() => setGroup(g)} />)}</div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><select className="input" value={city} onChange={(e) => { setCity(e.target.value); setArea(''); }}><option value="">Any city</option>{(meta.data?.cities || []).map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Area"><select className="input" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Whole city</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></Field>
          </div>
          <Field label="Donor name, phone or area (optional)">
            <div className="relative"><SearchIcon size={16} className="absolute left-3 top-3 text-mute" /><input className="input pl-9" placeholder="e.g. Ali, 0300…, Gulberg" value={text} onChange={(e) => setText(e.target.value)} /></div>
          </Field>
          <CompatWeb recipient={group} onPick={setGroup} />
          <div className="flex gap-2 rounded-xl bg-blood/10 p-3 text-xs text-mute"><Info size={14} className="shrink-0 text-blood-soft" />
            <span><b className="text-ink">{group}</b> patients can receive from <b className="text-ink">{q.data?.compatibleGroups?.join(', ') || '…'}</b>. O- is the universal donor; AB+ the universal recipient. Donors must be available and 90+ days since their last donation.</span>
          </div>
        </Card>

        <div className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Ranked donors</h2>
            <AnimatePresence mode="wait"><motion.span key={q.data?.results?.length} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-sm text-mute">{q.data ? `${q.data.results.length} found` : ''}</motion.span></AnimatePresence>
          </div>
          {q.isLoading ? <div className="grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40" />)}</div>
            : q.data?.results.length === 0 ? <Empty icon={SearchX} title="No eligible donors found" body="Try 'Any city', or another area. Donors who gave blood in the last 90 days are hidden." />
            : (
              <motion.div key={group + city + area} variants={stagger} initial="hidden" animate="show" className="grid gap-3 md:grid-cols-2">
                {q.data?.results.map((d) => <DonorCard key={d.id} donor={d} />)}
              </motion.div>
            )}
        </div>
      </div>
    </div>
  );
}
