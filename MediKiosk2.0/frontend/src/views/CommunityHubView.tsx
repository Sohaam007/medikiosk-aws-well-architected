import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  HeartHandshake,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
} from 'lucide-react';
import type {
  CommunityHospitalProfile,
  CommunityReview,
  CorridorCategory,
  DistrictCorridorComparison,
  HospitalAiSynthesis,
} from '../client/types.gen';
import {
  compareCareCorridorApiCommunityCorridorCompareGet,
  getCommunityHospitalDetailApiCommunityHospitalsHospitalIdGet,
  listCommunityHospitalsApiCommunityHospitalsGet,
  refreshHospitalSynthesisApiCommunityHospitalsHospitalIdSynthesizePost,
  submitCommunityReviewApiCommunityHospitalsHospitalIdReviewsPost,
  upvoteHelpfulReviewApiCommunityReviewsReviewIdHelpfulPost,
} from '../client/sdk.gen';
import { ensureSessionToken } from '../utils/authToken';
import {
  extractJsonErrorDetail,
  hasJsonData,
  isBackendUnavailable,
} from '../utils/apiFallback';
import {
  compareFallbackCorridor,
  getFallbackHospitalDetail,
  listFallbackHospitals,
  submitFallbackReview,
  upvoteFallbackReview,
} from '../data/communityFallback';

const CORRIDOR_LABELS: Record<CorridorCategory, string> = {
  kolkata_tertiary: 'Kolkata Tertiary Hub',
  district_hub: 'District Referral Hub',
  block_referral: 'Block Referral Center',
};

