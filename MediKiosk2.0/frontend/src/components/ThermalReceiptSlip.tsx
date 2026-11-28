import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { StandingOrderResponse } from '../client/types.gen';

export interface ThermalReceiptSlipProps {
  tokenNumber: string;
  patientName?: string;
  department?: string;
  chamberRoom?: string;
  doctorName?: string;
  triagePriority?: string;
  news2Score?: number;
  vitalsSummary?: string;
  wayfindingDirections?: string;
  timestamp?: string;
  standingOrders?: StandingOrderResponse | null;
  porterTicketId?: string | null;
  caregiverPassId?: string | null;
  allocatedResourceId?: string | null;
}

export const ThermalReceiptSlip: React.FC<ThermalReceiptSlipProps> = ({
  tokenNumber,
  patientName = 'PATIENT ENCOUNTER',
  department = 'General OPD',
  chamberRoom = 'OPD Chamber 102',
  doctorName = 'Attending Consultant',
  triagePriority = 'NORMAL',
  news2Score = 0,
  vitalsSummary,
  wayfindingDirections = 'Follow Green Floor Line to Chamber 102',
  timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
  standingOrders,
  porterTicketId,
  caregiverPassId,
  allocatedResourceId,
}) => {
  const qrVerificationPayload = JSON.stringify({
    token: tokenNumber,
    dept: department,
    room: chamberRoom,
    ts: timestamp,
    priority: triagePriority,
    news2: news2Score,
    vitals: vitalsSummary || 'N/A',
    porter: porterTicketId || undefined,
    cg_pass: caregiverPassId || undefined,
    labs: standingOrders?.orders?.map((o) => o.code) || undefined,
    resource: allocatedResourceId || undefined,
    verifier: 'MEDIKIOSK-NHA-HIP-V1',
  });

  return (
    <>
      <style>{`
        @media print {
          /* Hide all app chrome, headers, footers, and modals */
          body * {
            visibility: hidden !important;
          }
          /* Show strictly the 80mm thermal receipt */
          #thermal-receipt-slip,
          #thermal-receipt-slip * {
            visibility: visible !important;
          }
          #thermal-receipt-slip {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 76mm !important;
            max-width: 80mm !important;
            margin: 0 !important;
            padding: 2mm 3mm !important;
            color: #000000 !important;
            background: #FFFFFF !important;
            font-family: 'Courier New', Courier, monospace !important;
            font-size: 11px !important;
            line-height: 1.25 !important;
            border: none !important;
            box-shadow: none !important;
          }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      `}</style>

      <div
        id="thermal-receipt-slip"
        className="w-full max-w-[80mm] mx-auto p-4 sm:p-5 bg-white text-[#0A0D14] border-2 border-dashed border-slate-400 rounded-2xl font-mono text-xs space-y-2.5 select-all shadow-xs print:p-0 print:border-none"
      >
        {/* Hospital Header */}
        <div className="text-center border-b-2 border-[#0A0D14] pb-2 space-y-0.5">
          <div className="font-black text-sm uppercase tracking-wider">
            AIIMS / MEDIKIOSK HOSPITAL OS
          </div>
          <div className="text-[10px] font-semibold">National Health Authority ABDM Partner</div>
          <div className="text-[9px] text-slate-700">DPDP Act 2023 Digital Clinical Intake</div>
        </div>

        {/* Token Badge */}
        <div className="text-center py-2 border-b-2 border-[#0A0D14]">
          <div className="text-[10px] uppercase font-bold tracking-widest">QUEUE TOKEN NUMBER</div>
          <div className="text-3xl font-black tracking-tight">{tokenNumber}</div>
          <div className="text-[10px] font-bold mt-0.5 uppercase">
            PRIORITY: <span className="font-black underline">{triagePriority}</span>
            {news2Score > 0 && ` | NEWS2: ${news2Score}`}
          </div>
        </div>

        {/* Details Grid */}
        <div className="space-y-1.5 py-1 border-b-2 border-[#0A0D14] text-[10px] text-left">
          <div className="flex justify-between gap-2">
            <span className="font-bold shrink-0">PATIENT:</span>
            <span className="text-right break-words">{patientName}</span>
          </div>
          {vitalsSummary && (
            <div className="flex justify-between gap-2">
              <span className="font-bold shrink-0">VITALS:</span>
              <span className="font-medium text-[9px] text-right break-words">{vitalsSummary}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="font-bold shrink-0">DEPARTMENT:</span>
            <span className="text-right break-words">{department}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-bold shrink-0">DOCTOR:</span>
            <span className="text-right break-words">{doctorName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-bold shrink-0">ROOM / CHAMBER:</span>
            <span className="font-black text-right break-words">{chamberRoom}</span>
          </div>
          {allocatedResourceId && (
            <div className="flex justify-between gap-2">
              <span className="font-bold shrink-0">ALLOCATED BAY:</span>
              <span className="font-black text-right">{allocatedResourceId}</span>
            </div>
          )}
          {porterTicketId && (
            <div className="flex justify-between gap-2">
              <span className="font-bold shrink-0">WHEELCHAIR TICKET:</span>
              <span className="font-black text-right">{porterTicketId}</span>
            </div>
          )}
          {caregiverPassId && (
            <div className="flex justify-between gap-2">
              <span className="font-bold shrink-0">COMPANION PASS:</span>
              <span className="font-black text-right">{caregiverPassId}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="font-bold shrink-0">ISSUED AT:</span>
            <span className="text-right">{timestamp}</span>
          </div>
        </div>

        {/* Pre-Consultation Standing Orders Diagnostic Stops */}
        {standingOrders && standingOrders.orders && standingOrders.orders.length > 0 && (
          <div className="py-1 border-b-2 border-[#0A0D14] space-y-1 text-[10px] text-left">
            <div className="font-black uppercase tracking-tight">
              *** PRE-CONSULTATION LABS (CSO) ***
            </div>
            {standingOrders.orders.map((lab) => (
              <div key={lab.code} className="leading-tight">
                <span className="font-bold">
                  [{lab.urgency}] {lab.code}:
                </span>{' '}
                {lab.name_en}
                <div className="text-[9px] text-slate-800 font-bold pl-2">
                  📍 Bay: {lab.bay_room}
                </div>
              </div>
            ))}
            {standingOrders.estimated_time_saved_minutes > 0 && (
              <div className="text-[9px] font-bold text-slate-800 pt-0.5">
                ⏱️ Est. Consultation Time Saved: {standingOrders.estimated_time_saved_minutes} min
              </div>
            )}
            {standingOrders.requires_fasting && (
              <div className="text-[9px] font-black underline">
                * FASTING SAMPLE REQUIRED PRIOR TO INTAKE *
              </div>
            )}
          </div>
        )}

        {/* Bilingual Wayfinding Instructions */}
        <div className="py-1 border-b-2 border-[#0A0D14] space-y-1 text-left">
          <div className="font-bold text-[10px] uppercase">WAYFINDING ROUTE / मार्ग निर्देश:</div>
          <div className="text-[10px] leading-tight font-semibold">{wayfindingDirections}</div>
          <div className="text-[9px] text-slate-800">
            कृपया फर्श पर रंगीन रेखा का अनुसरण करें या सहायता डेस्क से संपर्क करें।
          </div>
        </div>

        {/* QR Verification Code */}
        <div className="flex flex-col items-center justify-center py-2 space-y-1">
          <QRCodeSVG value={qrVerificationPayload} size={88} level="M" />
          <div className="text-[8px] uppercase tracking-wider text-slate-700 font-bold">
            Scan to Verify on Clinician Terminal
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[8px] text-slate-700 pt-1 border-t border-dotted border-[#0A0D14]">
          <div>Automated Hospital Intake · 30-Day DPDP Retention</div>
          <div>Keep this slip until consultation is complete.</div>
        </div>
      </div>
    </>
  );
};

export default ThermalReceiptSlip;
