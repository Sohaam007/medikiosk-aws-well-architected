import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  ArrowRight,
  Lock,
  Sparkles,
  Award,
} from 'lucide-react';
import { ModernModal } from '../../common/ModernModal';

export interface HospitalAccreditationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEMO_HOSPITALS = [
  {
    id: 'apollo-delhi',
    name: 'Apollo Hospitals, Indraprastha',
    city: 'New Delhi',
    country: 'India',
    accreditations: ['JCI Accredited', 'NABH Certified', 'NABL Labs'],
    specialties: 'Cardiac Sciences, Organ Transplant, Oncology',
    leadsCount: 12,
  },
  {
    id: 'fortis-delhi',
    name: 'Fortis Escorts Heart Institute',
    city: 'New Delhi',
    country: 'India',
    accreditations: ['JCI Accredited', 'NABH', 'GreenOT Certified'],
    specialties: 'Cardio-Thoracic & Vascular Surgery (CTVS)',
    leadsCount: 8,
  },
  {
    id: 'bumrungrad-bangkok',
    name: 'Bumrungrad International Hospital',
    city: 'Bangkok',
    country: 'Thailand',
    accreditations: ['JCI Accredited', 'GHA COVID-19', 'Taqneen AACI'],
    specialties: 'Global Medical Travel Referral Center',
    leadsCount: 15,
  },
];

