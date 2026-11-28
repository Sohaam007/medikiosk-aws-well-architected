import { useState, lazy, Suspense } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { Activity, Bot } from 'lucide-react';
import { KioskIntakeView } from './views/KioskIntakeView';
import { NanoBanner } from './components/NanoBanner';
import { LandingPage } from './components/LandingPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AssistantDrawer } from './components/assistant';
import { GlobalTooltipProvider } from './components/common';
import { AssistantProvider, useAssistant } from './context';
import { CurrencyProvider } from './context/CurrencyContext';
import { PatientProvider } from './views/medivoyage/patient/PatientContext';
import { PublicLayout } from './layouts/PublicLayout';
import { TopNavigation } from './components/common/TopNavigation';

// Lazy-loaded heavy views and components for optimal initial bundle footprint
const AnatomicalHeartViewer = lazy(() =>
  import('./components/heart-viewer').then((module) => ({
    default: module.AnatomicalHeartViewer,
  }))
);

const MultiDiseaseScreeningPanel = lazy(() =>
  import('./components/MultiDiseaseScreeningPanel').then((module) => ({
    default: module.MultiDiseaseScreeningPanel,
  }))
);

const CampaignDashboard = lazy(() =>
  import('./components/CampaignDashboard').then((module) => ({
    default: module.CampaignDashboard,
  }))
);

const ClinicianQueueView = lazy(() =>
  import('./views/ClinicianQueueView').then((module) => ({
    default: module.ClinicianQueueView,
  }))
);

const DemoWalkthroughView = lazy(() =>
  import('./views/DemoWalkthroughView').then((module) => ({
    default: module.DemoWalkthroughView,
  }))
);

const CommunityHubView = lazy(() =>
  import('./views/CommunityHubView').then((module) => ({
    default: module.CommunityHubView,
  }))
);

const DomesticHubExplorer = lazy(() =>
  import('./views/medivoyage/public').then((module) => ({
    default: module.DomesticHubExplorer,
  }))
);

const MediVoyageLanding = lazy(() =>
  import('./components/medivoyage/MediVoyageLanding').then((module) => ({
    default: module.MediVoyageLanding,
  }))
);

// MediVoyage Public Views
const TreatmentCataloguePage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.TreatmentCataloguePage }))
);
const TreatmentDetailPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.TreatmentDetailPage }))
);
const DestinationsPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.DestinationsPage }))
);
const DestinationDetailPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.DestinationDetailPage }))
);
const HospitalDirectoryPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.HospitalDirectoryPage }))
);
const HospitalProfilePage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.HospitalProfilePage }))
);
const DoctorDirectoryPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.DoctorDirectoryPage }))
);
const DoctorProfilePage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.DoctorProfilePage }))
);
const PackageExplorerPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.PackageExplorerPage }))
);
const ReviewsWallPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.ReviewsWallPage }))
);
const BlogGuidesPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.BlogGuidesPage }))
);
const SearchResultsPage = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.SearchResultsPage }))
);
const StaticPages = lazy(() =>
  import('./views/medivoyage/public').then((m) => ({ default: m.StaticPages }))
);

// MediVoyage Patient Views
const PatientLayout = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.PatientLayout }))
);
const PatientDashboard = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.PatientDashboard }))
);
const CreateCasePage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.CreateCasePage }))
);
const RecordsVaultPage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.RecordsVaultPage }))
);
const QuoteComparisonPage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.QuoteComparisonPage }))
);
const BookingPage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.BookingPage }))
);
const VirtualConsultationPage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.VirtualConsultationPage }))
);
const PatientMessagesPage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.PatientMessagesPage }))
);
const AftercarePage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.AftercarePage }))
);
const PatientProfilePage = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.PatientProfilePage }))
);
const KioskIntakeBridge = lazy(() =>
  import('./views/medivoyage/patient').then((m) => ({ default: m.KioskIntakeBridge }))
);

