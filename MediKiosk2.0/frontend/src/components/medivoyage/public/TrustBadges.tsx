import {
  ShieldCheck,
  Scale,
  HeartPulse,
  Lock,
  Award,
} from 'lucide-react';

export function TrustBadges() {
  const badges = [
    {
      icon: Award,
      badgeText: 'JCI & NABH',
      title: 'Accredited Hospitals Only',
      description: 'Every listed surgical center is certified by Joint Commission International (JCI) or NABH International, with verified infection control rates.',
      cardStyle: 'bg-white border-zinc-200 hover:border-zinc-950',
      iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      icon: Lock,
      badgeText: 'Zero-PHI Vault',
      title: 'Encrypted Records Storage',
      description: 'Medical history, imaging, and lab files are cryptographically protected. Shared strictly with your explicit consent only to assigned surgical chiefs.',
      cardStyle: 'bg-white border-zinc-200 hover:border-zinc-950',
      iconBg: 'bg-zinc-950 text-white border-zinc-900',
    },
    {
      icon: Scale,
      badgeText: 'Escrow Backed',
      title: 'Fair Price Guarantee',
      description: 'Normalized line-item quotes with dual-currency breakdown. Funds are held in neutral escrow until milestones are achieved without hidden surcharges.',
      cardStyle: 'bg-white border-zinc-200 hover:border-zinc-950',
      iconBg: 'bg-zinc-100 text-zinc-950 border-zinc-200',
    },
    {
      icon: HeartPulse,
      badgeText: 'Clinical Veto',
      title: 'CardioVision Safety First',
      description: 'Integrated with MediKiosk CardioVision & NEWS2 protocols. High-risk cardiovascular cases receive clinical escalation overriding commercial routing.',
      cardStyle: 'bg-white border-zinc-200 hover:border-zinc-950',
      iconBg: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  ];

  return (
    <section className="py-12 bg-white border-y border-zinc-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 border border-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-900 mb-2.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>International Clinical Standards & Safety</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
            Why Discerning Patients Choose MediVoyage
          </h2>
          <p className="mt-2 text-sm text-zinc-600">
            We operate as an objective clinical coordination portal, not a commission-driven travel agent. Your medical outcome is our only priority.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className={`rounded-2xl border p-5 ${b.cardStyle} shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${b.iconBg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-zinc-200 bg-zinc-50 text-zinc-800">
                      {b.badgeText}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 mb-1.5">{b.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{b.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
