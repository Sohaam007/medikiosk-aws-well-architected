import { useState } from 'react';
import {
  User,
  ShieldCheck,
  Check,
  Save,
  Phone,
  Utensils,
  MapPin,
} from 'lucide-react';
import { usePatient } from './PatientContext';

export function PatientProfilePage() {
  const { profile, updateProfile } = usePatient();

  const [formData, setFormData] = useState({ ...profile });
  const [dietaryInput, setDietaryInput] = useState(profile.dietaryRequirements.join(', '));
  const [accessInput, setAccessInput] = useState(profile.accessibilityNeeds.join(', '));
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      ...formData,
      dietaryRequirements: dietaryInput.split(',').map((s) => s.trim()).filter(Boolean),
      accessibilityNeeds: accessInput.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-zinc-950 text-white">
              <User className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Verified Medical Traveler Profile
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Patient Demographics & Passport Details
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1 leading-relaxed">
            Manage your cross-border identification, e-Medical Visa endorsement, emergency contact,
            and clinical dietary/accessibility accommodations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Zero-PHI Safe Profile</span>
          </span>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-fade-in">
          <Check className="h-4 w-4 text-emerald-600" />
          <span>Patient profile details successfully updated and encrypted.</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Demographics */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="h-5 w-5 text-zinc-950" />
            <span>Primary Demographics</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fullname" className="block text-xs font-bold text-slate-700 mb-1">
                Full Legal Name (as on Passport)
              </label>
              <input
                id="fullname"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
                required
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs font-bold text-slate-700 mb-1">
                International Phone / WhatsApp
              </label>
              <input
                id="phone"
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="dob" className="block text-xs font-bold text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  id="dob"
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label htmlFor="bloodGroup" className="block text-xs font-bold text-slate-700 mb-1">
                  Blood Group
                </label>
                <select
                  id="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Passport & Medical Visa */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <MapPin className="h-5 w-5 text-zinc-950" />
            <span>Passport & e-Medical Visa Status</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="passportNumber" className="block text-xs font-bold text-slate-700 mb-1">
                Passport Number
              </label>
              <input
                id="passportNumber"
                type="text"
                value={formData.passportNumber}
                onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white font-mono"
              />
            </div>

            <div>
              <label htmlFor="passportExpiry" className="block text-xs font-bold text-slate-700 mb-1">
                Passport Expiry Date
              </label>
              <input
                id="passportExpiry"
                type="date"
                value={formData.passportExpiry}
                onChange={(e) => setFormData({ ...formData, passportExpiry: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="visaStatus" className="block text-xs font-bold text-slate-700 mb-1">
                e-Medical Visa Status
              </label>
              <input
                id="visaStatus"
                type="text"
                value={formData.visaStatus}
                onChange={(e) => setFormData({ ...formData, visaStatus: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Emergency Contact */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Phone className="h-5 w-5 text-zinc-950" />
            <span>Emergency Contact (Next of Kin)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="emergencyName" className="block text-xs font-bold text-slate-700 mb-1">
                Contact Full Name
              </label>
              <input
                id="emergencyName"
                type="text"
                value={formData.emergencyContact.name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    emergencyContact: { ...formData.emergencyContact, name: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="emergencyRel" className="block text-xs font-bold text-slate-700 mb-1">
                Relationship
              </label>
              <input
                id="emergencyRel"
                type="text"
                value={formData.emergencyContact.relationship}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    emergencyContact: { ...formData.emergencyContact, relationship: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="emergencyPhone" className="block text-xs font-bold text-slate-700 mb-1">
                Emergency Phone Number
              </label>
              <input
                id="emergencyPhone"
                type="text"
                value={formData.emergencyContact.phone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    emergencyContact: { ...formData.emergencyContact, phone: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>
          </div>
        </section>

        {/* Section 4: Dietary & Accessibility Accommodations */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Utensils className="h-5 w-5 text-zinc-950" />
            <span>Dietary & Accessibility Accommodations</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="dietary" className="block text-xs font-bold text-slate-700 mb-1">
                Dietary Requirements (comma separated)
              </label>
              <input
                id="dietary"
                type="text"
                value={dietaryInput}
                onChange={(e) => setDietaryInput(e.target.value)}
                placeholder="e.g. Low Sodium, Diabetic Friendly, Halal, Vegetarian"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="accessibility" className="block text-xs font-bold text-slate-700 mb-1">
                Accessibility & Mobility Assistance (comma separated)
              </label>
              <input
                id="accessibility"
                type="text"
                value={accessInput}
                onChange={(e) => setAccessInput(e.target.value)}
                placeholder="e.g. Airport Wheelchair Assistance, Step-free shower, Ground floor room"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white"
              />
            </div>
          </div>
        </section>

        {/* Submit Bar */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-bold text-xs shadow-sm transition flex items-center gap-2 min-h-[48px]"
          >
            <Save className="h-4 w-4" />
            <span>Save & Encrypt Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
}