export const CommunityHubView: React.FC = () => {
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState<CommunityHospitalProfile[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [corridorFilter, setCorridorFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [swasthyaSathiOnly, setSwasthyaSathiOnly] = useState<boolean>(false);
  const [pmjayOnly, setPmjayOnly] = useState<boolean>(false);

  const [selectedId, setSelectedId] = useState<string>('');
  const [selectedHospital, setSelectedHospital] = useState<CommunityHospitalProfile | null>(null);
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [synthesis, setSynthesis] = useState<HospitalAiSynthesis | null>(null);

  const [districtCompareId, setDistrictCompareId] = useState<string>('');
  const [kolkataCompareId, setKolkataCompareId] = useState<string>('');
  const [comparison, setComparison] = useState<DistrictCorridorComparison | null>(null);

  const [loadingList, setLoadingList] = useState<boolean>(true);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [synthesizing, setSynthesizing] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isStaticDemo, setIsStaticDemo] = useState<boolean>(false);

  // Review submission form
  const [reviewerAlias, setReviewerAlias] = useState<string>('Caregiver Family');
  const [visitMonth, setVisitMonth] = useState<string>('2026-10');
  const [department, setDepartment] = useState<string>('Cardiology / Emergency');
  const [overallRating, setOverallRating] = useState<number>(4);
  const [waitTimeMinutes, setWaitTimeMinutes] = useState<number>(35);
  const [hygieneRating, setHygieneRating] = useState<number>(4);
  const [billingTransparencyRating, setBillingTransparencyRating] = useState<number>(4);
  const [staffRespectRating, setStaffRespectRating] = useState<number>(4);
  const [swasthyaSathiHonored, setSwasthyaSathiHonored] = useState<boolean>(true);
  const [pmjayHonored, setPmjayHonored] = useState<boolean>(true);
  const [oopCostInr, setOopCostInr] = useState<string>('1200');
  const [pros, setPros] = useState<string>('');
  const [cautions, setCautions] = useState<string>('');
  const [attachLatestKioskSession, setAttachLatestKioskSession] = useState<boolean>(true);
  const [latestKioskSessionId, setLatestKioskSessionId] = useState<string | null>(null);
  const [honeypotWebsite, setHoneypotWebsite] = useState<string>('');

  useEffect(() => {
    void ensureSessionToken('kiosk');
    try {
      const saved = window.localStorage.getItem('medikiosk_last_session_id');
      if (saved) setLatestKioskSessionId(saved);
    } catch {
      // Ignore storage access restriction
    }
  }, []);

  const fetchHospitals = useCallback(async () => {
    setLoadingList(true);
    setErrorMsg(null);
    const applyCatalog = (
      hospitalsList: CommunityHospitalProfile[],
      districtsList: string[],
      staticMode: boolean,
    ) => {
      setHospitals(hospitalsList);
      setIsStaticDemo(staticMode);
      if (districtsList.length > 0 && districts.length === 0) {
        setDistricts(districtsList);
      }
      if (hospitalsList.length > 0) {
        setSelectedId((prev) =>
          prev && hospitalsList.some((h) => h.hospital_id === prev)
            ? prev
            : hospitalsList[0].hospital_id,
        );
        const firstDistrict = hospitalsList.find(
          (h) => h.corridor_category !== 'kolkata_tertiary',
        );
        const firstKolkata = hospitalsList.find(
          (h) => h.corridor_category === 'kolkata_tertiary',
        );
        if (!districtCompareId && firstDistrict) setDistrictCompareId(firstDistrict.hospital_id);
        if (!kolkataCompareId && firstKolkata) setKolkataCompareId(firstKolkata.hospital_id);
      }
    };

    try {
      const resp = await listCommunityHospitalsApiCommunityHospitalsGet({
        query: {
          district: selectedDistrict || undefined,
          corridor_category: (corridorFilter as CorridorCategory) || undefined,
          search: searchQuery.trim() || undefined,
          swasthya_sathi_only: swasthyaSathiOnly,
          pmjay_only: pmjayOnly,
        },
      });
      if (hasJsonData(resp)) {
        applyCatalog(resp.data.hospitals, resp.data.districts ?? [], false);
        return;
      }
      if (isBackendUnavailable(resp.response, resp.error, resp.data)) {
        const fb = listFallbackHospitals({
          district: selectedDistrict || undefined,
          corridor_category: (corridorFilter as CorridorCategory) || undefined,
          search: searchQuery.trim() || undefined,
          swasthya_sathi_only: swasthyaSathiOnly,
          pmjay_only: pmjayOnly,
        });
        applyCatalog(fb.hospitals, fb.districts ?? [], true);
        return;
      }
      setErrorMsg(
        extractJsonErrorDetail(resp.error) ||
          'Unable to load hospital insights from backend API.',
      );
    } catch {
      const fb = listFallbackHospitals({
        district: selectedDistrict || undefined,
        corridor_category: (corridorFilter as CorridorCategory) || undefined,
        search: searchQuery.trim() || undefined,
        swasthya_sathi_only: swasthyaSathiOnly,
        pmjay_only: pmjayOnly,
      });
      applyCatalog(fb.hospitals, fb.districts ?? [], true);
    } finally {
      setLoadingList(false);
    }
  }, [
    selectedDistrict,
    corridorFilter,
    searchQuery,
    swasthyaSathiOnly,
    pmjayOnly,
    districts.length,
    districtCompareId,
    kolkataCompareId,
  ]);

  useEffect(() => {
    void fetchHospitals();
  }, [fetchHospitals]);

  const fetchHospitalDetail = useCallback(async (hospitalId: string) => {
    if (!hospitalId) return;
    setLoadingDetail(true);
    try {
      const resp = await getCommunityHospitalDetailApiCommunityHospitalsHospitalIdGet({
        path: { hospital_id: hospitalId },
      });
      if (hasJsonData(resp)) {
        setSelectedHospital(resp.data.hospital);
        setReviews(resp.data.reviews);
        setSynthesis(resp.data.synthesis);
        return;
      }
      if (isBackendUnavailable(resp.response, resp.error, resp.data)) {
        const fb = getFallbackHospitalDetail(hospitalId);
        if (fb) {
          setIsStaticDemo(true);
          setSelectedHospital(fb.hospital);
          setReviews(fb.reviews);
          setSynthesis(fb.synthesis);
          return;
        }
      }
      setErrorMsg(
        extractJsonErrorDetail(resp.error) || 'Failed to retrieve hospital review details.',
      );
    } catch {
      const fb = getFallbackHospitalDetail(hospitalId);
      if (fb) {
        setIsStaticDemo(true);
        setSelectedHospital(fb.hospital);
        setReviews(fb.reviews);
        setSynthesis(fb.synthesis);
      } else {
        setErrorMsg('Failed to retrieve hospital review details.');
      }
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      void fetchHospitalDetail(selectedId);
    }
  }, [selectedId, fetchHospitalDetail]);

  const handleRunCorridorCompare = async () => {
    try {
      const resp = await compareCareCorridorApiCommunityCorridorCompareGet({
        query: {
          district_hospital_id: districtCompareId || undefined,
          kolkata_hospital_id: kolkataCompareId || undefined,
        },
      });
      if (hasJsonData(resp)) {
        setComparison(resp.data);
        return;
      }
      if (isBackendUnavailable(resp.response, resp.error, resp.data)) {
        const fb = compareFallbackCorridor(
          districtCompareId || undefined,
          kolkataCompareId || undefined,
        );
        if (fb) {
          setIsStaticDemo(true);
          setComparison(fb);
          return;
        }
      }
      setErrorMsg(extractJsonErrorDetail(resp.error) || 'Corridor comparison failed.');
    } catch {
      const fb = compareFallbackCorridor(
        districtCompareId || undefined,
        kolkataCompareId || undefined,
      );
      if (fb) {
        setIsStaticDemo(true);
        setComparison(fb);
      } else {
        setErrorMsg('Corridor comparison failed.');
      }
    }
  };

  useEffect(() => {
    if (districtCompareId || kolkataCompareId) {
      void handleRunCorridorCompare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtCompareId, kolkataCompareId]);

  const handleRefreshSynthesis = async () => {
    if (!selectedId) return;
    setSynthesizing(true);
    setToastMsg(null);
    setErrorMsg(null);
    try {
      await ensureSessionToken('kiosk');
      const resp = await refreshHospitalSynthesisApiCommunityHospitalsHospitalIdSynthesizePost({
        path: { hospital_id: selectedId },
      });
      if (hasJsonData(resp)) {
        setSynthesis(resp.data);
        setToastMsg(
          resp.data.generated_by === 'gemini-live'
            ? 'AI Decision Brief synthesized live via Gemini + Secrets Manager.'
            : 'Updated structured brief generated cleanly via deterministic engine.',
        );
        return;
      }
      if (isBackendUnavailable(resp.response, resp.error, resp.data)) {
        const fb = getFallbackHospitalDetail(selectedId);
        if (fb) {
          setIsStaticDemo(true);
          setSynthesis(fb.synthesis);
          setToastMsg(
            'Refreshed structured decision brief locally using the deterministic synthesis engine (Static Demo mode).',
          );
          return;
        }
      }
      setErrorMsg(
        extractJsonErrorDetail(resp.error) ||
          'Synthesis request rejected. Refresh your session and retry.',
      );
    } catch {
      const fb = getFallbackHospitalDetail(selectedId);
      if (fb) {
        setIsStaticDemo(true);
        setSynthesis(fb.synthesis);
        setToastMsg(
          'Refreshed structured decision brief locally using the deterministic synthesis engine (Static Demo mode).',
        );
      } else {
        setErrorMsg('AI synthesis request failed.');
      }
    } finally {
      setSynthesizing(false);
    }
  };

  const handleUpvoteHelpful = async (reviewId: string) => {
    try {
      await ensureSessionToken('kiosk');
      const resp = await upvoteHelpfulReviewApiCommunityReviewsReviewIdHelpfulPost({
        path: { review_id: reviewId },
      });
      if (hasJsonData(resp)) {
        setReviews((prev) => prev.map((r) => (r.review_id === reviewId ? resp.data! : r)));
        return;
      }
      if (isBackendUnavailable(resp.response, resp.error, resp.data)) {
        const updated = upvoteFallbackReview(reviewId);
        if (updated) {
          setIsStaticDemo(true);
          setReviews((prev) => prev.map((r) => (r.review_id === reviewId ? updated : r)));
        }
      }
    } catch {
      const updated = upvoteFallbackReview(reviewId);
      if (updated) {
        setIsStaticDemo(true);
        setReviews((prev) => prev.map((r) => (r.review_id === reviewId ? updated : r)));
      }
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || pros.trim().length < 8) {
      setErrorMsg('Please share at least 8 characters describing your experience.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setToastMsg(null);

    const parsedOop = oopCostInr.trim() ? Math.max(0, Number(oopCostInr)) : undefined;
    const reviewBody = {
      reviewer_alias: reviewerAlias.trim() || 'Caregiver Family',
      visit_month: visitMonth,
      department: department.trim() || 'General Medicine',
      overall_rating: overallRating,
      wait_time_minutes: waitTimeMinutes,
      hygiene_rating: hygieneRating,
      billing_transparency_rating: billingTransparencyRating,
      staff_respect_rating: staffRespectRating,
      swasthya_sathi_honored: swasthyaSathiHonored,
      pmjay_honored: pmjayHonored,
      oop_cost_inr: Number.isFinite(parsedOop) ? parsedOop : undefined,
      pros: pros.trim(),
      cautions: cautions.trim(),
      session_id:
        attachLatestKioskSession && latestKioskSessionId ? latestKioskSessionId : undefined,
      honeypot_website: honeypotWebsite,
    };

    const runOfflineSubmit = () => {
      const outcome = submitFallbackReview(selectedId, reviewBody);
      if (!outcome.ok) {
        setErrorMsg(outcome.error);
        return;
      }
      setIsStaticDemo(true);
      setSelectedHospital(outcome.updated_hospital);
      setReviews((prev) => [outcome.review, ...prev]);
      setHospitals((prev) =>
        prev.map((h) => (h.hospital_id === selectedId ? outcome.updated_hospital : h)),
      );
      setSynthesis((prev) =>
        prev ? getFallbackHospitalDetail(selectedId)?.synthesis ?? prev : prev,
      );
      setPros('');
      setCautions('');
      setToastMsg(
        `Saved in Static Demo browser storage (${outcome.review.verification_tier === 'verified_kiosk_visit' ? 'Kiosk-Verified Visit' : 'Anti-PII Vetted Contributor'}). Cloud persistence resumes when FastAPI backend is live.`,
      );
    };

    try {
      await ensureSessionToken('kiosk');
      const resp = await submitCommunityReviewApiCommunityHospitalsHospitalIdReviewsPost({
        path: { hospital_id: selectedId },
        body: reviewBody,
      });
      if (hasJsonData(resp)) {
        setSelectedHospital(resp.data.updated_hospital);
        setReviews((prev) => [resp.data!.review, ...prev]);
        setPros('');
        setCautions('');
        setToastMsg(
          `Saved review (${resp.data.review.verification_tier === 'verified_kiosk_visit' ? 'Kiosk-Verified Visit' : 'Anti-PII Vetted Contributor'}) and refreshed community trust score.`,
        );
        await fetchHospitals();
        return;
      }
      if (isBackendUnavailable(resp.response, resp.error, resp.data)) {
        runOfflineSubmit();
        return;
      }
      setErrorMsg(
        extractJsonErrorDetail(resp.error) ||
          'Submission rejected by anti-bot, duplicate-hash, or PHI privacy filter (never include phone numbers, Aadhaar, or ABHA IDs).',
      );
    } catch {
      runOfflineSubmit();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 bg-[#F8FAFC] text-[#0A0D14] pb-20">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-teal-50 via-white to-sky-50 border-b border-slate-200 py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-teal-900">
              <HeartHandshake className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              <span>Origin Story Module · Anti-Bot &amp; Anti-PII Moderated</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0A0D14]">
              Verified Community Hospital Insights Hub
            </h1>
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              Built so no family in emergency transit from district towns to Kolkata has to guess which hospital has true ICU capability, honors Swasthya Sathi / PM-JAY without hidden deposits, or lose critical hours repeating paperwork.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/kiosk')}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0A0D14] hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>Create Portable Profile in /kiosk</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {isStaticDemo && (
          <div
            role="status"
            className="rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-950 flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              <strong>Static Demo · Backend Paused / Offline:</strong> Showing seeded West Bengal referral catalog (8 hospitals, 9 peer reports) &amp; deterministic corridor synthesis. Anti-PII review validation and helpful votes stay interactive in your browser.
            </span>
            <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-950">
              Static Demo
            </span>
          </div>
        )}

        {(errorMsg || toastMsg) && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
              errorMsg
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <span>{errorMsg ?? toastMsg}</span>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setToastMsg(null);
              }}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* District Hub <-> Kolkata Referral Corridor Side-by-Side Comparator */}
        <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>District-to-Kolkata Referral Comparator</span>
              </p>
              <h2 className="text-lg sm:text-xl font-black text-[#0A0D14]">
                Compare Regional Stabilization vs Kolkata Tertiary Centers
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Select District or Block Hospital"
                value={districtCompareId}
                onChange={(e) => setDistrictCompareId(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0A0D14]"
              >
                {hospitals
                  .filter((h) => h.corridor_category !== 'kolkata_tertiary')
                  .map((h) => (
                    <option key={h.hospital_id} value={h.hospital_id}>
                      {h.name} ({h.district})
                    </option>
                  ))}
              </select>
              <select
                aria-label="Select Kolkata Tertiary Hospital"
                value={kolkataCompareId}
                onChange={(e) => setKolkataCompareId(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0A0D14]"
              >
                {hospitals
                  .filter((h) => h.corridor_category === 'kolkata_tertiary')
                  .map((h) => (
                    <option key={h.hospital_id} value={h.hospital_id}>
                      {h.name} ({h.district})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {comparison && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {[
                { side: comparison.district_hospital, badge: 'District Origin Side', tone: 'border-amber-200 bg-amber-50/40' },
                { side: comparison.kolkata_hospital, badge: 'Kolkata Tertiary Side', tone: 'border-sky-200 bg-sky-50/40' },
              ].map(({ side, badge, tone }) => (
                <div key={side.hospital_id} className={`rounded-2xl border p-4 space-y-2 ${tone}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                      {badge}
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-extrabold text-[#0A0D14]">
                      Trust {side.trust_score.toFixed(1)}/5 · Billing {side.transparency_score.toFixed(1)}/5
                    </span>
                  </div>
                  <h3 className="text-base font-black text-[#0A0D14]">{side.name}</h3>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="rounded-xl bg-white p-2 border border-slate-200">
                      <span className="text-[10px] text-slate-500 block font-bold">Median Wait</span>
                      <span className="font-black text-[#0A0D14]">{side.average_opd_wait_mins} mins</span>
                    </div>
                    <div className="rounded-xl bg-white p-2 border border-slate-200">
                      <span className="text-[10px] text-slate-500 block font-bold">Median Out-of-Pocket</span>
                      <span className="font-black text-[#0A0D14]">
                        {side.median_oop_bill_inr != null ? `₹${side.median_oop_bill_inr.toLocaleString('en-IN')}` : 'Subsidized'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold pt-1">
                    {side.swasthya_sathi_empaneled && (
                      <span className="rounded-full bg-emerald-100 text-emerald-900 px-2 py-0.5">
                        Swasthya Sathi ({Math.round(side.cashless_honored_rate * 100)}% honored)
                      </span>
                    )}
                    {side.pmjay_empaneled && (
                      <span className="rounded-full bg-sky-100 text-sky-900 px-2 py-0.5">PM-JAY</span>
                    )}
                    {side.abdm_hip_verified && (
                      <span className="rounded-full bg-indigo-100 text-indigo-900 px-2 py-0.5">ABDM HFR</span>
                    )}
                  </div>
                </div>
              ))}

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                    Corridor Strategy &amp; Portable Profile Handoff
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-[#0A0D14] leading-snug">
                    {comparison.recommended_corridor_strategy}
                  </p>
                  <p className="text-xs text-slate-700 font-medium">
                    {comparison.portable_profile_handoff_hint}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-emerald-200 text-xs font-extrabold text-emerald-900">
                  <span>Wait Delta: {comparison.wait_time_delta_mins >= 0 ? `+${comparison.wait_time_delta_mins}` : comparison.wait_time_delta_mins}m</span>
                  <button
                    type="button"
                    onClick={() => navigate('/kiosk')}
                    className="underline cursor-pointer"
                  >
                    Generate Portable Profile →
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Filters + Two-Column Directory & Verified Reviews + AI Synthesis */}
        <section className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hospital, specialty (e.g. Cardiology, ICU)..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs sm:text-sm"
            />
          </div>
          <select
            aria-label="Filter by District"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs font-bold"
          >
            <option value="">All Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by Corridor Tier"
            value={corridorFilter}
            onChange={(e) => setCorridorFilter(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs font-bold"
          >
            <option value="">All Corridor Tiers</option>
            <option value="kolkata_tertiary">Kolkata Tertiary</option>
            <option value="district_hub">District Hub</option>
            <option value="block_referral">Block Referral</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={swasthyaSathiOnly}
              onChange={(e) => setSwasthyaSathiOnly(e.target.checked)}
            />
            <span>Swasthya Sathi</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={pmjayOnly}
              onChange={(e) => setPmjayOnly(e.target.checked)}
            />
            <span>PM-JAY</span>
          </label>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Hospital Cards */}
          <div className="lg:col-span-5 space-y-3">
            {loadingList ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm font-bold text-slate-500">
                Loading curated regional directory...
              </div>
            ) : hospitals.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm font-bold text-slate-600">
                No hospitals match the selected filters.
              </div>
            ) : (
              hospitals.map((h) => {
                const isSelected = h.hospital_id === selectedId;
                return (
                  <button
                    key={h.hospital_id}
                    type="button"
                    onClick={() => setSelectedId(h.hospital_id)}
                    className={`w-full text-left rounded-2xl p-4 border-2 transition cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-white border-blue-600 shadow-md ring-2 ring-blue-500/15'
                        : 'bg-white border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                          {CORRIDOR_LABELS[h.corridor_category]} · {h.district}
                        </span>
                        <h3 className="text-base font-black text-[#0A0D14]">{h.name}</h3>
                      </div>
                      <span className="rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-black text-sky-900 shrink-0 inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                        {(h.trust_score ?? 4.0).toFixed(1)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" aria-hidden="true" />
                        {h.average_opd_wait_mins}m OPD wait
                      </span>
                      <span>·</span>
                      <span>Transparency {(h.transparency_score ?? 4.0).toFixed(1)}/5</span>
                      <span>·</span>
                      <span>{h.verified_reviews_count}/{h.total_reviews} kiosk-verified</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {(h.specialties ?? []).slice(0, 3).map((sp) => (
                        <span
                          key={sp}
                          className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700"
                        >
                          {sp}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: AI Synthesis Brief + Verified Reviews + Anti-PII Submission Form */}
          <div className="lg:col-span-7 space-y-5">
            {selectedHospital && (
              <>
                {/* AI Synthesis Card */}
                <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-800">
                          <Bot className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {synthesis?.generated_by === 'gemini-live'
                              ? 'Live Gemini AI Synthesis'
                              : 'Structured Community Brief'}
                          </span>
                        </span>
                        {selectedHospital.abdm_hfr_id && (
                          <span className="font-mono text-[11px] text-slate-500">
                            HFR: {selectedHospital.abdm_hfr_id}
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-[#0A0D14] mt-1">
                        {selectedHospital.name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRefreshSynthesis()}
                      disabled={synthesizing || loadingDetail}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{synthesizing ? 'Synthesizing...' : 'Generate Fresh AI Brief'}</span>
                    </button>
                  </div>

                  {synthesis && (
                    <div className="space-y-3">
                      <p className="text-sm font-bold text-[#0A0D14] leading-relaxed">
                        {synthesis.summary_headline}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200 p-3.5 space-y-1.5">
                          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Verified Strengths</span>
                          </span>
                          <ul className="space-y-1 text-xs text-slate-800 font-medium list-disc pl-4">
                            {(synthesis.key_strengths ?? []).map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-1.5">
                          <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Family Watchouts &amp; Billing Notes</span>
                          </span>
                          <ul className="space-y-1 text-xs text-slate-800 font-medium list-disc pl-4">
                            {(synthesis.recurring_cautions ?? []).map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 pt-1">
                        <span>Estimated OPD wait: {synthesis.estimated_opd_wait_window}</span>
                        <span>{synthesis.cashless_reliability_note}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Verified Experiences Feed */}
                <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-[#0A0D14]">
                      Moderated Patient &amp; Caregiver Reports ({reviews.length})
                    </h3>
                    <span className="text-[11px] font-bold text-slate-500">
                      Kiosk-verified visits prioritized
                    </span>
                  </div>

                  <div className="space-y-3">
                    {reviews.map((rev) => (
                      <article
                        key={rev.review_id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-[#0A0D14]">
                              {rev.reviewer_alias}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold inline-flex items-center gap-1 ${
                                rev.verification_tier === 'verified_kiosk_visit'
                                  ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                                  : 'bg-sky-100 border-sky-300 text-sky-900'
                              }`}
                            >
                              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                              {rev.verification_tier === 'verified_kiosk_visit'
                                ? 'Kiosk Session Verified'
                                : 'Peer Vetted'}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {rev.department} · {rev.visit_month}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs font-extrabold">
                            <span>{rev.overall_rating}/5</span>
                            <span className="text-slate-400">|</span>
                            <span className="text-slate-600">{rev.wait_time_minutes}m wait</span>
                            {rev.oop_cost_inr != null && (
                              <>
                                <span className="text-slate-400">|</span>
                                <span className="text-slate-800">₹{rev.oop_cost_inr.toLocaleString('en-IN')}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm font-semibold text-[#0A0D14]">
                          <strong className="text-emerald-800">What helped:</strong> {rev.pros}
                        </p>
                        {rev.cautions && (
                          <p className="text-xs sm:text-sm font-medium text-amber-950">
                            <strong className="text-amber-800">Watch out for:</strong> {rev.cautions}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-1 text-[11px] font-bold text-slate-600">
                          <div className="flex gap-3">
                            <span>Billing Clarity: {rev.billing_transparency_rating}/5</span>
                            <span>Hygiene: {rev.hygiene_rating}/5</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleUpvoteHelpful(rev.review_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-blue-500 text-slate-800 cursor-pointer"
                          >
                            <ThumbsUp className="w-3 h-3 text-blue-600" aria-hidden="true" />
                            <span>Helpful ({rev.helpful_count ?? 0})</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Submit Anti-Bot & Anti-PHI Vetted Report */}
                <form
                  onSubmit={handleSubmitReview}
                  className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 space-y-4"
                >
                  <div className="border-b border-slate-200 pb-3">
                    <h3 className="text-lg font-black text-[#0A0D14]">
                      Share a Verified Family Experience
                    </h3>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      Protected by server-side anti-bot honeypot, duplicate-hash checks, rate limits, and automated PII scrubbing (never enter phone numbers, Aadhaar, or ABHA IDs).
                    </p>
                  </div>

                  {/* Invisible anti-bot honeypot field */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypotWebsite}
                    onChange={(e) => setHoneypotWebsite(e.target.value)}
                    aria-hidden="true"
                    className="hidden"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <label className="space-y-1 font-bold">
                      <span>Contributor Label</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={64}
                        value={reviewerAlias}
                        onChange={(e) => setReviewerAlias(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Department / Ward</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Visit Month (YYYY-MM)</span>
                      <input
                        type="text"
                        required
                        pattern="\d{4}-\d{2}"
                        value={visitMonth}
                        onChange={(e) => setVisitMonth(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <label className="space-y-1 font-bold">
                      <span>Overall (1-5)</span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={overallRating}
                        onChange={(e) => setOverallRating(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Billing (1-5)</span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={billingTransparencyRating}
                        onChange={(e) => setBillingTransparencyRating(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Hygiene (1-5)</span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={hygieneRating}
                        onChange={(e) => setHygieneRating(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Wait (mins)</span>
                      <input
                        type="number"
                        min={0}
                        max={720}
                        value={waitTimeMinutes}
                        onChange={(e) => setWaitTimeMinutes(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>OOP Spend (₹)</span>
                      <input
                        type="number"
                        min={0}
                        value={oopCostInr}
                        onChange={(e) => setOopCostInr(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1 font-bold">
                      <span>What Worked / Capabilities Verified</span>
                      <textarea
                        required
                        minLength={8}
                        maxLength={600}
                        rows={2}
                        value={pros}
                        onChange={(e) => setPros(e.target.value)}
                        placeholder="e.g. Emergency cardiology ICU stabilized immediately; clear itemised estimate before admission."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-medium"
                      />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Watchouts / Referral / Hidden Deposit Cautions</span>
                      <textarea
                        maxLength={600}
                        rows={2}
                        value={cautions}
                        onChange={(e) => setCautions(e.target.value)}
                        placeholder="e.g. Evening diagnostics counter closes early; carry printed lab history for faster triage."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-medium"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
                    <div className="flex flex-wrap gap-4">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={swasthyaSathiHonored}
                          onChange={(e) => setSwasthyaSathiHonored(e.target.checked)}
                        />
                        <span>Swasthya Sathi honored</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pmjayHonored}
                          onChange={(e) => setPmjayHonored(e.target.checked)}
                        />
                        <span>PM-JAY honored</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={staffRespectRating >= 4}
                          onChange={(e) => setStaffRespectRating(e.target.checked ? 5 : 3)}
                        />
                        <span>Respectful family guidance</span>
                      </label>
                      {latestKioskSessionId && (
                        <label className="inline-flex items-center gap-1.5 text-emerald-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={attachLatestKioskSession}
                            onChange={(e) => setAttachLatestKioskSession(e.target.checked)}
                          />
                          <span>Attach active kiosk session proof</span>
                        </label>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-extrabold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>{submitting ? 'Verifying...' : 'Publish Verified Insight'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
