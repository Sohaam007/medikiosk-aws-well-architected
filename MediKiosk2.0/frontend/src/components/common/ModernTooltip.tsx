import React, { useState, useRef, useEffect, useId, useCallback } from 'react';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface ModernTooltipProps {
  /** Text or React element content of the tooltip */
  content: React.ReactNode;
  /** Child interactive element to be wrapped as the anchor trigger */
  children: React.ReactElement;
  /** Preferred tooltip placement */
  placement?: TooltipPlacement;
  /** Optional keyboard shortcut or pill label */
  shortcut?: string;
  /** Optional category badge */
  badge?: string;
  /** Whether the tooltip content can be hovered into (WCAG 1.4.13) */
  interactive?: boolean;
  /** Custom delay in ms before showing */
  delayMs?: number;
  /** Additional tooltip class name */
  className?: string;
}

/**
 * ModernTooltip
 *
 * Implements modern Popover API (popover="hint") tethered with CSS Anchor Positioning,
 * auto-flipping directional arrow carets, and full WCAG 1.4.13 compliance (Dismissible,
 * Hoverable, Persistent).
 */
export const ModernTooltip: React.FC<ModernTooltipProps> = ({
  content,
  children,
  placement = 'top',
  shortcut,
  badge,
  interactive = true,
  delayMs = 150,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const rawId = useId().replace(/[:]/g, '');
  const anchorName = `--mk-anchor-${rawId}`;
  const tooltipId = `mk-tooltip-${rawId}`;

  const triggerRef = useRef<HTMLElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Position fallback calculator for browsers without native anchor positioning
  const updateFallbackPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const gap = 8;

    let top = 0;
    let left = 0;

    switch (placement) {
      case 'bottom':
        top = rect.bottom + gap;
        left = rect.left + rect.width / 2;
        break;
      case 'left':
        top = rect.top + rect.height / 2;
        left = rect.left - gap;
        break;
      case 'right':
        top = rect.top + rect.height / 2;
        left = rect.right + gap;
        break;
      case 'top':
      default:
        top = rect.top - gap;
        left = rect.left + rect.width / 2;
        break;
    }

    setCoords({ top, left });
  }, [placement]);

  const showTooltip = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      updateFallbackPosition();
      setIsOpen(true);
      const el = tooltipRef.current;
      if (el && typeof el.showPopover === 'function') {
        try {
          if (!el.matches(':popover-open')) {
            el.showPopover();
          }
        } catch {
          // Fallback if already showing or not connected
        }
      }
    }, delayMs);
  }, [delayMs, updateFallbackPosition]);

  const hideTooltip = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsOpen(false);
      const el = tooltipRef.current;
      if (el && typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) {
            el.hidePopover();
          }
        } catch {
          // Fallback
        }
      }
    }, 100);
  }, []);

  // Dismiss on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hideTooltip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hideTooltip]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Clone child with accessibility and anchor attributes
  const childProps = (children.props || {}) as Record<string, any>;

  const triggerElement = React.cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      (triggerRef as any).current = node;
      const childRef = (children as any).ref;
      if (typeof childRef === 'function') {
        childRef(node);
      } else if (childRef && 'current' in childRef) {
        childRef.current = node;
      }
    },
    style: {
      ...childProps.style,
      anchorName,
    },
    'aria-describedby': isOpen ? tooltipId : childProps['aria-describedby'],
    ...({ interestfor: tooltipId } as any),
    onMouseEnter: (e: React.MouseEvent) => {
      childProps.onMouseEnter?.(e);
      showTooltip();
    },
    onMouseLeave: (e: React.MouseEvent) => {
      childProps.onMouseLeave?.(e);
      hideTooltip();
    },
    onFocus: (e: React.FocusEvent) => {
      childProps.onFocus?.(e);
      showTooltip();
    },
    onBlur: (e: React.FocusEvent) => {
      childProps.onBlur?.(e);
      hideTooltip();
    },
  });

  return (
    <>
      {triggerElement}

      <div
        ref={tooltipRef}
        id={tooltipId}
        role="tooltip"
        {...({ popover: 'hint' } as any)}
        data-placement={placement}
        data-position={placement}
        style={
          {
            positionAnchor: anchorName,
            ...(coords && !window.CSS?.supports?.('position-area: block-start')
              ? {
                  position: 'fixed',
                  top: `${coords.top}px`,
                  left: `${coords.left}px`,
                  transform:
                    placement === 'top'
                      ? 'translate(-50%, -100%)'
                      : placement === 'bottom'
                      ? 'translate(-50%, 0)'
                      : placement === 'left'
                      ? 'translate(-100%, -50%)'
                      : 'translate(0, -50%)',
                }
              : {}),
          } as React.CSSProperties
        }
        className={`mk-modern-tooltip ${interactive ? 'interactive' : ''} ${className}`}
        onMouseEnter={() => {
          if (interactive && timerRef.current) {
            clearTimeout(timerRef.current);
          }
        }}
        onMouseLeave={() => {
          if (interactive) {
            hideTooltip();
          }
        }}
      >
        <div className="mk-tooltip-bubble">
          {badge && (
            <div className="mk-tooltip-badge">
              <span>{badge}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span>{content}</span>
            {shortcut && <span className="mk-tooltip-shortcut">{shortcut}</span>}
          </div>
        </div>
      </div>
    </>
  );
};
