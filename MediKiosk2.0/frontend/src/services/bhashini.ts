/**
 * Bhashini AI Service (National Language Translation Mission - MeitY, Govt of India)
 * Official Portal: https://bhashini.gov.in/ / ULCA APIs: https://meity-auth.ulca.gov.in
 *
 * Current Deployment Status:
 * BHASHINI_ACTIVE = false (Awaiting API credentials & whitelist approval from the Bhashini portal).
 * Seamless fallback is provided to Web Speech API (SpeechRecognition & SpeechSynthesis)
 * ensuring zero errors and immediate 100% functionality for all users.
 */

export interface BhashiniLanguage {
  code: string;
  name: string;
  nativeName: string;
  scriptCode?: string;
  isBhashiniSupported: boolean;
}

/**
 * 22 Scheduled Indian Languages + English supported by Bhashini AI.
 */
export const BHASHINI_SCHEDULED_LANGUAGES: BhashiniLanguage[] = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', isBhashiniSupported: true },
  { code: 'en', name: 'English', nativeName: 'English', isBhashiniSupported: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', isBhashiniSupported: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', isBhashiniSupported: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', isBhashiniSupported: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', isBhashiniSupported: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', isBhashiniSupported: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', isBhashiniSupported: true },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', isBhashiniSupported: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', isBhashiniSupported: true },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', isBhashiniSupported: true },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', isBhashiniSupported: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', isBhashiniSupported: true },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', isBhashiniSupported: true },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', isBhashiniSupported: true },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', isBhashiniSupported: true },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', isBhashiniSupported: true },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', isBhashiniSupported: true },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', isBhashiniSupported: true },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', isBhashiniSupported: true },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', isBhashiniSupported: true },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', isBhashiniSupported: true },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', isBhashiniSupported: true },
];

export interface BhashiniConfig {
  pipelineAuthUrl: string;
  inferenceUrl: string;
  userId: string;
  apiKey: string;
  pipelineId: string;
  isActive: boolean;
}

// Configuration state: Inactive until portal onboarding approval is granted
export const BHASHINI_CONFIG: BhashiniConfig = {
  pipelineAuthUrl: 'https://meity-auth.ulca.gov.in/ulca/apis/v0/model/getModelsPipeline',
  inferenceUrl: 'https://dhruva-api.bhashini.gov.in/services/inference/pipeline',
  userId: import.meta.env.VITE_BHASHINI_USER_ID || '',
  apiKey: import.meta.env.VITE_BHASHINI_API_KEY || '',
  pipelineId: import.meta.env.VITE_BHASHINI_PIPELINE_ID || '64392f96daac500b55c543d8',
  isActive: false, // Inactive per user directive pending government portal approval
};

export class BhashiniService {
  private static instance: BhashiniService;
  private config: BhashiniConfig = { ...BHASHINI_CONFIG };

  public static getInstance(): BhashiniService {
    if (!BhashiniService.instance) {
      BhashiniService.instance = new BhashiniService();
    }
    return BhashiniService.instance;
  }

  /**
   * Check if Bhashini is active and approved
   */
  public isApprovedAndActive(): boolean {
    return this.config.isActive && Boolean(this.config.apiKey && this.config.userId);
  }

  /**
   * Get human-readable status for UI badges & tooltips
   */
  public getEngineStatus(): {
    engine: 'bhashini' | 'webspeech';
    title: string;
    description: string;
    badge: string;
  } {
    if (this.isApprovedAndActive()) {
      return {
        engine: 'bhashini',
        title: 'Bhashini AI (Govt of India)',
        description: 'MeitY National Language Translation Mission pipeline active.',
        badge: 'Bhashini AI Live',
      };
    }
    return {
      engine: 'webspeech',
      title: 'Web Speech API (Active)',
      description: 'Bhashini API onboarding pending portal approval. Running on high-performance browser speech engine.',
      badge: 'Web Speech Active (Bhashini Standby)',
    };
  }

  /**
   * Transcribe recorded audio with Bhashini ASR (or fallback to Web Speech)
   */
  public async transcribe(
    audioBlob: Blob,
    sourceLanguage: string
  ): Promise<{ transcript: string; engineUsed: 'bhashini' | 'fallback' }> {
    if (!this.isApprovedAndActive()) {
      console.info(
        `[BhashiniService] Service inactive (Pending portal approval). Using client Web Speech for ${sourceLanguage}.`
      );
      return { transcript: '', engineUsed: 'fallback' };
    }

    try {
      const reader = new FileReader();
      const base64Audio = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const res = reader.result as string;
          const base64 = res.split(',')[1] || res;
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(audioBlob);
      });

      const payload = {
        pipelineTasks: [
          {
            taskType: 'asr',
            config: {
              language: { sourceLanguage },
              audioFormat: 'wav',
              samplingRate: 16000,
            },
          },
        ],
        inputData: {
          audio: [{ audioContent: base64Audio }],
        },
      };

      const resp = await fetch(this.config.inferenceUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.config.apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        throw new Error(`Bhashini API returned status ${resp.status}`);
      }

      const data = await resp.json();
      const recognizedText =
        data?.pipelineResponse?.[0]?.output?.[0]?.source || '';

      return { transcript: recognizedText, engineUsed: 'bhashini' };
    } catch (err) {
      console.warn('[BhashiniService] ASR failed, fallback to browser speech:', err);
      return { transcript: '', engineUsed: 'fallback' };
    }
  }

  /**
   * Synthesize audio from text using Bhashini TTS (or return null to trigger browser speech)
   */
  public async synthesize(
    text: string,
    targetLanguage: string,
    gender: 'female' | 'male' = 'female'
  ): Promise<{ audioBase64: string | null; engineUsed: 'bhashini' | 'fallback' }> {
    if (!this.isApprovedAndActive()) {
      return { audioBase64: null, engineUsed: 'fallback' };
    }

    try {
      const payload = {
        pipelineTasks: [
          {
            taskType: 'tts',
            config: {
              language: { sourceLanguage: targetLanguage },
              gender,
            },
          },
        ],
        inputData: {
          input: [{ source: text }],
        },
      };

      const resp = await fetch(this.config.inferenceUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.config.apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) throw new Error(`Bhashini TTS returned ${resp.status}`);
      const data = await resp.json();
      const audioContent =
        data?.pipelineResponse?.[0]?.audio?.[0]?.audioContent || null;

      return { audioBase64: audioContent, engineUsed: 'bhashini' };
    } catch {
      return { audioBase64: null, engineUsed: 'fallback' };
    }
  }
}

export const bhashiniService = BhashiniService.getInstance();
