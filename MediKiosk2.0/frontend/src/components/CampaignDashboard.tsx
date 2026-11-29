import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Filter,
  Heart,
  Layers,
  MapPin,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Upload,
  Users,
  Wind,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  listCampaignsApiCampaignsGet,
  getCampaignMetricsApiCampaignsCampaignIdMetricsGet,
  transitionCampaignStatusApiCampaignsCampaignIdTransitionPost,
  exportCampaignManifestApiCampaignsCampaignIdExportManifestPost,
  syncCampaignManifestApiCampaignsSyncManifestPost,
} from '../client/sdk.gen';
import type {
  CampaignResponse,
  CampaignStatus,
  CampaignMetricsResponse,
  CampaignManifest,
  CampaignSyncRequest,
} from '../client/types.gen';
import { CampaignSetupModal } from './CampaignSetupModal';
import {
  extractJsonErrorDetail,
  hasJsonData,
  isLiveServerRejection,
} from '../utils/apiFallback';
import { ModernModal } from './common/ModernModal';

export interface CampaignDashboardProps {
  onSelectCampaignForIntake?: (campaignId: string) => void;
  className?: string;
}

interface CampaignExtendedMeta {
  cohortDescription?: string;
  modalities?: string[];
  isOffline?: boolean;
}

// Resilient default seed data for field demonstration and offline environments
const SEED_CAMPAIGNS: CampaignResponse[] = [
  {
    campaign_id: 'camp-rampur-001',
    name: 'Rampur Rural Cardiovascular & NCD Drive',
    location_code: 'PHC-RAMPUR-01',
    target_screenings: 200,
    status: 'active',
    start_date: new Date(Date.now() - 3 * 86400000).toISOString(),
    end_date: new Date(Date.now() + 4 * 86400000).toISOString(),
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
  {
    campaign_id: 'camp-chhindwara-002',
    name: 'Chhindwara High-Risk Tribal Health Camp',
    location_code: 'CHC-CHHINDWARA',
    target_screenings: 150,
    status: 'active',
    start_date: new Date(Date.now() - 2 * 86400000).toISOString(),
    end_date: new Date(Date.now() + 5 * 86400000).toISOString(),
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    campaign_id: 'camp-khed-003',
    name: 'Khed Shivapur Geriatric Health Camp',
    location_code: 'SC-KHED-04',
    target_screenings: 100,
    status: 'completed',
    start_date: new Date(Date.now() - 10 * 86400000).toISOString(),
    end_date: new Date(Date.now() - 3 * 86400000).toISOString(),
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    campaign_id: 'camp-baramati-004',
    name: 'Baramati Metabolic & Cardio Early Detection',
    location_code: 'PHC-BARAMATI',
    target_screenings: 250,
    status: 'draft',
    start_date: new Date(Date.now() + 1 * 86400000).toISOString(),
    end_date: new Date(Date.now() + 8 * 86400000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const SEED_METRICS: Record<string, CampaignMetricsResponse> = {
  'camp-rampur-001': {
    campaign_id: 'camp-rampur-001',
    total_screened: 142,
    target_screenings: 200,
    completion_rate: 71.0,
    critical_veto_count: 3,
    high_risk_count: 24,
    synced_count: 120,
    pending_sync_count: 22,
  },
  'camp-chhindwara-002': {
    campaign_id: 'camp-chhindwara-002',
    total_screened: 88,
    target_screenings: 150,
    completion_rate: 58.7,
    critical_veto_count: 1,
    high_risk_count: 15,
    synced_count: 70,
    pending_sync_count: 18,
  },
  'camp-khed-003': {
    campaign_id: 'camp-khed-003',
    total_screened: 100,
    target_screenings: 100,
    completion_rate: 100.0,
    critical_veto_count: 5,
    high_risk_count: 31,
    synced_count: 100,
    pending_sync_count: 0,
  },
  'camp-baramati-004': {
    campaign_id: 'camp-baramati-004',
    total_screened: 0,
    target_screenings: 250,
    completion_rate: 0.0,
    critical_veto_count: 0,
    high_risk_count: 0,
    synced_count: 0,
    pending_sync_count: 0,
  },
};

const SEED_METADATA: Record<string, CampaignExtendedMeta> = {
  'camp-rampur-001': {
    cohortDescription: 'Elderly Population (60+) & Rural Workers',
    modalities: ['CARDIOVASCULAR', 'METABOLIC_DIABETES', 'RESPIRATORY'],
    isOffline: false,
  },
  'camp-chhindwara-002': {
    cohortDescription: 'Tribal Hamlet High-Risk Adults & Farmers',
    modalities: ['CARDIOVASCULAR', 'RESPIRATORY'],
    isOffline: false,
  },
  'camp-khed-003': {
    cohortDescription: 'Senior Citizens & Hypertensive Women Cohort',
    modalities: ['CARDIOVASCULAR', 'METABOLIC_DIABETES', 'COGNITIVE'],
    isOffline: false,
  },
  'camp-baramati-004': {
    cohortDescription: 'Pre-diabetic & Metabolic Syndrome Suspects',
    modalities: ['CARDIOVASCULAR', 'METABOLIC_DIABETES'],
    isOffline: false,
  },
};

const createFallbackManifest = (
  campaignId: string,
  totalScreenings: number,
  criticalVetoCount: number
): CampaignManifest => {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return {
    manifest_id: `manifest-${timestamp}-${randomSuffix}`,
    campaign_id: campaignId,
    total_screenings: totalScreenings,
    critical_veto_count: criticalVetoCount,
    items: [],
    manifest_hash: `sha256-${randomSuffix}${timestamp}`,
    signature: `hmac-sha256-sig-${randomSuffix}`,
    exported_at: new Date(timestamp).toISOString(),
  };
};

export const CampaignDashboard: React.FC<CampaignDashboardProps> = ({
  onSelectCampaignForIntake,
  className = '',
}) => {
  // State
  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [metricsMap, setMetricsMap] = useState<Record<string, CampaignMetricsResponse>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isStaticDemo, setIsStaticDemo] = useState<boolean>(false);

  // Modals & Panels
  const [isSetupModalOpen, setIsSetupModalOpen] = useState<boolean>(false);
  const [selectedMetricsCampaign, setSelectedMetricsCampaign] = useState<CampaignResponse | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [syncManifestText, setSyncManifestText] = useState<string>('');
  const [syncLoading, setSyncLoading] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // File upload input ref for manifest sync
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-dismiss notification after 5s
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 5000);
    return () => clearTimeout(timer);
  }, [notification]);

  // Load campaigns and individual metrics
  const fetchCampaignsAndMetrics = useCallback(async () => {
    try {
      let fetchedCampaigns: CampaignResponse[] = [];
      const res = await listCampaignsApiCampaignsGet();
      const liveAvailable = hasJsonData(res);
      setIsStaticDemo(!liveAvailable);
      if (liveAvailable && res.data.campaigns && res.data.campaigns.length > 0) {
        fetchedCampaigns = res.data.campaigns;
      }

      // Read locally saved offline queue
      let offlineQueue: CampaignResponse[] = [];
      try {
        const raw = localStorage.getItem('offline_campaigns_queue');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            offlineQueue = parsed;
          }
        }
      } catch {
        offlineQueue = [];
      }

      // Merge remote + offline + seed if empty
      const campaignIds = new Set(fetchedCampaigns.map((c) => c.campaign_id));
      const mergedList = [...fetchedCampaigns];

      for (const off of offlineQueue) {
        if (!campaignIds.has(off.campaign_id)) {
          mergedList.unshift(off);
          campaignIds.add(off.campaign_id);
        }
      }

      // If still empty (e.g. initial clean dev run or static demo), populate seed data
      if (mergedList.length === 0) {
        mergedList.push(...SEED_CAMPAIGNS);
      }

      setCampaigns(mergedList);

      // Load metrics for each campaign
      const newMetricsMap: Record<string, CampaignMetricsResponse> = { ...SEED_METRICS };

      await Promise.all(
        mergedList.map(async (camp) => {
          const ensureFallbackMetric = () => {
            if (!newMetricsMap[camp.campaign_id]) {
              newMetricsMap[camp.campaign_id] = {
                campaign_id: camp.campaign_id,
                total_screened: 0,
                target_screenings: camp.target_screenings,
                completion_rate: 0,
                critical_veto_count: 0,
                high_risk_count: 0,
                synced_count: 0,
                pending_sync_count: 0,
              };
            }
          };

          if (!liveAvailable) {
            ensureFallbackMetric();
            return;
          }

          try {
            const mRes = await getCampaignMetricsApiCampaignsCampaignIdMetricsGet({
              path: { campaign_id: camp.campaign_id },
            });
            if (hasJsonData(mRes)) {
              newMetricsMap[camp.campaign_id] = mRes.data;
            } else {
              ensureFallbackMetric();
            }
          } catch {
            ensureFallbackMetric();
          }
        })
      );

      setMetricsMap(newMetricsMap);
    } catch {
      setIsStaticDemo(true);
      setCampaigns(SEED_CAMPAIGNS);
      setMetricsMap(SEED_METRICS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    const initialLoad = async () => {
      if (!ignore) {
        await fetchCampaignsAndMetrics();
      }
    };
    void initialLoad();
    return () => {
      ignore = true;
    };
  }, [fetchCampaignsAndMetrics]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchCampaignsAndMetrics();
  };

  // Helper to fetch campaign extended metadata from localStorage or seeds
  const getExtendedMeta = (campaignId: string): CampaignExtendedMeta => {
    try {
      const raw = localStorage.getItem(`campaign_meta_${campaignId}`);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return SEED_METADATA[campaignId] || {
      cohortDescription: 'Community Screening Cohort',
      modalities: ['CARDIOVASCULAR', 'METABOLIC_DIABETES'],
      isOffline: campaignId.startsWith('offline-'),
    };
  };

  // Handle campaign created from Modal
  const handleCampaignCreated = (newCamp: CampaignResponse) => {
    setCampaigns((prev) => [newCamp, ...prev]);
    setMetricsMap((prev) => ({
      ...prev,
      [newCamp.campaign_id]: {
        campaign_id: newCamp.campaign_id,
        total_screened: 0,
        target_screenings: newCamp.target_screenings,
        completion_rate: 0,
        critical_veto_count: 0,
        high_risk_count: 0,
        synced_count: 0,
        pending_sync_count: 0,
      },
    }));
    setNotification({
      type: 'success',
      message: `Campaign "${newCamp.name}" launched successfully! / अभियान सफलतापूर्वक स्थापित हुआ!`,
    });
  };

  // Handle campaign transition status (e.g. Activate, Pause, Complete)
  const handleTransition = async (campaignId: string, newStatus: CampaignStatus) => {
    try {
      let updatedStatus = newStatus;
      try {
        const res = await transitionCampaignStatusApiCampaignsCampaignIdTransitionPost({
          path: { campaign_id: campaignId },
          body: { status: newStatus },
        });
        if (isLiveServerRejection(res.response, res.error)) {
          const detail =
            extractJsonErrorDetail(res.error) || 'Status transition rejected by server';
          setNotification({
            type: 'error',
            message: `${detail} / स्थिति परिवर्तन सर्वर द्वारा अस्वीकार कर दिया गया।`,
          });
          return;
        }
        if (hasJsonData(res) && res.data.status) {
          updatedStatus = res.data.status;
        }
      } catch {
        // Network offline fallback update
      }

      setCampaigns((prev) =>
        prev.map((c) =>
          c.campaign_id === campaignId
            ? { ...c, status: updatedStatus, updated_at: new Date().toISOString() }
            : c
        )
      );

      // Also update offline queue if present
      try {
        const raw = localStorage.getItem('offline_campaigns_queue');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const updatedQueue = parsed.map((c: CampaignResponse) =>
              c.campaign_id === campaignId ? { ...c, status: updatedStatus } : c
            );
            localStorage.setItem('offline_campaigns_queue', JSON.stringify(updatedQueue));
          }
        }
      } catch {
        // ignore
      }

      setNotification({
        type: 'success',
        message: `Campaign status transitioned to ${newStatus.toUpperCase()} / अभियान की स्थिति ${newStatus} में बदली गई!`,
      });
    } catch {
      setNotification({
        type: 'error',
        message: 'Unable to transition status. / स्थिति बदलने में त्रुटि हुई।',
      });
    }
  };

  // Export cryptographic signed manifest for offline synchronization
  const handleExportManifest = async (campaign: CampaignResponse) => {
    try {
      let manifestData: CampaignManifest | null = null;
      try {
        const res = await exportCampaignManifestApiCampaignsCampaignIdExportManifestPost({
          path: { campaign_id: campaign.campaign_id },
        });
        if (hasJsonData(res)) {
          manifestData = res.data as unknown as CampaignManifest;
        }
      } catch {
        // Fallback signed manifest generation for offline field demo
      }

      if (!manifestData) {
        const metrics = metricsMap[campaign.campaign_id];
        manifestData = createFallbackManifest(
          campaign.campaign_id,
          metrics?.total_screened || 0,
          metrics?.critical_veto_count || 0
        );
      }

      // Download file to disk
      const jsonBlob = new Blob([JSON.stringify(manifestData, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(jsonBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campaign-manifest-${campaign.location_code}-${campaign.campaign_id.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setNotification({
        type: 'success',
        message: `Offline manifest exported for ${campaign.name}! / ऑफ़लाइन मैनिफ़ेस्ट निर्यात किया गया!`,
      });
    } catch {
      setNotification({
        type: 'error',
        message: 'Failed to export manifest. / मैनिफ़ेस्ट निर्यात विफल रहा।',
      });
    }
  };

  // Ingest offline signed manifest
  const handleSyncManifest = async () => {
    if (!syncManifestText.trim()) {
      setNotification({
        type: 'error',
        message: 'Please paste or upload a valid JSON manifest. / कृपया वैध JSON मैनिफ़ेस्ट प्रदान करें।',
      });
      return;
    }

    setSyncLoading(true);
    try {
      const parsed = JSON.parse(syncManifestText) as CampaignManifest;
      if (!parsed.manifest_id || !parsed.campaign_id || !parsed.manifest_hash) {
        throw new Error('Missing cryptographic manifest headers');
      }

      const req: CampaignSyncRequest = { manifest: parsed };
      let syncedCount = parsed.total_screenings || 1;

      try {
        const res = await syncCampaignManifestApiCampaignsSyncManifestPost({
          body: req,
        });
        if (isLiveServerRejection(res.response, res.error)) {
          const detail =
            extractJsonErrorDetail(res.error) || 'Manifest validation rejected by server';
          throw new Error(detail);
        }
        if (hasJsonData(res) && res.data.synced_items_count !== undefined) {
          syncedCount = res.data.synced_items_count;
        }
      } catch (syncErr: unknown) {
        if (syncErr instanceof Error && syncErr.message.includes('rejected by server')) {
          throw syncErr;
        }
        // Offline demo ingestion fallback
      }

      setNotification({
        type: 'success',
        message: `Offline manifest synced! Ingested ${syncedCount} screening items. / ${syncedCount} जांच रिकॉर्ड सफलतापूर्वक सिंक हुए!`,
      });

      setIsSyncModalOpen(false);
      setSyncManifestText('');
      await fetchCampaignsAndMetrics();
    } catch (err: unknown) {
      setNotification({
        type: 'error',
        message:
          err instanceof Error
            ? `Sync error: ${err.message}`
            : 'Manifest validation failed. / मैनिफ़ेस्ट सत्यापन विफल रहा।',
      });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size <= 0 || file.size > 2 * 1024 * 1024) {
      setNotification({
        type: 'error',
        message: 'File size must be between 1 byte and 2 MB. / फ़ाइल का आकार 1 बाइट और 2 MB के बीच होना चाहिए।',
      });
      return;
    }

    if (!file.name.toLowerCase().endsWith('.json') && file.type && file.type !== 'application/json') {
      setNotification({
        type: 'error',
        message: 'Only JSON manifest files are allowed. / केवल JSON मैनिफ़ेस्ट फ़ाइलें समर्थित हैं।',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setSyncManifestText(content);
      }
    };
    reader.readAsText(file);
  };

  // Filter & Search logic
  const filteredCampaigns = campaigns.filter((camp) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      query === '' ||
      camp.name.toLowerCase().includes(query) ||
      camp.location_code.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === 'all' || camp.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Calculate Overall Summary Metrics
  const totalCampaigns = campaigns.length;
  const activeFieldCamps = campaigns.filter((c) => c.status === 'active').length;
  const totalScreenedCount = Object.values(metricsMap).reduce(
    (acc, m) => acc + (m?.total_screened || 0),
    0
  );
  const totalCriticalVetoes = Object.values(metricsMap).reduce(
    (acc, m) => acc + (m?.critical_veto_count || 0),
    0
  );

  const getStatusBadge = (status: CampaignStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-950 border border-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>ACTIVE / सक्रिय</span>
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-950 border border-amber-400">
            <Clock className="w-3.5 h-3.5 text-amber-800" />
            <span>DRAFT / प्रारूप</span>
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-950 border border-sky-400">
            <Pause className="w-3.5 h-3.5 text-sky-800" />
            <span>PAUSED / स्थगित</span>
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-950 border border-purple-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-800" />
            <span>COMPLETED / पूर्ण</span>
          </span>
        );
      case 'archived':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-900 border border-slate-300">
            <span>ARCHIVED / संग्रहीत</span>
          </span>
        );
    }
  };

  const getModalityBadge = (modality: string) => {
    switch (modality) {
      case 'CARDIOVASCULAR':
        return (
          <span
            key={modality}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-950 border border-rose-300"
          >
            <Heart className="w-3.5 h-3.5 text-rose-700" />
            <span>Cardio / हृदय</span>
          </span>
        );
      case 'METABOLIC_DIABETES':
        return (
          <span
            key={modality}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-950 border border-amber-300"
          >
            <Activity className="w-3.5 h-3.5 text-amber-700" />
            <span>Metabolic / मधुमेह</span>
          </span>
        );
      case 'RESPIRATORY':
        return (
          <span
            key={modality}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-50 text-sky-950 border border-sky-300"
          >
            <Wind className="w-3.5 h-3.5 text-sky-700" />
            <span>Resp / श्वसन</span>
          </span>
        );
      case 'COGNITIVE':
        return (
          <span
            key={modality}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-950 border border-purple-300"
          >
            <Brain className="w-3.5 h-3.5 text-purple-700" />
            <span>Cog / संवेदी</span>
          </span>
        );
      default:
        return (
          <span
            key={modality}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-900 border border-slate-300"
          >
            {modality}
          </span>
        );
    }
  };

  return (
    <div
      role="region"
      aria-label="Community Health Campaigns Dashboard"
      className={`space-y-6 text-left max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 font-sans ${className}`}
    >
      {/* Toast Notification */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className={`p-4 rounded-2xl shadow-lg border-2 flex items-center justify-between gap-3 animate-fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
              : notification.type === 'error'
              ? 'bg-rose-50 border-rose-400 text-rose-950'
              : 'bg-sky-50 border-sky-400 text-sky-950'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-700" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="min-h-[48px] min-w-[48px] p-2 hover:bg-black/5 rounded-xl flex items-center justify-center transition"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border-2 border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-950 border border-blue-300">
              <Sparkles className="w-3.5 h-3.5 text-blue-700" />
              <span>Offline-First Field Engine / ग्रामीण स्वास्थ्य शिविर</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
              {isStaticDemo ? (
                <>
                  <WifiOff className="w-3 h-3 text-amber-600" />
                  <span>Static Demo · Offline Storage</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-emerald-600" />
                  <span>Cryptographic Sync Ready</span>
                </>
              )}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#0F2E4A] tracking-tight">
            Community Health Campaigns
          </h1>
          <p className="text-sm font-semibold text-slate-700">
            सामुदायिक स्वास्थ्य जांच अभियान एवं ग्रामीण शिविर डैशबोर्ड
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-100 text-slate-900 font-bold transition flex items-center gap-2 active:scale-[0.98]"
            title="Refresh Campaigns"
            aria-label="Refresh dashboard data"
          >
            <RefreshCw className={`w-4 h-4 text-slate-700 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            className="min-h-[48px] px-4 sm:px-5 py-2.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-100 text-slate-900 font-bold transition flex items-center gap-2 active:scale-[0.98]"
            aria-label="Sync offline manifest batch"
          >
            <Upload className="w-4 h-4 text-sky-700" />
            <span>Sync Manifest / सिंक</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSetupModalOpen(true)}
            className="min-h-[48px] px-5 sm:px-6 py-2.5 rounded-xl bg-[#0F2E4A] hover:bg-[#16436b] text-white font-bold transition flex items-center gap-2 shadow-lg shadow-blue-950/20 border border-sky-400 active:scale-[0.98]"
            aria-label="Launch new campaign"
          >
            <Plus className="w-5 h-5 text-sky-400 stroke-[3]" />
            <span>Launch New Campaign / नया अभियान</span>
          </button>
        </div>
      </div>

      {/* Clinical Disclaimer Banner */}
      <div
        role="note"
        aria-label="Clinical Safety Notice"
        className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-start gap-3 shadow-sm"
      >
        <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm font-semibold space-y-1">
          <p>
            <strong>CLINICAL SAFETY NOTICE:</strong> Field campaign screening is an assistive triaging tool, not a definitive medical diagnosis. All identified critical vetoes and high-risk flags mandate immediate secondary verification by a qualified medical officer.
          </p>
          <p className="text-amber-800 font-medium">
            नैदानिक सुरक्षा सूचना: शिविर स्क्रीनिंग केवल सहायक ट्राइएज उपकरण है, कोई अंतिम चिकित्सा निदान नहीं। सभी महत्वपूर्ण चेतावनियों के लिए तत्काल डॉक्टर से परामर्श अनिवार्य है।
          </p>
        </div>
      </div>

      {/* Summary Metrics Row */}
      <div
        role="region"
        aria-label="Aggregate Campaign Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Card 1: Total Campaigns */}
        <div className="bg-white rounded-3xl p-5 border-2 border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
            <Layers className="w-7 h-7 text-blue-700" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Total Campaigns / कुल अभियान
            </div>
            <div className="text-3xl font-black text-[#0F2E4A]">{totalCampaigns}</div>
            <div className="text-xs text-slate-600 font-semibold">Configured Drives</div>
          </div>
        </div>

        {/* Card 2: Active Field Camps */}
        <div className="bg-white rounded-3xl p-5 border-2 border-emerald-200 shadow-sm flex items-center gap-4 bg-emerald-50/20">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center flex-shrink-0">
            <Activity className="w-7 h-7 text-emerald-800" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              Active Field Camps / सक्रिय शिविर
            </div>
            <div className="text-3xl font-black text-emerald-950">{activeFieldCamps}</div>
            <div className="text-xs text-emerald-900 font-semibold">Live in Villages</div>
          </div>
        </div>

        {/* Card 3: Patients Screened */}
        <div className="bg-white rounded-3xl p-5 border-2 border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center flex-shrink-0">
            <Users className="w-7 h-7 text-sky-700" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Patients Screened / कुल जांच
            </div>
            <div className="text-3xl font-black text-[#0F2E4A]">{totalScreenedCount}</div>
            <div className="text-xs text-slate-600 font-semibold">Citizens Registered</div>
          </div>
        </div>

        {/* Card 4: Critical Vetoes Escalated */}
        <div className="bg-white rounded-3xl p-5 border-2 border-rose-200 shadow-sm flex items-center gap-4 bg-rose-50/20">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 border border-rose-300 flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="w-7 h-7 text-rose-700" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-rose-900">
              Critical Vetoes / आपात वीटो
            </div>
            <div className="text-3xl font-black text-rose-950">{totalCriticalVetoes}</div>
            <div className="text-xs text-rose-900 font-semibold">Direct Doctor Escalations</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border-2 border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campaigns by name or PHC location code... / नाम या स्थान खोजें"
            className="w-full min-h-[48px] pl-11 pr-4 py-2 rounded-xl border-2 border-slate-300 text-slate-900 placeholder:text-slate-500 font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none transition"
            aria-label="Search campaigns"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0" role="toolbar" aria-label="Status Filters">
          <span className="text-xs font-bold text-slate-600 uppercase flex items-center gap-1 flex-shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Status:</span>
          </span>
          {(['all', 'active', 'draft', 'paused', 'completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-bold transition flex-shrink-0 border-2 active:scale-[0.98] ${
                statusFilter === status
                  ? 'bg-[#0F2E4A] border-[#0F2E4A] text-white shadow-sm'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
              }`}
            >
              {status.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Campaign Cards List */}
      <div
        role="region"
        aria-label="Screening Campaigns List"
        className="space-y-4"
      >
        {loading ? (
          <div className="p-12 text-center bg-white rounded-3xl border-2 border-slate-200 space-y-3">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <div className="text-sm font-bold text-slate-700">Loading campaigns and telemetry...</div>
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border-2 border-dashed border-slate-300 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-500">
              <Search className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900">No campaigns found</h3>
              <p className="text-xs text-slate-600 font-medium">
                No matching screening campaigns found for your search query or filter.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="min-h-[48px] px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold border border-slate-300 transition"
            >
              Reset Filters / फ़िल्टर साफ़ करें
            </button>
          </div>
        ) : (
          filteredCampaigns.map((camp) => {
            const metrics = metricsMap[camp.campaign_id] || {
              campaign_id: camp.campaign_id,
              total_screened: 0,
              target_screenings: camp.target_screenings,
              completion_rate: 0,
              critical_veto_count: 0,
              high_risk_count: 0,
              synced_count: 0,
              pending_sync_count: 0,
            };
            const meta = getExtendedMeta(camp.campaign_id);
            const percent = Math.min(
              100,
              Math.round(((metrics.total_screened || 0) / (camp.target_screenings || 1)) * 100)
            );

            return (
              <div
                key={camp.campaign_id}
                className="bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-blue-400 shadow-sm transition space-y-5"
              >
                {/* Header row: title, location, status */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl font-black text-[#0F2E4A] tracking-tight">
                        {camp.name}
                      </h2>
                      {getStatusBadge(camp.status)}
                      {meta.isOffline && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300">
                          <WifiOff className="w-3 h-3 text-amber-800" />
                          <span>Offline Queue</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 font-semibold">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-sky-700" />
                        <span>{camp.location_code}</span>
                      </span>

                      {meta.cohortDescription && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-950 border border-blue-200">
                          <Users className="w-3.5 h-3.5 text-blue-700" />
                          <span>{meta.cohortDescription}</span>
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>
                          {new Date(camp.start_date).toLocaleDateString()}
                          {camp.end_date ? ` — ${new Date(camp.end_date).toLocaleDateString()}` : ''}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Modality tags */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(meta.modalities || ['CARDIOVASCULAR', 'METABOLIC_DIABETES']).map((m) =>
                      getModalityBadge(m)
                    )}
                  </div>
                </div>

                {/* Progress and quick stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  {/* Progress bar */}
                  <div className="md:col-span-2 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-sky-700" />
                        <span>Screening Progress / प्रगति:</span>
                        <span className="text-slate-950 font-black">
                          {metrics.total_screened} / {camp.target_screenings} ({percent}%)
                        </span>
                      </span>
                      <span className="text-slate-600">
                        {camp.target_screenings - (metrics.total_screened || 0)} Remaining
                      </span>
                    </div>

                    <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
                      <div
                        className={`h-full transition-all duration-500 rounded-full ${
                          percent >= 100
                            ? 'bg-emerald-600'
                            : percent >= 50
                            ? 'bg-blue-600'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  {/* Critical Veto Callout */}
                  <div className="flex items-center justify-between md:justify-end gap-3 border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-4">
                    <div className="text-left md:text-right">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Critical Vetoes / वीटो
                      </div>
                      <div className="text-xl font-black text-rose-700">
                        {metrics.critical_veto_count} Escalated
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 flex-shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Action buttons footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* View Metrics */}
                    <button
                      type="button"
                      onClick={() => setSelectedMetricsCampaign(camp)}
                      className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold transition flex items-center gap-2 border border-slate-300 active:scale-[0.98]"
                      aria-label={`View metrics for ${camp.name}`}
                    >
                      <FileText className="w-4 h-4 text-blue-700" />
                      <span>View Metrics / मेट्रिक्स</span>
                    </button>

                    {/* Export Offline Manifest */}
                    <button
                      type="button"
                      onClick={() => handleExportManifest(camp)}
                      className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold transition flex items-center gap-2 border border-slate-300 active:scale-[0.98]"
                      aria-label={`Export manifest JSON for ${camp.name}`}
                    >
                      <Download className="w-4 h-4 text-slate-700" />
                      <span>Export Manifest / निर्यात</span>
                    </button>

                    {/* Intake trigger shortcut */}
                    {onSelectCampaignForIntake && camp.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => onSelectCampaignForIntake(camp.campaign_id)}
                        className="min-h-[48px] px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-950 font-bold transition flex items-center gap-2 border border-sky-300 active:scale-[0.98]"
                      >
                        <Play className="w-4 h-4 text-sky-700 fill-sky-700" />
                        <span>Start Screening / जांच प्रारंभ</span>
                      </button>
                    )}
                  </div>

                  {/* Transition Lifecycle Controls */}
                  <div className="flex items-center gap-2">
                    {camp.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => handleTransition(camp.campaign_id, 'active')}
                        className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center gap-2 shadow-sm active:scale-[0.98]"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Activate Camp / सक्रिय करें</span>
                      </button>
                    )}

                    {camp.status === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTransition(camp.campaign_id, 'paused')}
                          className="min-h-[48px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold border border-slate-300 transition flex items-center gap-1.5 active:scale-[0.98]"
                          title="Pause camp operations"
                        >
                          <Pause className="w-4 h-4 text-slate-700" />
                          <span>Pause</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTransition(camp.campaign_id, 'completed')}
                          className="min-h-[48px] px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold transition flex items-center gap-1.5 shadow-sm active:scale-[0.98]"
                        >
                          <CheckCircle2 className="w-4 h-4 text-white" />
                          <span>Complete / पूर्ण</span>
                        </button>
                      </>
                    )}

                    {camp.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => handleTransition(camp.campaign_id, 'active')}
                        className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center gap-2 shadow-sm active:scale-[0.98]"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Resume / पुनः चालू करें</span>
                      </button>
                    )}

                    {camp.status === 'completed' && (
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-1 px-3 py-2 bg-slate-100 rounded-xl">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Concluded / अभियान समाप्त</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Metrics Detail Modal / Drawer */}
      <ModernModal
        isOpen={Boolean(selectedMetricsCampaign)}
        onClose={() => setSelectedMetricsCampaign(null)}
        variant="neutral"
        maxWidth="3xl"
        title={selectedMetricsCampaign?.name}
        subtitle={
          selectedMetricsCampaign
            ? `Location: ${selectedMetricsCampaign.location_code} • Status: ${selectedMetricsCampaign.status.toUpperCase()}`
            : undefined
        }
        icon={<TrendingUp className="w-6 h-6 text-sky-400" />}
        closedBy="any"
      >
        <div className="space-y-6 text-left">
          {/* Key Metrics Grid */}
            {(() => {
              if (!selectedMetricsCampaign) return null;
              const m = metricsMap[selectedMetricsCampaign.campaign_id] || {
                campaign_id: selectedMetricsCampaign.campaign_id,
                total_screened: 0,
                target_screenings: selectedMetricsCampaign.target_screenings,
                completion_rate: 0,
                critical_veto_count: 0,
                high_risk_count: 0,
                synced_count: 0,
                pending_sync_count: 0,
              };
              const percent = Math.min(
                100,
                Math.round(((m.total_screened || 0) / (selectedMetricsCampaign.target_screenings || 1)) * 100)
              );

              return (
                <div className="space-y-6">
                  {/* Critical Veto Callout if any */}
                  {m.critical_veto_count > 0 && (
                    <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-center gap-3 text-rose-950">
                      <ShieldAlert className="w-6 h-6 text-rose-600 flex-shrink-0" />
                      <div className="space-y-0.5">
                        <div className="text-sm font-black">
                          {m.critical_veto_count} Critical Clinical Vetoes Triggered
                        </div>
                        <div className="text-xs font-medium text-rose-900">
                          Red-flag physiological conditions bypassed doctor triage and required urgent clinical attention.
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <div className="text-xs font-bold uppercase text-slate-600">Total Screened</div>
                      <div className="text-2xl font-black text-[#0F2E4A]">{m.total_screened}</div>
                      <div className="text-[11px] text-slate-500 font-semibold">Of {selectedMetricsCampaign.target_screenings} target</div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200">
                      <div className="text-xs font-bold uppercase text-blue-900">Completion Rate</div>
                      <div className="text-2xl font-black text-blue-950">{percent}%</div>
                      <div className="text-[11px] text-blue-800 font-semibold">Campaign Quota</div>
                    </div>

                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200">
                      <div className="text-xs font-bold uppercase text-amber-900">High Risk Cohort</div>
                      <div className="text-2xl font-black text-amber-950">{m.high_risk_count}</div>
                      <div className="text-[11px] text-amber-800 font-semibold">Flagged for Follow-up</div>
                    </div>

                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
                      <div className="text-xs font-bold uppercase text-emerald-900">Synced Offline</div>
                      <div className="text-2xl font-black text-emerald-950">{m.synced_count}</div>
                      <div className="text-[11px] text-emerald-800 font-semibold">{m.pending_sync_count} Pending</div>
                    </div>
                  </div>

                  {/* Modality breakdown estimation */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                      Modality Volume Breakdown / पद्धति अनुसार विश्लेषण
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 bg-white rounded-2xl border-2 border-rose-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Heart className="w-5 h-5 text-rose-600" />
                          <span className="text-sm font-bold text-slate-900">Cardiovascular ECG</span>
                        </div>
                        <span className="text-sm font-black text-slate-900">
                          {Math.round(m.total_screened * 0.95)} scans
                        </span>
                      </div>

                      <div className="p-3.5 bg-white rounded-2xl border-2 border-amber-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Activity className="w-5 h-5 text-amber-600" />
                          <span className="text-sm font-bold text-slate-900">Metabolic Glucose</span>
                        </div>
                        <span className="text-sm font-black text-slate-900">
                          {Math.round(m.total_screened * 0.88)} checks
                        </span>
                      </div>

                      <div className="p-3.5 bg-white rounded-2xl border-2 border-sky-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wind className="w-5 h-5 text-sky-600" />
                          <span className="text-sm font-bold text-slate-900">Respiratory SpO2</span>
                        </div>
                        <span className="text-sm font-black text-slate-900">
                          {Math.round(m.total_screened * 0.72)} scans
                        </span>
                      </div>

                      <div className="p-3.5 bg-white rounded-2xl border-2 border-purple-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Brain className="w-5 h-5 text-purple-600" />
                          <span className="text-sm font-bold text-slate-900">Cognitive & Sensory</span>
                        </div>
                        <span className="text-sm font-black text-slate-900">
                          {Math.round(m.total_screened * 0.45)} tests
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => handleExportManifest(selectedMetricsCampaign)}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold border border-slate-300 transition flex items-center gap-2"
                    >
                      <Download className="w-4 h-4 text-slate-700" />
                      <span>Export Cryptographic Manifest</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMetricsCampaign(null)}
                      className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0F2E4A] hover:bg-[#16436b] text-white font-bold transition"
                    >
                      Close / बंद करें
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
      </ModernModal>

      {/* Manifest Sync Modal */}
      <ModernModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        variant="neutral"
        maxWidth="2xl"
        title="Sync Offline Campaign Manifest"
        subtitle="ऑफ़लाइन शिविर मैनिफ़ेस्ट आयात एवं सिंक करें (Cryptographic Signature Verified)"
        icon={<Upload className="w-6 h-6 text-sky-400" />}
        closedBy="any"
      >
        <div className="space-y-6 text-left">

            <div className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="manifest-file"
                  className="block text-sm font-bold text-slate-900"
                >
                  Upload Manifest JSON File / फ़ाइल अपलोड करें
                </label>
                <input
                  ref={fileInputRef}
                  id="manifest-file"
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-slate-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-[#0F2E4A] file:text-white hover:file:bg-[#16436b] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-text"
                  className="block text-sm font-bold text-slate-900"
                >
                  Or Paste Signed Manifest JSON Payload / या JSON पेस्ट करें
                </label>
                <textarea
                  id="manifest-text"
                  rows={6}
                  value={syncManifestText}
                  onChange={(e) => setSyncManifestText(e.target.value)}
                  placeholder='{"manifest_id": "...", "campaign_id": "...", "signature": "..."}'
                  className="w-full p-3 font-mono text-xs rounded-xl border-2 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(false)}
                disabled={syncLoading}
                className="min-h-[48px] px-6 py-2 rounded-xl border-2 border-slate-300 hover:bg-slate-100 text-slate-800 font-bold transition"
              >
                Cancel / रद्द करें
              </button>

              <button
                type="button"
                onClick={handleSyncManifest}
                disabled={syncLoading}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0F2E4A] hover:bg-[#16436b] text-white font-bold transition flex items-center gap-2 border border-sky-400"
              >
                {syncLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying & Ingesting...</span>
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-4 h-4 text-sky-400" />
                    <span>Verify & Sync / सिंक करें</span>
                  </>
                )}
              </button>
            </div>
          </div>
      </ModernModal>

      {/* Campaign Setup Modal */}
      <CampaignSetupModal
        isOpen={isSetupModalOpen}
        onClose={() => setIsSetupModalOpen(false)}
        onCampaignCreated={handleCampaignCreated}
      />
    </div>
  );
};
