import { motion } from 'framer-motion';
import { Phone, MessageCircle, MapPin, Award } from 'lucide-react';
import { GroupChip, ScoreRing, EligibilityRing, Pill, item } from './ui.jsx';

export default function DonorCard({ donor, children, showContact = true }) {
  const m = donor.match;
  return (
    <motion.div variants={item} layout whileHover={{ y: -3 }} className="glass flex flex-col gap-3 rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <GroupChip group={donor.blood_group} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{donor.name}</div>
          <div className="flex items-center gap-1 text-xs text-mute"><MapPin size={12} className="shrink-0" /><span className="truncate">{donor.area ? `${donor.area}, ` : ''}{donor.city}</span></div>
          <div className="mt-1 flex flex-wrap gap-1">
            {donor.badges?.slice(-1).map((b) => <Pill key={b.id} className="border-amber-400/40 bg-amber-400/10 text-amber-300"><Award size={10} />{b.label}</Pill>)}
            {m && <Pill className={m.exact ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-sky-500/40 bg-sky-500/10 text-sky-300'}>{m.exact ? 'Exact match' : 'Compatible'}</Pill>}
          </div>
        </div>
        {m ? <ScoreRing score={m.score} /> : <EligibilityRing days={donor.days_until_eligible} />}
      </div>
      {m && <ul className="space-y-0.5 text-xs text-mute">{m.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>}
      {showContact && (
        <div className="flex gap-2">
          {donor.whatsapp && <a href={donor.whatsapp} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-2 text-xs font-bold text-white hover:brightness-110"><MessageCircle size={14} />WhatsApp</a>}
          <a href={`tel:${donor.phone}`} className="glass flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold hover:border-blood/50"><Phone size={14} />Call</a>
        </div>
      )}
      {children}
    </motion.div>
  );
}
