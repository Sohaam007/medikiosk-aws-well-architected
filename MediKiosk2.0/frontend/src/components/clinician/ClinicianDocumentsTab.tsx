import React from 'react';
import { Download, Eye, FolderOpen, Search, X } from 'lucide-react';
import { ModernModal } from '../common';
import type { ProcessedDocument } from './clinicianTypes';

export interface ClinicianDocumentsTabProps {
  filteredDocuments: ProcessedDocument[];
  docSearchQuery: string;
  onSearchChange: (q: string) => void;
  activePreviewDoc: ProcessedDocument | null;
  onSelectPreviewDoc: (doc: ProcessedDocument | null) => void;
  onDownloadFHIRJSON: (doc: ProcessedDocument) => void;
}

export const ClinicianDocumentsTab: React.FC<ClinicianDocumentsTabProps> = ({
  filteredDocuments,
  docSearchQuery,
  onSearchChange,
  activePreviewDoc,
  onSelectPreviewDoc,
  onDownloadFHIRJSON,
}) => {
  const renderEntityTag = (
    ent: ProcessedDocument['extracted_entities'][number],
    idx: number
  ) => (
    <span
      key={idx}
      className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${
        ent.category === 'ayush'
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : ent.category === 'medication'
          ? 'bg-zinc-100 text-zinc-900 border-zinc-300'
          : 'bg-white text-zinc-700 border-zinc-200'
      }`}
    >
      {ent.name}
    </span>
  );

  return (
    <div className="space-y-5">
      {/* Top Banner and Search Bar */}
      <div className="bg-white border border-zinc-200 border-l-4 border-l-indigo-500 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-950 flex items-center gap-2 flex-wrap">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Processed Prescription &amp; Diagnostic Scans</span>
            <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full tabular-nums">
              98.4% Average OCR Accuracy
            </span>
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            AI Vision OCR Engine with FHIR R4-shaped entity normalization (SNOMED-CT, RxNorm, NAMASTE Ayush)
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search
            className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search processed documents"
            placeholder="Search patient, medication, formulation..."
            value={docSearchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[40px] pl-9 pr-8 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900 transition-colors"
          />
          {docSearchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear document search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-label="Processed OCR Documents Table"
          className="hidden md:block overflow-x-auto"
        >
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">
              Processed prescription and diagnostic OCR documents with normalized clinical entities
            </caption>
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th scope="col" className="py-3 px-4">Patient Name &amp; Token</th>
                <th scope="col" className="py-3 px-4">Document Type</th>
                <th scope="col" className="py-3 px-4">Scanned Timestamp</th>
                <th scope="col" className="py-3 px-4">Extracted Entities (RxNorm / Ayush)</th>
                <th scope="col" className="py-3 px-4">Confidence</th>
                <th scope="col" className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80">
              {filteredDocuments.map((doc) => (
                <tr key={doc.id} className="hover:bg-zinc-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-zinc-950">
                    <p className="text-xs font-semibold">{doc.patient_name}</p>
                    <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                      Token #{doc.token_number}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-medium text-zinc-900 block text-xs">
                      {doc.document_type}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">ID: {doc.id}</span>
                  </td>

                  <td className="py-3.5 px-4 text-zinc-600 text-xs">{doc.scanned_timestamp}</td>

                  <td className="py-3.5 px-4 max-w-md">
                    <div className="flex flex-wrap gap-1.5">
                      {doc.extracted_entities.map((ent, idx) => renderEntityTag(ent, idx))}
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-950 text-xs tabular-nums font-mono">
                        {doc.confidence_score}%
                      </span>
                      <div className="w-16 bg-zinc-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full rounded-full"
                          style={{ width: `${doc.confidence_score}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectPreviewDoc(doc)}
                        className="min-h-[34px] bg-white hover:bg-zinc-100 text-zinc-800 px-3 py-1.5 rounded-xl font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-colors border border-zinc-200 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                        <span>View Document</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadFHIRJSON(doc)}
                        className="min-h-[34px] bg-[#09090B] hover:bg-zinc-800 text-white px-3 py-1.5 rounded-xl font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>FHIR JSON</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack (< md) */}
        <div className="md:hidden divide-y divide-zinc-200">
          {filteredDocuments.map((doc) => (
            <div key={doc.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-950">{doc.document_type}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {doc.patient_name} · <span className="font-mono">#{doc.token_number}</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{doc.scanned_timestamp}</p>
                </div>
                <span className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded tabular-nums">
                  {doc.confidence_score}%
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {doc.extracted_entities.map((ent, idx) => renderEntityTag(ent, idx))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectPreviewDoc(doc)}
                  className="flex-1 min-h-[38px] bg-white border border-zinc-200 text-zinc-800 px-3 py-1.5 rounded-xl font-medium text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDownloadFHIRJSON(doc)}
                  className="flex-1 min-h-[38px] bg-[#09090B] text-white px-3 py-1.5 rounded-xl font-medium text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>FHIR JSON</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* View Document Preview Modal */}
      <ModernModal
        isOpen={Boolean(activePreviewDoc)}
        onClose={() => onSelectPreviewDoc(null)}
        variant="neutral"
        maxWidth="4xl"
        title={activePreviewDoc?.document_type}
        subtitle={
          activePreviewDoc
            ? `Patient: ${activePreviewDoc.patient_name} · Token #${activePreviewDoc.token_number} · ${activePreviewDoc.scanned_timestamp}`
            : undefined
        }
        icon={
          <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#09090B] text-white px-2 py-0.5 rounded">
            OCR
          </span>
        }
        footer={
          activePreviewDoc && (
            <div className="flex items-center justify-end gap-3 w-full">
              <button
                type="button"
                onClick={() => onSelectPreviewDoc(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-semibold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownloadFHIRJSON(activePreviewDoc);
                  onSelectPreviewDoc(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#09090B] hover:bg-zinc-800 flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download FHIR JSON
              </button>
            </div>
          )
        }
      >
        {activePreviewDoc && (
          <div className="space-y-5 text-left">
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
              <h4 className="text-xs font-semibold text-zinc-950 uppercase tracking-wide mb-1">
                Document Clinical Summary
              </h4>
              <p className="text-xs text-zinc-700 leading-relaxed">{activePreviewDoc.summary}</p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-zinc-950 uppercase tracking-wide mb-2.5">
                Normalized FHIR R4-Shaped Extracted Entities
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activePreviewDoc.extracted_entities.map((ent, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-zinc-200 bg-white flex items-start justify-between gap-2"
                  >
                    <div>
                      <span
                        className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          ent.category === 'ayush'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : ent.category === 'medication'
                            ? 'bg-zinc-100 text-zinc-900 border border-zinc-200'
                            : 'bg-zinc-50 text-zinc-700 border border-zinc-200'
                        }`}
                      >
                        {ent.category}
                      </span>
                      <p className="text-xs font-semibold text-zinc-950 mt-1">{ent.name}</p>
                      {ent.code && (
                        <p className="text-[10px] font-mono text-zinc-500 mt-0.5">{ent.code}</p>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 tabular-nums">
                      {ent.confidence}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-zinc-950 uppercase tracking-wide mb-2">
                Raw OCR Camera Text Capture
              </h4>
              <pre className="p-4 bg-[#09090B] text-zinc-200 rounded-xl text-xs font-mono whitespace-pre-wrap leading-relaxed border border-zinc-800">
                {activePreviewDoc.raw_ocr_snippet}
              </pre>
            </div>
          </div>
        )}
      </ModernModal>
    </div>
  );
};
