import { useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Printer,
  Building2,
  Sparkles,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { usePatient } from './PatientContext';
import { useCurrency } from '../../../context/CurrencyContext';

export function BookingPage() {
  const { booking, updateBookingAddons, confirmBookingDeposit, activeCase, profile } = usePatient();
  const { formatPrice } = useCurrency();

  const [isProcessing, setIsProcessing] = useState(false);

  const toggleAddon = (addonId: string) => {
    const updated = booking.addons.map((addon) =>
      addon.id === addonId ? { ...addon, included: !addon.included } : addon
    );
    updateBookingAddons(updated);
  };

  const handlePayDeposit = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      confirmBookingDeposit();
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-zinc-950 text-white">
              <CreditCard className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Escrow Protection
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Treatment Booking & Escrow Deposit
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Your funds are held securely in a licensed medical escrow account. The deposit is only
            released to the hospital upon verified admission and stage progression.
          </p>
        </div>

        {booking.isPaid && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold shadow-2xs transition"
          >
            <Printer className="h-4 w-4" />
            <span>Print Official Receipt</span>
          </button>
        )}
      </div>

      {/* Main Booking Summary & Addons Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Package & Concierge Add-ons */}
        <div className="lg:col-span-2 space-y-6">
          {/* Selected Hospital Package Summary */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6" aria-labelledby="package-summary-heading">
            <h2 id="package-summary-heading" className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-zinc-950" />
              <span>Selected Treatment Package</span>
            </h2>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{booking.hospitalName}</h3>
                  <p className="text-slate-600 font-medium">{booking.treatmentTitle}</p>
                </div>
                <span className="text-base font-black text-slate-900">
                  {formatPrice(booking.baseCostUsd)}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-4 text-slate-500 text-[11px]">
                <span>Lead Surgeon: <strong>{booking.doctorName}</strong></span>
                <span>•</span>
                <span>Target Admission: <strong>{booking.admissionDate}</strong></span>
                <span>•</span>
                <span>Case ID: <strong>{activeCase.id}</strong></span>
              </div>
            </div>
          </section>

          {/* Concierge & Cross-Border Add-ons */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6" aria-labelledby="concierge-addons-heading">
            <h2 id="concierge-addons-heading" className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-600" />
              <span>Concierge & Travel Recovery Add-ons</span>
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Enhance your international clinical corridor with verified logistics and personal assistance.
            </p>

            <div className="space-y-3">
              {booking.addons.map((addon) => (
                <div
                  key={addon.id}
                  onClick={() => toggleAddon(addon.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition flex items-start justify-between gap-3 ${
                    addon.included
                      ? 'border-emerald-500 bg-emerald-50/40 shadow-2xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={addon.included}
                      onChange={() => {}} // handled by parent div click
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="space-y-0.5">
                      <span className="font-bold text-xs text-slate-900 block">{addon.title}</span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{addon.description}</p>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-slate-900 shrink-0">
                    +{formatPrice(addon.costUsd)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Col: Escrow Deposit Breakdown & Payment Action */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Payment Summary
              </span>
              <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                {booking.isPaid ? 'Deposit Funded' : 'Awaiting Deposit'}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Base Clinical Package:</span>
                <span className="font-medium text-slate-900">{formatPrice(booking.baseCostUsd)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Selected Add-ons:</span>
                <span className="font-medium text-slate-900">
                  {formatPrice(booking.totalCostUsd - booking.baseCostUsd)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
                <span>Total Package Cost:</span>
                <span>{formatPrice(booking.totalCostUsd)}</span>
              </div>
            </div>

            {/* Escrow Deposit Due Now Box */}
            <div className="p-4 bg-zinc-950 text-white rounded-2xl border border-zinc-900 text-center space-y-1">
              <span className="text-[11px] text-zinc-400 font-bold uppercase tracking-wider block">
                Refundable Escrow Deposit (20%)
              </span>
              <div className="text-3xl font-black text-white">
                {formatPrice(booking.escrowDepositUsd)}
              </div>
              <p className="text-[10px] text-zinc-400 leading-tight pt-1">
                Remaining {formatPrice(booking.totalCostUsd - booking.escrowDepositUsd)} payable upon hospital admission.
              </p>
            </div>

            {/* Fiduciary Safeguards */}
            <div className="space-y-2 text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>MediVoyage Escrow Guarantee</span>
              </div>
              <ul className="space-y-1 list-disc list-inside text-slate-500">
                <li>100% refundable if visa is denied</li>
                <li>Clinical veto triggers immediate full refund</li>
                <li>Funds locked until hospital admission</li>
              </ul>
            </div>

            {/* Payment Button / Status */}
            {booking.isPaid ? (
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-emerald-800 font-bold text-xs">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Escrow Deposit Confirmed</span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  Txn: {booking.escrowTransactionId}
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={handlePayDeposit}
                className="w-full py-3 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white min-h-[48px] font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
              >
                <Lock className="h-4 w-4 text-zinc-300" />
                <span>
                  {isProcessing
                    ? 'Securing Escrow Vault...'
                    : `Authorize ${formatPrice(booking.escrowDepositUsd)} Escrow`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Official Booking Confirmation Receipt Slip (Always printable) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-6 printable-receipt" aria-labelledby="receipt-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg text-slate-900">
                Medi<span className="text-zinc-600">Voyage</span>
              </span>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Official Fiduciary Receipt
              </span>
            </div>
            <h2 id="receipt-heading" className="text-xs text-slate-400 mt-1">
              Case Ref: {activeCase.id} · Escrow ID: {booking.escrowTransactionId}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <QRCodeSVG value={`https://medivoyage.org/verify/${booking.escrowTransactionId}`} size={64} />
            <div className="text-[10px] text-slate-400 leading-tight">
              <span>Scan to verify escrow</span>
              <br />
              <span>on secure blockchain ledger</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block">Patient Name:</span>
            <strong className="text-slate-900 font-bold">{profile.name}</strong>
            <span className="text-slate-500 block text-[11px]">{profile.country} · Passport: {profile.passportNumber}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Treating Medical Center:</span>
            <strong className="text-slate-900 font-bold">{booking.hospitalName}</strong>
            <span className="text-slate-500 block text-[11px]">Supervising: {booking.doctorName}</span>
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex justify-between font-bold text-slate-800">
            <span>Escrow Deposit Authorized:</span>
            <span className="text-emerald-700">{formatPrice(booking.escrowDepositUsd)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Escrow Release Condition:</span>
            <span>Verified Hospital Admission & Surgical Workup</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Scheduled Admission Date:</span>
            <span>{booking.admissionDate}</span>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 text-center">
          MediVoyage Fiduciary Services · Registered Cross-Border Health Trust · Zero-PHI Audit Passed
        </p>
      </section>
    </div>
  );
}