// MediVoyage Provider / Hospital Operations Views
const HospitalPortalPage = lazy(() =>
  import('./views/medivoyage/provider/HospitalPortalPage').then((m) => ({
    default: m.HospitalPortalPage,
  }))
);
const ProviderLayout = lazy(() =>
  import('./views/medivoyage/provider').then((m) => ({ default: m.ProviderLayout }))
);
const ProviderDashboard = lazy(() =>
  import('./views/medivoyage/provider').then((m) => ({ default: m.ProviderDashboard }))
);
const LeadInboxPage = lazy(() =>
  import('./views/medivoyage/provider').then((m) => ({ default: m.LeadInboxPage }))
);
const QuoteBuilderPage = lazy(() =>
  import('./views/medivoyage/provider').then((m) => ({ default: m.QuoteBuilderPage }))
);
const AppointmentPage = lazy(() =>
  import('./views/medivoyage/provider').then((m) => ({ default: m.AppointmentPage }))
);

function ClinicalLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-1 flex flex-col items-center justify-center min-h-[50vh] p-8 text-center"
    >
      <div className="relative flex items-center justify-center mb-5">
        <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center shadow-lg shadow-sky-500/10">
          <Activity className="w-8 h-8 text-sky-600 animate-pulse" aria-hidden="true" />
        </div>
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-sky-500" />
        </span>
      </div>

      <div className="space-y-1 mb-6">
        <h2 className="text-base sm:text-lg font-semibold text-slate-800 tracking-tight">
          Loading Clinical View
        </h2>
        <p className="text-xs text-slate-500 max-w-sm">
          क्लिनिकल मॉड्यूल लोड हो रहा है · Initializing verified components...
        </p>
      </div>

      <div className="w-full max-w-md space-y-3" aria-hidden="true">
        <div className="h-3.5 bg-slate-200/80 rounded-full w-4/5 mx-auto animate-pulse" />
        <div className="h-3 bg-slate-200/60 rounded-full w-3/5 mx-auto animate-pulse" />
        <div className="h-2.5 bg-slate-200/40 rounded-full w-2/3 mx-auto animate-pulse" />
      </div>

      <span className="sr-only">Loading clinical view, please wait...</span>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const structureFromUrl = searchParams.get('structure');

  const [highlightedStructure, setHighlightedStructure] = useState<string | undefined>(undefined);
  const {
    isOpen: isAssistantOpen,
    openAssistant,
    closeAssistant,
    screeningResult: activeScreening,
    currentStep,
    onHighlightTargets,
  } = useAssistant();

  const handleOpenHeartViewer = (structureId?: string) => {
    setHighlightedStructure(structureId);
    navigate(`/heart-viewer${structureId ? `?structure=${encodeURIComponent(structureId)}` : ''}`);
  };

  const handleOpenAssistant = (screening?: unknown) => {
    openAssistant(screening);
  };

  const isPublicRoot =
    location.pathname === '/' ||
    location.pathname.startsWith('/demo') ||
    location.pathname.startsWith('/walkthrough') ||
    location.pathname.startsWith('/medivoyage') ||
    location.pathname.startsWith('/patient') ||
    location.pathname.startsWith('/provider') ||
    location.pathname.startsWith('/hospital') ||
    location.pathname.startsWith('/for-hospitals') ||
    location.pathname.startsWith('/treatments') ||
    location.pathname.startsWith('/destinations') ||
    location.pathname.startsWith('/hospitals') ||
    location.pathname.startsWith('/doctors') ||
    location.pathname.startsWith('/packages') ||
    location.pathname.startsWith('/reviews') ||
    location.pathname.startsWith('/blog') ||
    location.pathname.startsWith('/search') ||
    location.pathname.startsWith('/how-it-works') ||
    location.pathname.startsWith('/help') ||
    location.pathname.startsWith('/contact') ||
    location.pathname.startsWith('/about') ||
    location.pathname.startsWith('/legal') ||
    location.pathname.startsWith('/privacy') ||
    location.pathname.startsWith('/terms');

  return (
    <div className="mk-app-shell min-h-screen bg-slate-50 font-sans flex flex-col">
      {/* Nano banner hidden only on public root/landing/medivoyage surfaces */}
      {!isPublicRoot && <NanoBanner />}

      {/* Primary Navigation Bar — Medical-Grade Clustered Ecosystem Top Bar */}
      <TopNavigation onOpenAssistant={() => handleOpenAssistant()} />

      {/* Main View Content wrapped in ErrorBoundary and Suspense for crash resilience & code-splitting */}
      <ErrorBoundary key={location.pathname}>
        <Suspense fallback={<ClinicalLoadingFallback />}>
          <Routes>
            {/* Main Hospital Intake & Clinical Triage Root */}
            <Route
              path="/"
              element={
                <LandingPage
                  onStartKiosk={() => navigate('/kiosk')}
                  onOpenClinician={() => navigate('/queue')}
                  onOpenHeartViewer={() => handleOpenHeartViewer('coronary-circulation')}
                  onOpenAssistant={() => handleOpenAssistant()}
                  onOpenDemo={() => navigate('/demo')}
                />
              }
            />

            {/* Guided Interactive Demo Walkthrough Theater */}
            <Route path="/demo" element={<DemoWalkthroughView />} />
            <Route path="/walkthrough" element={<DemoWalkthroughView />} />

            {/* MediVoyage Public Corridor Routes with GlobalHeader and GlobalFooter */}
            <Route element={<PublicLayout onOpenAssistant={() => handleOpenAssistant()} />}>
              <Route path="/medivoyage" element={<MediVoyageLanding />} />
              <Route path="/medivoyage/home" element={<Navigate to="/medivoyage" replace />} />
              <Route path="/medivoyage/domestic" element={<DomesticHubExplorer />} />
              <Route path="/treatments" element={<TreatmentCataloguePage />} />
              <Route path="/treatments/:slug" element={<TreatmentDetailPage />} />
              <Route path="/medivoyage/treatments" element={<Navigate to="/treatments" replace />} />
              <Route path="/destinations" element={<DestinationsPage />} />
              <Route path="/destinations/:country" element={<DestinationDetailPage />} />
              <Route path="/medivoyage/destinations" element={<Navigate to="/destinations" replace />} />
              <Route path="/hospitals" element={<HospitalDirectoryPage />} />
              <Route path="/hospitals/portal" element={<HospitalPortalPage />} />
              <Route path="/hospitals/desk" element={<HospitalPortalPage />} />
              <Route path="/hospitals/login" element={<HospitalPortalPage initialTab="signin" />} />
              <Route path="/hospitals/register" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/hospitals/:slug" element={<HospitalProfilePage />} />
              <Route path="/hospital" element={<Navigate to="/hospitals" replace />} />
              <Route path="/medivoyage/hospitals" element={<Navigate to="/hospitals" replace />} />
              <Route path="/medivoyage/hospital" element={<Navigate to="/hospitals" replace />} />
              <Route path="/doctors" element={<DoctorDirectoryPage />} />
              <Route path="/doctors/:slug" element={<DoctorProfilePage />} />
              <Route path="/medivoyage/doctors" element={<Navigate to="/doctors" replace />} />
              <Route path="/packages" element={<PackageExplorerPage />} />
              <Route path="/medivoyage/packages" element={<Navigate to="/packages" replace />} />
              <Route path="/reviews" element={<ReviewsWallPage />} />
              <Route path="/medivoyage/reviews" element={<Navigate to="/reviews" replace />} />
              <Route path="/blog" element={<BlogGuidesPage />} />
              <Route path="/blog/:slug" element={<BlogGuidesPage />} />
              <Route path="/medivoyage/blog" element={<Navigate to="/blog" replace />} />
              <Route path="/search" element={<SearchResultsPage />} />
              <Route path="/medivoyage/search" element={<Navigate to="/search" replace />} />
              <Route path="/how-it-works" element={<StaticPages view="how-it-works" />} />
              <Route path="/medivoyage/how-it-works" element={<Navigate to="/how-it-works" replace />} />
              <Route path="/help" element={<StaticPages view="help" />} />
              <Route path="/medivoyage/help" element={<Navigate to="/help" replace />} />
              <Route path="/contact" element={<StaticPages view="contact" />} />
              <Route path="/medivoyage/contact" element={<Navigate to="/contact" replace />} />
              <Route path="/about" element={<StaticPages view="about" />} />
              <Route path="/medivoyage/about" element={<Navigate to="/about" replace />} />
              <Route path="/privacy" element={<StaticPages view="legal" />} />
              <Route path="/terms" element={<StaticPages view="legal" />} />
              <Route path="/legal" element={<StaticPages view="legal" />} />
              <Route path="/medivoyage/legal" element={<Navigate to="/legal" replace />} />
              <Route path="/medivoyage/privacy" element={<Navigate to="/privacy" replace />} />
              <Route path="/medivoyage/terms" element={<Navigate to="/terms" replace />} />

              {/* MediVoyage Hospital & Provider Portal Gateway / Onboarding Entry Points */}
              <Route path="/medivoyage/provider" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/provider/portal" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/provider/desk" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/provider/login" element={<HospitalPortalPage initialTab="signin" />} />
              <Route path="/medivoyage/provider/register" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/medivoyage/provider/onboarding" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/hospital-portal" element={<HospitalPortalPage />} />
              <Route path="/hospital/portal" element={<HospitalPortalPage />} />
              <Route path="/hospital-desk" element={<HospitalPortalPage />} />
              <Route path="/hospital/desk" element={<HospitalPortalPage />} />
              <Route path="/hospital-login" element={<HospitalPortalPage initialTab="signin" />} />
              <Route path="/hospital/login" element={<HospitalPortalPage initialTab="signin" />} />
              <Route path="/hospital-register" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/hospital/register" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/for-hospitals" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/for-hospitals" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/hospital-portal" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/hospital/portal" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/hospital-desk" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/hospital/desk" element={<HospitalPortalPage />} />
              <Route path="/provider" element={<HospitalPortalPage />} />
              <Route path="/provider/portal" element={<HospitalPortalPage />} />
              <Route path="/provider/desk" element={<HospitalPortalPage />} />
              <Route path="/provider/login" element={<HospitalPortalPage initialTab="signin" />} />
              <Route path="/provider/register" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/provider/onboarding" element={<HospitalPortalPage initialTab="register" />} />
              <Route path="/providers" element={<HospitalPortalPage />} />
              <Route path="/medivoyage/providers" element={<HospitalPortalPage />} />
            </Route>

            {/* MediVoyage Provider / Hospital Operations Console */}
            <Route element={<ProviderLayout />}>
              <Route path="/medivoyage/provider/dashboard" element={<ProviderDashboard />} />
              <Route path="/medivoyage/provider/leads" element={<LeadInboxPage />} />
              <Route path="/medivoyage/provider/inbox" element={<LeadInboxPage />} />
              <Route path="/medivoyage/provider/quotes" element={<QuoteBuilderPage />} />
              <Route path="/medivoyage/provider/appointments" element={<AppointmentPage />} />
              <Route path="/medivoyage/provider/calendar" element={<AppointmentPage />} />
            </Route>

            {/* Hospital & Provider Operations Direct Aliases & Subpath Fallbacks */}
            <Route path="/provider/dashboard" element={<Navigate to="/medivoyage/provider/dashboard" replace />} />
            <Route path="/provider/leads" element={<Navigate to="/medivoyage/provider/leads" replace />} />
            <Route path="/provider/inbox" element={<Navigate to="/medivoyage/provider/leads" replace />} />
            <Route path="/provider/quotes" element={<Navigate to="/medivoyage/provider/quotes" replace />} />
            <Route path="/provider/appointments" element={<Navigate to="/medivoyage/provider/appointments" replace />} />
            <Route path="/provider/calendar" element={<Navigate to="/medivoyage/provider/appointments" replace />} />
            <Route path="/medivoyage/provider/*" element={<Navigate to="/medivoyage/provider/dashboard" replace />} />
            <Route path="/provider/*" element={<Navigate to="/medivoyage/provider" replace />} />
            <Route path="/providers/*" element={<Navigate to="/medivoyage/provider" replace />} />

            {/* MediVoyage Patient Portal Layout & Routes */}
            <Route path="/medivoyage/patient" element={<PatientLayout />}>
              <Route index element={<Navigate to="/medivoyage/patient/dashboard" replace />} />
              <Route path="dashboard" element={<PatientDashboard />} />
              <Route path="cases/new" element={<CreateCasePage />} />
              <Route path="records" element={<RecordsVaultPage />} />
              <Route path="quotes" element={<QuoteComparisonPage />} />
              <Route path="bookings" element={<BookingPage />} />
              <Route path="consultations" element={<VirtualConsultationPage />} />
              <Route path="messages" element={<PatientMessagesPage />} />
              <Route path="aftercare" element={<AftercarePage />} />
              <Route path="profile" element={<PatientProfilePage />} />
            </Route>

            {/* Patient Portal Aliases */}
            <Route path="/patient" element={<Navigate to="/medivoyage/patient/dashboard" replace />} />
            <Route path="/patient/dashboard" element={<Navigate to="/medivoyage/patient/dashboard" replace />} />
            <Route path="/patient/vault" element={<Navigate to="/medivoyage/patient/records" replace />} />
            <Route path="/patient/records" element={<Navigate to="/medivoyage/patient/records" replace />} />
            <Route path="/patient/cases/new" element={<Navigate to="/medivoyage/patient/cases/new" replace />} />
            <Route path="/patient/quotes" element={<Navigate to="/medivoyage/patient/quotes" replace />} />
            <Route path="/patient/bookings" element={<Navigate to="/medivoyage/patient/bookings" replace />} />
            <Route path="/patient/consultations" element={<Navigate to="/medivoyage/patient/consultations" replace />} />
            <Route path="/patient/messages" element={<Navigate to="/medivoyage/patient/messages" replace />} />
            <Route path="/patient/profile" element={<Navigate to="/medivoyage/patient/profile" replace />} />
            <Route path="/medivoyage/kiosk-bridge" element={<KioskIntakeBridge />} />

            {/* Preserved Route: /kiosk (KioskIntakeView) & Backward-Compatible Aliases */}
            <Route
              path="/kiosk"
              element={
                <main className="flex-1">
                  <KioskIntakeView
                    onInspect3d={(_vessel) => handleOpenHeartViewer('coronary-circulation')}
                    onOpenAssistant={handleOpenAssistant}
                  />
                </main>
              }
            />
            <Route path="/intake" element={<Navigate to="/kiosk" replace />} />
            <Route path="/body-map" element={<Navigate to="/kiosk" replace />} />

            {/* Preserved Route: /queue & /clinician (ClinicianQueueView) & Doctor Alias */}
            <Route
              path="/queue"
              element={
                <main className="flex-1">
                  <ClinicianQueueView
                    onSwitchToKiosk={() => navigate('/kiosk')}
                    onOpenAssistant={() => handleOpenAssistant()}
                  />
                </main>
              }
            />
            <Route path="/clinician" element={<Navigate to="/queue" replace />} />
            <Route path="/doctor" element={<Navigate to="/queue" replace />} />

            {/* Preserved Route: /heart-viewer (AnatomicalHeartViewer) */}
            <Route
              path="/heart-viewer"
              element={
                <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
                  <div className="mk-glass-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 border border-sky-300/60 backdrop-blur-sm">
                          Track B · F-008
                        </span>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                          3D Anatomical Heart & Hemodynamic Simulator
                        </h1>
                      </div>
                      <p className="text-xs sm:text-sm font-normal text-slate-500 mt-1">
                        Multi-mesh PBR myocardial model with synchronized P-QRS-T lead II ECG telemetry, clinical chamber pressures, and coronary circulation inspection.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/kiosk')}
                      className="mk-button mk-button-secondary min-h-[48px] text-xs py-2 px-4 cursor-pointer"
                    >
                      Back to Patient Kiosk
                    </button>
                  </div>
                  <AnatomicalHeartViewer
                    highlightedStructureId={(structureFromUrl || highlightedStructure) ?? undefined}
                  />
                </main>
              }
            />

            {/* Preserved Route: /multidisease (MultiDiseaseScreeningPanel) */}
            <Route
              path="/multidisease"
              element={
                <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
                  <div className="mk-glass-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-300/60 backdrop-blur-sm">
                          Track B · F-016
                        </span>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                          Multi-Disease Screening & Calibrated Explanation Overlays
                        </h1>
                      </div>
                      <p className="text-xs sm:text-sm font-normal text-slate-500 mt-1">
                        Calibrated multi-organ risk assessment across Cardiovascular, Metabolic (Diabetes), Respiratory (COPD), and Cognitive screening with 2D/3D progressive enhancements and deterministic safety vetoes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/kiosk')}
                      className="mk-button mk-button-secondary min-h-[48px] text-xs py-2 px-4 cursor-pointer"
                    >
                      Back to Patient Kiosk
                    </button>
                  </div>
                  <MultiDiseaseScreeningPanel />
                </main>
              }
            />

            {/* Preserved Route: /campaign (CampaignDashboard) */}
            <Route
              path="/campaign"
              element={
                <main className="flex-1">
                  <CampaignDashboard onSelectCampaignForIntake={() => navigate('/kiosk')} />
                </main>
              }
            />

            {/* Verified Community Hospital Insights Hub & Corridor Comparator */}
            <Route
              path="/community"
              element={
                <main className="flex-1">
                  <CommunityHubView />
                </main>
              }
            />
            <Route path="/hospitals/insights" element={<Navigate to="/community" replace />} />

            {/* Fallback to root */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>

      {/* Floating AI Health Assistant Trigger */}
      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => handleOpenAssistant()}
          aria-label="Open Multilingual AI Intake & Explanation Assistant"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex items-center gap-2 rounded-full bg-[#0A0D14] hover:bg-slate-800 border-2 border-slate-700 px-3.5 py-2.5 text-xs font-extrabold text-white shadow-xl hover:scale-105 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 min-h-[48px] min-w-[48px] cursor-pointer"
        >
          <Bot className="h-4 w-4 text-sky-300" aria-hidden="true" />
          <span className="hidden sm:inline">AyushSathi AI</span>
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      )}

      {/* Multilingual AI Assistant Drawer */}
      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={closeAssistant}
        screeningResult={activeScreening}
        currentStep={currentStep}
        audience={
          location.pathname === '/queue' || location.pathname === '/clinician'
            ? 'clinician'
            : 'patient'
        }
        onHighlightTargets={(targets, sceneId) => {
          if (onHighlightTargets) {
            onHighlightTargets(targets, sceneId);
          } else {
            handleOpenHeartViewer('coronary-circulation');
          }
          closeAssistant();
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter
      basename={
        import.meta.env.BASE_URL === '/'
          ? '/'
          : import.meta.env.BASE_URL.replace(/\/+$/, '')
      }
    >
      <CurrencyProvider>
        <PatientProvider>
          <GlobalTooltipProvider>
            <AssistantProvider>
              <AppShell />
            </AssistantProvider>
          </GlobalTooltipProvider>
        </PatientProvider>
      </CurrencyProvider>
    </BrowserRouter>
  );
}

export default App;
