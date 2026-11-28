import { useState } from 'react';
import { Clock, TrendingDown, ShieldCheck, Sparkles } from 'lucide-react';
import { useCurrency } from '../../../context/CurrencyContext';
import { SEED_TREATMENTS } from '../../../data/medivoyage/seedData';

export function CostComparisonTable() {
  const { formatPrice, currency, openQuoteModal } = useCurrency();
  const [selectedTxId, setSelectedTxId] = useState(SEED_TREATMENTS[0].treatmentId);

  const activeTreatment = SEED_TREATMENTS.find((t) => t.treatmentId === selectedTxId) ?? SEED_TREATMENTS[0];
  const usCost = activeTreatment.costComparison.find((c) => c.country === 'United States')?.costUsd ?? 100000;

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white shadow-2xs overflow-hidden">
      {/* Top Selector Ribbon */}
      <div className="bg-zinc-950 border-b border-zinc-800 text-white p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Interactive Benchmark Tool
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-white">
              Global Cost Comparison by Procedure ({currency})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-300">Choose Treatment:</span>
            <select
              value={selectedTxId}
              onChange={(e) => setSelectedTxId(e.target.value)}
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-white shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-white/30"
              aria-label="Select treatment for cost comparison"
            >
              {SEED_TREATMENTS.map((t) => (
                <option key={t.treatmentId} value={t.treatmentId}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
            <tr>
              <th className="py-3.5 px-4 sm:px-6">Destination Country</th>
              <th className="py-3.5 px-4">Average Cost ({currency})</th>
              <th className="py-3.5 px-4">Patient Savings</th>
              <th className="py-3.5 px-4">Typical Waiting Time</th>
              <th className="py-3.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {activeTreatment.costComparison.map((row) => {
              const isUs = row.country === 'United States';
              const savingsUsd = usCost - row.costUsd;

              return (
                <tr
                  key={row.country}
                  className={`transition ${
                    isUs ? 'bg-zinc-50 font-medium' : 'hover:bg-zinc-50/70'
                  }`}
                >
                  <td className="py-4 px-4 sm:px-6">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl sm:text-2xl">{row.flag}</span>
                      <div>
                        <div className="font-bold text-zinc-950">{row.country}</div>
                        <div className="text-[11px] text-zinc-500">
                          {isUs ? 'Baseline comparison' : 'JCI / NABH accredited centers'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-extrabold text-zinc-950 text-base">
                      {formatPrice(row.costUsd)}
                    </div>
                    {!isUs && (
                      <div className="text-[11px] text-zinc-400">
                        All-inclusive bundle
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    {isUs ? (
                      <span className="text-zinc-400 font-medium">—</span>
                    ) : (
                      <div className="flex flex-col">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-xs bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 w-max">
                          <TrendingDown className="h-3 w-3" /> Save {row.savingsVsUsPct}%
                        </span>
                        <span className="text-[11px] text-zinc-500 mt-0.5">
                          Save ~{formatPrice(savingsUsd)}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1.5 text-zinc-700">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" />
                      <span>{row.waitingDays} days</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 block">
                      {row.waitingDays <= 7 ? 'Immediate scheduling' : 'Elective queue'}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    {isUs ? (
                      <span className="text-xs text-zinc-400 italic">Domestic</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          openQuoteModal({
                            treatment: activeTreatment.title,
                            destination: row.country,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3 text-emerald-400" />
                        <span>Get Quote</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Notes */}
      <div className="bg-zinc-50 p-4 border-t border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-500">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>
            Costs include surgeon fees, hospital stay, pre-op diagnostics, and standard post-op care.
          </span>
        </div>
        <div className="text-[11px] text-zinc-400">
          Source: JCI/NABH international patient rate benchmarks (2026).
        </div>
      </div>
    </div>
  );
}
