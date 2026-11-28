import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'AUD' | 'AED' | 'INR';
export type LanguageCode = 'en' | 'es' | 'fr' | 'ar' | 'ru' | 'hi';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateFromUsd: number;
  flag: string;
}

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateFromUsd: 1.0, flag: '🇺🇸' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateFromUsd: 0.92, flag: '🇪🇺' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateFromUsd: 0.79, flag: '🇬🇧' },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateFromUsd: 1.52, flag: '🇦🇺' },
  AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', rateFromUsd: 3.67, flag: '🇦🇪' },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateFromUsd: 83.5, flag: '🇮🇳' },
};

export const SUPPORTED_LANGUAGES: Record<LanguageCode, LanguageConfig> = {
  en: { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  es: { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  fr: { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  ar: { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇦🇪' },
  ru: { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  hi: { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
};

export interface QuotePrefillData {
  treatment?: string;
  destination?: string;
  hospital?: string;
  doctor?: string;
}

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  language: LanguageCode;
  setLanguage: (l: LanguageCode) => void;
  formatPrice: (usdAmount: number, compact?: boolean) => string;
  convertFromUsd: (usdAmount: number) => number;
  isQuoteModalOpen: boolean;
  openQuoteModal: (prefill?: QuotePrefillData) => void;
  closeQuoteModal: () => void;
  quotePrefill: QuotePrefillData | null;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const STORAGE_KEY_CURRENCY = 'medivoyage_pref_currency';
const STORAGE_KEY_LANGUAGE = 'medivoyage_pref_language';

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURRENCY) as CurrencyCode;
      if (saved && SUPPORTED_CURRENCIES[saved]) return saved;
    } catch {
      // ignore
    }
    return 'USD';
  });

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LANGUAGE) as LanguageCode;
      if (saved && SUPPORTED_LANGUAGES[saved]) return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefillData | null>(null);

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(STORAGE_KEY_CURRENCY, c);
    } catch {
      // ignore
    }
  };

  const setLanguage = (l: LanguageCode) => {
    setLanguageState(l);
    try {
      localStorage.setItem(STORAGE_KEY_LANGUAGE, l);
    } catch {
      // ignore
    }
  };

  const convertFromUsd = (usdAmount: number): number => {
    const config = SUPPORTED_CURRENCIES[currency] ?? SUPPORTED_CURRENCIES.USD;
    return Math.round(usdAmount * config.rateFromUsd);
  };

  const formatPrice = (usdAmount: number, compact = false): string => {
    const config = SUPPORTED_CURRENCIES[currency] ?? SUPPORTED_CURRENCIES.USD;
    const converted = Math.round(usdAmount * config.rateFromUsd);
    if (compact && converted >= 1000) {
      return `${config.symbol}${(converted / 1000).toFixed(1)}k`;
    }
    return `${config.symbol}${converted.toLocaleString()}`;
  };

  const openQuoteModal = (prefill?: QuotePrefillData) => {
    setQuotePrefill(prefill ?? null);
    setIsQuoteModalOpen(true);
  };

  const closeQuoteModal = () => {
    setIsQuoteModalOpen(false);
    setQuotePrefill(null);
  };

  useEffect(() => {
    // Keep html lang attribute in sync
    document.documentElement.lang = language;
  }, [language]);

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        language,
        setLanguage,
        formatPrice,
        convertFromUsd,
        isQuoteModalOpen,
        openQuoteModal,
        closeQuoteModal,
        quotePrefill,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextType {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
