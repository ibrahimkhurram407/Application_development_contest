import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, timeAgo } from '../lib/api.js';

/** Emergency-board style ticker of open requests, like a hospital departures board. */
export default function Ticker() {
  const q = useQuery({ queryKey: ['requests', { status: 'Open' }], queryFn: () => api('/requests?status=Open') });
  const items = q.data || [];
  if (!items.length) return null;
  const row = items.map((r) => (
    <Link key={r.id} to={`/requests/${r.id}`} className="flex shrink-0 items-center gap-2 px-5 hover:text-ink">
      <span className={`h-1.5 w-1.5 rounded-full ${r.urgency === 'Critical' ? 'animate-pulse bg-red-500' : r.urgency === 'High' ? 'bg-amber-400' : 'bg-slate-400'}`} />
      <b className="num text-ink">{r.blood_group}</b><span>×{r.units}</span><span className="uppercase">{r.hospital}</span><span className="opacity-60">{timeAgo(r.created_at)}</span>
    </Link>
  ));
  return (
    <div className="num flex overflow-hidden border-b border-line text-[11px] tracking-wide text-mute">
      <div className="z-10 flex shrink-0 items-center gap-1.5 bg-blood px-3 py-1.5 font-bold text-white">LIVE</div>
      <div className="relative flex-1 overflow-hidden py-1.5">
        <div className="marquee flex w-max">{row}{row}</div>
      </div>
    </div>
  );
}
