import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { CardiovascularScreeningResult } from '../client/types.gen';

export interface OpenAssistantOptions {
  screeningResult?: CardiovascularScreeningResult | null;
  audience?: 'patient' | 'clinician';
  currentStep?: string;
  initialPrompt?: string;
  onHighlightTargets?: (targets: string[], sceneId?: string) => void;
}

export interface AssistantContextValue {
  isOpen: boolean;
  openAssistant: (options?: OpenAssistantOptions | unknown) => void;
  closeAssistant: () => void;
  toggleAssistant: () => void;
  screeningResult: CardiovascularScreeningResult | null;
  audience: 'patient' | 'clinician';
  setAudience: (audience: 'patient' | 'clinician') => void;
  currentStep: string;
  setCurrentStep: (step: string) => void;
  initialPrompt: string | null;
  setInitialPrompt: (prompt: string | null) => void;
  onHighlightTargets: ((targets: string[], sceneId?: string) => void) | null;
}

const AssistantContext = createContext<AssistantContextValue | undefined>(undefined);

export interface AssistantProviderProps {
  children: React.ReactNode;
}

export const AssistantProvider: React.FC<AssistantProviderProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [screeningResult, setScreeningResult] = useState<CardiovascularScreeningResult | null>(null);
  const [audience, setAudience] = useState<'patient' | 'clinician'>('patient');
  const [currentStep, setCurrentStep] = useState<string>('general');
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);
  const [highlightCallback, setHighlightCallback] = useState<
    ((targets: string[], sceneId?: string) => void) | null
  >(null);

  const openAssistant = useCallback((options?: OpenAssistantOptions | unknown) => {
    if (options && typeof options === 'object') {
      const opts = options as OpenAssistantOptions;
      if (opts.screeningResult !== undefined) {
        setScreeningResult(opts.screeningResult);
      }
      if (opts.audience) {
        setAudience(opts.audience);
      }
      if (opts.currentStep) {
        setCurrentStep(opts.currentStep);
      }
      if (opts.initialPrompt) {
        setInitialPrompt(opts.initialPrompt);
      }
      if (opts.onHighlightTargets) {
        setHighlightCallback(() => opts.onHighlightTargets!);
      }
    }
    setIsOpen(true);
  }, []);

  const closeAssistant = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleAssistant = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const value = useMemo<AssistantContextValue>(
    () => ({
      isOpen,
      openAssistant,
      closeAssistant,
      toggleAssistant,
      screeningResult,
      audience,
      setAudience,
      currentStep,
      setCurrentStep,
      initialPrompt,
      setInitialPrompt,
      onHighlightTargets: highlightCallback,
    }),
    [
      isOpen,
      openAssistant,
      closeAssistant,
      toggleAssistant,
      screeningResult,
      audience,
      currentStep,
      initialPrompt,
      highlightCallback,
    ]
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
};

export function useAssistant(): AssistantContextValue {
  const context = useContext(AssistantContext);
  if (!context) {
    throw new Error('useAssistant must be used within an AssistantProvider');
  }
  return context;
}
