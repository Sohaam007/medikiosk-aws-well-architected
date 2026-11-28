import { useEffect, useState } from 'react';

/**
 * Hook to detect user's prefers-reduced-motion system preference.
 * Complies with WCAG 2.1 Success Criterion 2.3.3 (Animation from Interactions)
 * and kiosk accessibility standards.
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQueryList = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQueryList.matches);

    const listener = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (mediaQueryList.addEventListener) {
      mediaQueryList.addEventListener('change', listener);
      return () => mediaQueryList.removeEventListener('change', listener);
    } else if ('addListener' in mediaQueryList) {
      // Compatibility with older Safari / WebView
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (mediaQueryList as any).addListener(listener);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return () => (mediaQueryList as any).removeListener(listener);
    }
  }, []);

  return prefersReducedMotion;
}
