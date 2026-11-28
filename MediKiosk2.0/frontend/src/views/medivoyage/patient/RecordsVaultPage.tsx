import { useState } from 'react';
import {
  FolderHeart,
  UploadCloud,
  Lock,
  Eye,
  Download,
  Check,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePatient } from './PatientContext';
import { ModernModal } from '../../../components/common';
import type { VaultDocument, DocumentType } from './patientMockData';

export function RecordsVaultPage() {
  const { vaultDocuments, addVaultDocument, toggleConsentRule } = usePatient();

  const [activeTab, setActiveTab] = useState<'all' | 'imaging_scan' | 'lab_report' | 'prescription' | 'discharge_summary'>('all');
  const [selectedDocForPreview, setSelectedDocForPreview] = useState<VaultDocument | null>(null);

  // File upload simulator state
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadCategory, setUploadCategory] = useState<DocumentType>('imaging_scan' as DocumentType);
  const [customTitle, setCustomTitle] = useState('');
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);

  // Filtered documents
  const filteredDocuments = vaultDocuments.filter((doc) => {
    if (activeTab === 'all') return true;
    return doc.type === activeTab;
  });

  const handleSimulatedUpload = (fileObj?: { name: string; size: number }) => {
    const fileName = fileObj?.name || 'Pre_Op_Cardiac_Stress_Report.pdf';
    const fileSize = fileObj?.size || 2400000;
    const title = customTitle.trim() || fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');

    setIsUploading(true);
    setUploadProgress(15);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          setTimeout(() => {
            setIsUploading(false);
            setUploadProgress(0);

            const newDoc: VaultDocument = {
              id: `DOC-2026-${Math.floor(100 + Math.random() * 900)}`,
              title,
              type: uploadCategory,
              fileName,
              fileSizeBytes: fileSize,
              uploadedAt: new Date().toISOString(),
              sha256Hash: `hash-${Math.random().toString(36).substring(2, 15)}`,
              consentSharing: {
                allowHospitals: true,
                allowAiQualification: true,
                allowTeleconsult: true,
                expiresAt: '2027-11-18T00:00:00Z',
                revoked: false,
              },
              summary: 'Uploaded record successfully encrypted with Zero-PHI protocol. Available for consented hospital review.',
              tags: ['New Upload', uploadCategory.replace('_', ' ')],
            };

            addVaultDocument(newDoc);
            setUploadSuccessMessage(`Successfully encrypted and vaulted "${title}".`);
            setCustomTitle('');
            setTimeout(() => setUploadSuccessMessage(null), 4000);
          }, 400);
          return 100;
        }
        return prev + 25;
      });
    }, 200);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes >= 1048576) {
      return `${(bytes / 1048576).toFixed(1)} MB`;
    }
    return `${Math.round(bytes / 1024)} KB`;
  };

  const getDocTypeBadge = (type: DocumentType) => {
    switch (type) {
      case 'imaging_scan':
        return { label: 'Imaging / Scan', bg: 'bg-zinc-950 text-white border-zinc-950' };
      case 'lab_report':
        return { label: 'Lab Diagnostics', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'prescription':
        return { label: 'Prescription', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'discharge_summary':
        return { label: 'Clinical Summary', bg: 'bg-zinc-100 text-zinc-900 border-zinc-200' };
      default:
        return { label: 'Medical Document', bg: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-zinc-950 text-white">
              <FolderHeart className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Zero-PHI Encrypted Vault
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Medical Records & Diagnostics Vault
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Upload scans, lab panels, and clinical histories. Control cross-border consent
            sharing with prospective accredited hospitals with instant revocation capability.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200/80 text-left">
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>AES-256 Vault Protection</span>
            </div>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              Zero PHI retained in unencrypted cleartext.
            </p>
          </div>
        </div>
      </div>

      {uploadSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-600" />
            <span>{uploadSuccessMessage}</span>
          </div>
          <button type="button" onClick={() => setUploadSuccessMessage(null)}>
            <X className="h-4 w-4 text-emerald-700" />
          </button>
        </div>
      )}

      {/* Drag & Drop File Upload Simulator */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6" aria-labelledby="uploader-heading">
        <h2 id="uploader-heading" className="text-base font-bold text-slate-900 mb-2 flex items-center gap-2">
          <UploadCloud className="h-5 w-5 text-zinc-950" />
          <span>Upload Diagnostic Scans & Reports</span>
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Supported file types: DICOM (.dcm, .zip), CT/MRI slices, High-res PDF, Echocardiogram clips (.mp4, .avi). Max 100 MB per file.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label htmlFor="category-select" className="block text-xs font-bold text-slate-700 mb-1">
              Document Category
            </label>
            <select
              id="category-select"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as DocumentType)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-900 focus:bg-white focus:border-zinc-950"
            >
              <option value="imaging_scan">Imaging Scan (CT, MRI, Echo, Angio)</option>
              <option value="lab_report">Laboratory Diagnostics & Blood Panel</option>
              <option value="prescription">Prescription & Medication Record</option>
              <option value="discharge_summary">Discharge Summary / Clinical Note</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="title-input" className="block text-xs font-bold text-slate-700 mb-1">
              Document Description / Title (Optional)
            </label>
            <input
              id="title-input"
              type="text"
              placeholder="e.g. 64-Slice Cardiac CT Angiography or Stress Thallium Test"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:bg-white focus:border-zinc-950"
            />
          </div>
        </div>

        {/* Drop Zone Box */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) {
              handleSimulatedUpload({ name: file.name, size: file.size });
            }
          }}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition ${
            isDragging
              ? 'border-zinc-950 bg-zinc-100/70'
              : 'border-zinc-300 hover:border-zinc-950 bg-zinc-50/40'
          }`}
        >
          {isUploading ? (
            <div className="max-w-md mx-auto space-y-3 py-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Encrypting & calculating SHA-256 hash...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-zinc-950 h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Zero-PHI sanitization active. Removing unnecessary personal markers.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-full bg-zinc-950 text-white mx-auto flex items-center justify-center">
                <UploadCloud className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Drag and drop diagnostic files here, or click to browse
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Automatic clinical classification and cross-border consent generation
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleSimulatedUpload({ name: 'Cardiac_CT_Angio_Scan_DICOM.zip', size: 48200000 })}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-2xs transition"
                >
                  + Simulate CT Angio Upload
                </button>
                <button
                  type="button"
                  onClick={() => handleSimulatedUpload({ name: 'NHS_Metabolic_Lipid_Panel.pdf', size: 1250000 })}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-2xs transition"
                >
                  + Simulate Blood Panel Upload
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Vault Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap min-h-[38px] ${
            activeTab === 'all'
              ? 'bg-zinc-950 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          All Vault Files ({vaultDocuments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('imaging_scan')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap min-h-[38px] ${
            activeTab === 'imaging_scan'
              ? 'bg-zinc-950 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Imaging & Scans ({vaultDocuments.filter((d) => d.type === 'imaging_scan').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('lab_report')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap min-h-[38px] ${
            activeTab === 'lab_report'
              ? 'bg-zinc-950 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Lab Diagnostics ({vaultDocuments.filter((d) => d.type === 'lab_report').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('prescription')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap min-h-[38px] ${
            activeTab === 'prescription'
              ? 'bg-zinc-950 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Prescriptions ({vaultDocuments.filter((d) => d.type === 'prescription').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('discharge_summary')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap min-h-[38px] ${
            activeTab === 'discharge_summary'
              ? 'bg-zinc-950 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Clinical Summaries ({vaultDocuments.filter((d) => d.type === 'discharge_summary').length})
        </button>
      </div>

      {/* Document Cards List */}
      <div className="space-y-4">
        {filteredDocuments.map((doc) => {
          const badge = getDocTypeBadge(doc.type);
          return (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-zinc-200 shadow-2xs p-5 hover:border-zinc-950 transition"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* File Metadata */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                      {badge.label}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900">{doc.title}</h3>
                    <span className="text-xs text-slate-400 font-mono">({doc.fileName})</span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                    {doc.summary}
                  </p>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 flex-wrap pt-1">
                    <span>Size: {formatFileSize(doc.fileSizeBytes)}</span>
                    <span>•</span>
                    <span>Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="font-mono truncate max-w-xs" title={`SHA-256: ${doc.sha256Hash}`}>
                      SHA-256: {doc.sha256Hash.substring(0, 16)}...
                    </span>
                  </div>
                </div>

                {/* Quick Actions (Preview & Download) */}
                <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDocForPreview(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition min-h-[38px]"
                  >
                    <Eye className="h-3.5 w-3.5 text-slate-600" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      alert(`Initiating verified download for ${doc.fileName}...`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition min-h-[38px]"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              {/* Consent-Sharing Control Bar */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 p-3 rounded-xl">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-zinc-950" />
                  <span className="text-xs font-bold text-slate-800">Cross-Border Consent Permissions:</span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  {/* Share with Hospitals Toggle */}
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={doc.consentSharing.allowHospitals}
                      onChange={() => toggleConsentRule(doc.id, 'allowHospitals')}
                      className="rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
                    />
                    <span className="text-slate-700 font-medium">Prospective Hospitals</span>
                  </label>

                  {/* Share with AI Qualification */}
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={doc.consentSharing.allowAiQualification}
                      onChange={() => toggleConsentRule(doc.id, 'allowAiQualification')}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-slate-700 font-medium">AI Clinical Qualification</span>
                  </label>

                  {/* Share with Teleconsult Doctor */}
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={doc.consentSharing.allowTeleconsult}
                      onChange={() => toggleConsentRule(doc.id, 'allowTeleconsult')}
                      className="rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
                    />
                    <span className="text-slate-700 font-medium">Pre-Travel Doctor</span>
                  </label>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Document Preview Modal */}
      {selectedDocForPreview && (
        <ModernModal
          isOpen={true}
          onClose={() => setSelectedDocForPreview(null)}
          title={`Vault Document: ${selectedDocForPreview.title}`}
          subtitle={`SHA-256 Digest: ${selectedDocForPreview.sha256Hash}`}
          maxWidth="3xl"
        >
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 text-slate-800 rounded-xl font-mono text-xs space-y-2">
              <div className="text-emerald-800 font-bold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Zero-PHI Encrypted Stream Decryption Verified</span>
              </div>
              <div>File Name: {selectedDocForPreview.fileName}</div>
              <div>Classification: {selectedDocForPreview.type.toUpperCase()}</div>
              <div>Size: {formatFileSize(selectedDocForPreview.fileSizeBytes)}</div>
              <div>Decryption Timestamp: {new Date().toISOString()}</div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <h4 className="font-bold text-sm text-slate-900">Extracted Clinical Summary & Findings</h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {selectedDocForPreview.summary}
              </p>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-xs font-bold text-slate-700 block mb-1">Indexed Medical Tags:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDocForPreview.tags.map((t) => (
                    <span key={t} className="text-[10px] font-semibold bg-white border border-slate-300 rounded-md px-2 py-0.5 text-slate-700">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedDocForPreview(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </ModernModal>
      )}
    </div>
  );
}
