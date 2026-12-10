import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api.js';
import { PageHeader } from '../components/ui.jsx';
import MapView from '../components/MapView.jsx';

export default function MapPage() {
  const [show, setShow] = useState('both');
  const reqs = useQuery({ queryKey: ['requests', { active: true }], queryFn: async () => (await api('/requests')).filter((r) => r.status === 'Open' || r.status === 'Donor Found') });
  const donors = useQuery({ queryKey: ['donors', { map: true }], queryFn: () => api('/donors?available=true') });
  return (
    <div>
      <PageHeader title="Live map" subtitle="Active emergencies (pulsing red) and available donors (blood-group pins). Updates live.">
        <div className="glass flex rounded-xl p-1 text-xs font-semibold">
          {['both', 'requests', 'donors'].map((k) => <button key={k} onClick={() => setShow(k)} className={`rounded-lg px-3 py-1.5 capitalize ${show === k ? 'bg-blood text-white' : 'text-mute'}`}>{k}</button>)}
        </div>
      </PageHeader>
      <MapView height="calc(100vh - 220px)" requests={show !== 'donors' ? reqs.data || [] : []} donors={show !== 'requests' ? (donors.data || []).filter((d) => d.eligible) : []} />
      <div className="mt-3 flex gap-4 text-xs text-mute">
        <span className="flex items-center gap-1.5"><span className="pin pin-req h-3 w-3" />{reqs.data?.length ?? 0} active requests</span>
        <span className="flex items-center gap-1.5"><span className="pin pin-donor h-3 w-3" />{donors.data?.filter((d) => d.eligible).length ?? 0} donors ready</span>
      </div>
    </div>
  );
}