export const HospitalAccreditationModal: React.FC<HospitalAccreditationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'signin' | 'register'>('signin');
  const [selectedDemoHospital, setSelectedDemoHospital] = useState(DEMO_HOSPITALS[0].id);

  // Registration Form State
  const [hospitalName, setHospitalName] = useState('');
  const [cityCountry, setCityCountry] = useState('');
  const [liaisonName, setLiaisonName] = useState('');
  const [liaisonEmail, setLiaisonEmail] = useState('');
  const [specialty, setSpecialty] = useState('Robotic Cardiac Surgery');
  const [accreditations, setAccreditations] = useState<string[]>(['JCI', 'NABH']);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const toggleAccreditation = (tag: string) => {
    setAccreditations((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleLaunchPortal = (hospitalId?: string) => {
    onClose();
    navigate(`/medivoyage/provider/dashboard${hospitalId ? `?hospital=${hospitalId}` : ''}`);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) return;
    setIsSubmitted(true);
  };

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      variant="clinical"
      icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />}
      title="Accredited Hospital Network & Provider Desk"
      subtitle="JCI & NABH Verified International Referral Network · Zero-PHI Encrypted Gateway"
    >
      <div className="space-y-5">
        {/* Tab Switcher */}
        <div className="grid grid-cols-2 p-1 bg-zinc-100 rounded-xl border border-zinc-200">
          <button
            type="button"
            onClick={() => {
              setActiveTab('signin');
              setIsSubmitted(false);
            }}
            className={`py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'signin'
                ? 'bg-zinc-950 text-white shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            🏥 Existing Partner Sign-In
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'register'
                ? 'bg-zinc-950 text-white shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            ✨ Verify New Accreditation
          </button>
        </div>

        {/* TAB 1: EXISTING PARTNER DEMO SIGN-IN */}
        {activeTab === 'signin' && (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-zinc-600">
              Select an accredited partner hospital below to open its live operational console (view incoming patient leads, compose line-item surgical quotes, and review consultation video slots):
            </p>

            <div className="space-y-3">
              {DEMO_HOSPITALS.map((hosp) => {
                const isSelected = selectedDemoHospital === hosp.id;
                return (
                  <div
                    key={hosp.id}
                    onClick={() => setSelectedDemoHospital(hosp.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-zinc-950 bg-zinc-950 text-white shadow-sm'
                        : 'border-zinc-200 hover:border-zinc-950 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-white text-zinc-950' : 'bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className={`text-xs sm:text-sm font-bold flex items-center gap-2 ${isSelected ? 'text-white' : 'text-zinc-950'}`}>
                          <span>{hosp.name}</span>
                          {isSelected && (
                            <span className="text-[10px] bg-white text-zinc-950 px-1.5 py-0.2 rounded font-bold">
                              Active
                            </span>
                          )}
                        </div>
                        <div className={`text-xs ${isSelected ? 'text-zinc-400' : 'text-zinc-500'}`}>
                          {hosp.city}, {hosp.country} · {hosp.specialties}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {hosp.accreditations.map((acc, i) => (
                            <span
                              key={i}
                              className={`text-[10px] font-medium border px-1.5 py-0.2 rounded ${
                                isSelected
                                  ? 'bg-zinc-900 text-zinc-200 border-zinc-700'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              ✓ {acc}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className={`text-xs font-semibold ${isSelected ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        {hosp.leadsCount} Active Leads
                      </div>
                      <div className={`text-[10px] ${isSelected ? 'text-zinc-400' : 'text-zinc-400'}`}>Zero-PHI Verified</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-zinc-400" />
                <span>Opaque ID Compliant · Clinician Review Veto Enforced</span>
              </div>
              <button
                type="button"
                onClick={() => handleLaunchPortal(selectedDemoHospital)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-all min-h-[44px] cursor-pointer"
              >
                <span>Launch Operations Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: VERIFY NEW ACCREDITATION */}
        {activeTab === 'register' && !isSubmitted && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <p className="text-xs sm:text-sm text-zinc-600">
              Apply to join the MediVoyage International Clinical Network. All member hospitals must possess active national or international accreditations.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-800 mb-1">
                  Hospital / Institution Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apollo Jubilee Hills"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800 mb-1">
                  City & Country *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hyderabad, India"
                  value={cityCountry}
                  onChange={(e) => setCityCountry(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800 mb-1">
                  International Liaison Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Ramesh Gupta"
                  value={liaisonName}
                  onChange={(e) => setLiaisonName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800 mb-1">
                  Official Liaison Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="coordinator@hospital.org"
                  value={liaisonEmail}
                  onChange={(e) => setLiaisonEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                Primary Quaternary Specialty *
              </label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-950/15 focus:border-zinc-950 focus:outline-none bg-white"
              >
                <option value="Robotic Cardiac Surgery">Robotic Cardiac Surgery & Valve Replacement</option>
                <option value="Comprehensive Oncology & Bone Marrow">Comprehensive Oncology & Proton Therapy</option>
                <option value="Organ Transplantation">Solid Organ Transplantation (Liver / Kidney)</option>
                <option value="Orthopedic Joint Replacement">Robotic Orthopedic & Joint Reconstruction</option>
                <option value="Gastroenterology & Hepatology">Surgical Gastroenterology & Hepatology</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1.5">
                Active Accreditations (Select all that apply) *
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'JCI', label: 'JCI (Joint Commission International)' },
                  { id: 'NABH', label: 'NABH (Apex Quality Council)' },
                  { id: 'NABL', label: 'NABL (Diagnostic Laboratories)' },
                  { id: 'GHA', label: 'GHA (Global Healthcare Accreditation)' },
                  { id: 'ISO 9001', label: 'ISO 9001 Clinical Standards' },
                ].map((item) => {
                  const isChecked = accreditations.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleAccreditation(item.id)}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-zinc-950 border-zinc-950 text-white font-semibold'
                          : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-950'
                      }`}
                    >
                      {isChecked ? '✓ ' : '+ '}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 rounded text-zinc-950 accent-zinc-950"
                />
                <span className="text-[11px] text-zinc-500 leading-snug">
                  I certify this healthcare institution complies with MediVoyage Zero-PHI clinical protocols, provides transparent itemized dual-currency quotes, and adheres to mandatory clinical review vetoes.
                </span>
              </label>
            </div>

            <div className="pt-3 border-t border-zinc-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!agreedToTerms}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>Verify Accreditation & Register</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2 SUBMITTED SUCCESS STATE */}
        {activeTab === 'register' && isSubmitted && (
          <div className="py-6 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-md">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h4 className="text-lg font-bold text-zinc-950">
                Hospital Accreditation Verified!
              </h4>
              <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto">
                <strong>{hospitalName || 'Your Hospital'}</strong> has been registered under the MediVoyage Accredited Provider Network with active credentials ({accreditations.join(', ')}).
              </p>
            </div>

            <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-200 max-w-md mx-auto text-left text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-500">Liaison Officer:</span>
                <span className="font-semibold text-zinc-900">{liaisonName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Official Desk:</span>
                <span className="font-semibold text-zinc-900">{liaisonEmail}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Specialty Route:</span>
                <span className="font-semibold text-zinc-900">{specialty}</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleLaunchPortal()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Enter Hospital Operations Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </ModernModal>
  );
};
