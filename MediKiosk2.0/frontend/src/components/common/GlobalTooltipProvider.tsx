import React, { useEffect, useState, useRef, useCallback } from 'react';

interface TooltipState {
  visible: boolean;
  text: string;
  badge?: string;
  shortcut?: string;
  placement: 'top' | 'bottom' | 'left' | 'right';
  anchorRect: DOMRect | null;
  anchorName: string;
}

/**
 * GlobalTooltipProvider
 *
 * Automatically intercepts elements with [data-tooltip] or [data-tooltip-badge]
 * across the entire DOM tree and renders them using a single top-layer HTML Popover
 * with CSS Anchor Positioning and custom MediKiosk clinical styling.
 */
export const GlobalTooltipProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<TooltipState>({
    visible: false,
    text: '',
    placement: 'top',
    anchorRect: null,
    anchorName: '--mk-global-anchor',
  });

  const popoverRef = useRef<HTMLDivElement>(null);
  const activeTargetRef = useRef<HTMLElement | null>(null);
  const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hidePopover = useCallback(() => {
    if (showTimerRef.current) clearTimeout(showTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setState((prev) => ({ ...prev, visible: false }));
      const popover = popoverRef.current;
      if (popover && typeof popover.hidePopover === 'function') {
        try {
          if (popover.matches(':popover-open')) {
            popover.hidePopover();
          }
        } catch {
          // ignore
        }
      }
      if (activeTargetRef.current) {
        activeTargetRef.current.style.removeProperty('anchor-name');
        activeTargetRef.current = null;
      }
    }, 80);
  }, []);

  const showForElement = useCallback((target: HTMLElement) => {
    const text = target.getAttribute('data-tooltip') || target.getAttribute('data-mk-title');
    if (!text) return;

    if (activeTargetRef.current === target && state.visible) return;

    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (showTimerRef.current) clearTimeout(showTimerRef.current);

    showTimerRef.current = setTimeout(() => {
      if (activeTargetRef.current && activeTargetRef.current !== target) {
        activeTargetRef.current.style.removeProperty('anchor-name');
      }
      activeTargetRef.current = target;
      const rect = target.getBoundingClientRect();
      const placement = (target.getAttribute('data-tooltip-placement') as any) || 'top';
      const badge = target.getAttribute('data-tooltip-badge') || undefined;
      const shortcut = target.getAttribute('data-tooltip-shortcut') || undefined;

      // Assign anchor name dynamically
      target.style.setProperty('anchor-name', '--mk-global-anchor');

      setState({
        visible: true,
        text,
        badge,
        shortcut,
        placement,
        anchorRect: rect,
        anchorName: '--mk-global-anchor',
      });

      const popover = popoverRef.current;
      if (popover && typeof popover.showPopover === 'function') {
        try {
          if (!popover.matches(':popover-open')) {
            popover.showPopover();
          }
        } catch {
          // ignore
        }
      }
    }, 120);
  }, [state.visible]);

  useEffect(() => {
    const handleMouseOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest?.('[data-tooltip], [data-mk-title]') as HTMLElement | null;
      if (target) {
        showForElement(target);
      } else if (!popoverRef.current?.contains(e.target as Node)) {
        hidePopover();
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const related = e.relatedTarget as HTMLElement | null;
      if (related && (activeTargetRef.current?.contains(related) || popoverRef.current?.contains(related))) {
        return;
      }
      hidePopover();
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = (e.target as HTMLElement)?.closest?.('[data-tooltip], [data-mk-title]') as HTMLElement | null;
      if (target) {
        showForElement(target);
      }
    };

    const handleFocusOut = () => {
      hidePopover();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hidePopover();
      }
    };

    // Also auto-migrate any plain title attributes to data-mk-title so default browser yellow tooltips are replaced!
    const migrateTitles = () => {
      const elementsWithTitle = document.querySelectorAll('[title]:not([data-skip-tooltip])');
      elementsWithTitle.forEach((el) => {
        const titleVal = el.getAttribute('title');
        if (titleVal && !el.hasAttribute('data-tooltip')) {
          el.setAttribute('data-tooltip', titleVal);
          el.removeAttribute('title'); // Prevent default browser un-styled OS tooltip!
        }
      });
    };

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const debouncedMigrateTitles = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(migrateTitles, 150);
    };

    migrateTitles();
    const observer = new MutationObserver(debouncedMigrateTitles);
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      observer.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
      if (showTimerRef.current) clearTimeout(showTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (activeTargetRef.current) {
        activeTargetRef.current.style.removeProperty('anchor-name');
        activeTargetRef.current = null;
      }
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showForElement, hidePopover]);

  const { visible, text, badge, shortcut, placement, anchorRect } = state;

  // Fallback calculation for browsers without CSS anchor positioning
  const gap = 8;
  let fallbackStyle: React.CSSProperties = {};
  if (anchorRect && !window.CSS?.supports?.('position-area: block-start')) {
    let top = 0;
    let left = 0;
    let transform = 'translate(-50%, -100%)';

    switch (placement) {
      case 'bottom':
        top = anchorRect.bottom + gap;
        left = anchorRect.left + anchorRect.width / 2;
        transform = 'translate(-50%, 0)';
        break;
      case 'left':
        top = anchorRect.top + anchorRect.height / 2;
        left = anchorRect.left - gap;
        transform = 'translate(-100%, -50%)';
        break;
      case 'right':
        top = anchorRect.top + anchorRect.height / 2;
        left = anchorRect.right + gap;
        transform = 'translate(0, -50%)';
        break;
      case 'top':
      default:
        top = anchorRect.top - gap;
        left = anchorRect.left + anchorRect.width / 2;
        transform = 'translate(-50%, -100%)';
        break;
    }

    fallbackStyle = {
      position: 'fixed',
      top: `${top}px`,
      left: `${left}px`,
      transform,
    };
  }

  return (
    <>
      {children}

      <div
        ref={popoverRef}
        id="mk-global-popover-tooltip"
        role="tooltip"
        {...({ popover: 'hint' } as any)}
        data-placement={placement}
        data-position={placement}
        style={
          {
            positionAnchor: '--mk-global-anchor',
            ...fallbackStyle,
            opacity: visible ? 1 : 0,
            pointerEvents: 'none',
          } as React.CSSProperties
        }
        className="mk-modern-tooltip"
      >
        <div className="mk-tooltip-bubble">
          {badge && (
            <div className="mk-tooltip-badge">
              <span>{badge}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span>{text}</span>
            {shortcut && <span className="mk-tooltip-shortcut">{shortcut}</span>}
          </div>
        </div>
      </div>
    </>
  );
};
