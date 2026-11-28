import React, { useEffect, useRef, useCallback, useId, useState } from 'react';
import { X } from 'lucide-react';

export interface ModernModalProps {
  /** Controls visibility of the modal */
  isOpen: boolean;
  /** Callback fired when dialog is requested to close */
  onClose: () => void;
  /** Modal primary title */
  title?: React.ReactNode;
  /** Subtitle or secondary guidance */
  subtitle?: React.ReactNode;
  /** Optional icon displayed in header badge */
  icon?: React.ReactNode;
  /** Modal body content */
  children: React.ReactNode;
  /** Optional modal footer actions */
  footer?: React.ReactNode;
  /** Max width sizing */
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | 'full';
  /** Visual variant matching MediKiosk clinical design system */
  variant?: 'clinical' | 'critical' | 'neutral' | 'glass';
  /** Closed-by strategy: 'any' (light-dismiss + Esc), 'closerequest' (Esc only), 'none' (developer/explicit action only) */
  closedBy?: 'any' | 'closerequest' | 'none';
  /** Show top-right close button (defaults to true unless preventDismiss) */
  showCloseButton?: boolean;
  /** Accessible label for close button */
  closeButtonLabel?: string;
  /** Whether dismiss is prevented (e.g., mandatory clinical veto) */
  preventDismiss?: boolean;
  /** Additional container class */
  className?: string;
  /** Additional body class */
  bodyClassName?: string;
  /** Accessible heading ID override */
  ariaLabelledBy?: string;
  /** Accessible description ID override */
  ariaDescribedBy?: string;
}

const MAX_WIDTH_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
  full: 'max-w-[96vw]',
};

/**
 * ModernModal
 *
 * Implements HTML5 <dialog> with modern top-layer promotion, discrete CSS transitions,
 * @starting-style entry animations, ::backdrop containment, and light dismiss fallbacks
 * compliant with Modern Web Guidance standards.
 */
export const ModernModal: React.FC<ModernModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  maxWidth = '2xl',
  variant = 'clinical',
  closedBy = 'any',
  showCloseButton = true,
  closeButtonLabel = 'Close dialog',
  preventDismiss = false,
  className = '',
  bodyClassName = '',
  ariaLabelledBy,
  ariaDescribedBy,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isClosing, setIsClosing] = useState(false);
  const generatedId = useId();
  const headingId = ariaLabelledBy || `modal-title-${generatedId}`;
  const descId = ariaDescribedBy || (subtitle ? `modal-desc-${generatedId}` : undefined);

  const effectiveClosedBy = preventDismiss ? 'none' : closedBy;

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const dialog = dialogRef.current;
    return () => {
      isMountedRef.current = false;
      if (dialog && dialog.open) {
        try {
          dialog.close();
        } catch {
          // already closed
        }
      }
    };
  }, []);

  const closeNativeDialog = useCallback(
    async (notifyParent: boolean) => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      setIsClosing(true);
      dialog.setAttribute('data-closing', '');

      try {
        await new Promise((resolve) => setTimeout(resolve, 200));
      } catch {
        // Fallback
      }

      if (dialog) {
        try {
          if (dialog.open) {
            dialog.close();
          }
        } catch {
          // already closed
        }
        dialog.removeAttribute('data-closing');
      }

      if (isMountedRef.current) {
        setIsClosing(false);
      }
      if (notifyParent) {
        onClose();
      }
    },
    [onClose]
  );

  const handleUserDismiss = useCallback(() => {
    if (preventDismiss || effectiveClosedBy === 'none') return;
    void closeNativeDialog(true);
  }, [preventDismiss, effectiveClosedBy, closeNativeDialog]);

  // Synchronize open state with native dialog methods
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.removeAttribute('data-closing');
        setIsClosing(false);
        try {
          dialog.showModal();
        } catch {
          // If already open or DOM not ready
        }
      }
    } else {
      if (dialog.open) {
        try {
          dialog.close();
        } catch {
          // already closed
        }
      }
    }
  }, [isOpen, isClosing, closeNativeDialog]);

  // Handle native cancel event (Esc key)
  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    handleUserDismiss();
  };

  // Click handler for light dismiss backdrop fallback (for Safari / browsers lacking closedby="any")
  const handleClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (preventDismiss || effectiveClosedBy !== 'any') return;
    const dialog = dialogRef.current;
    if (!dialog || e.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();
    const isInsideContent =
      rect.top <= e.clientY &&
      e.clientY <= rect.bottom &&
      rect.left <= e.clientX &&
      e.clientX <= rect.right;

    if (!isInsideContent) {
      handleUserDismiss();
    }
  };

  // Variant classes
  const variantStyles = {
    clinical: {
      card: 'bg-slate-900/95 text-slate-100 border border-sky-500/30 shadow-[0_25px_60px_rgba(0,0,0,0.7)] backdrop-blur-2xl ring-1 ring-sky-500/20',
      header: 'border-b border-slate-700/60 bg-slate-900/40',
      iconBadge: 'bg-sky-500/20 text-sky-400 border border-sky-500/30',
      closeBtn: 'text-slate-400 hover:text-white hover:bg-slate-800/80 active:bg-slate-700',
    },
    critical: {
      card: 'bg-slate-900 text-white border-4 border-rose-600 shadow-[0_25px_70px_rgba(225,29,72,0.4)] ring-4 ring-rose-500/30',
      header: 'border-b border-rose-500/40 bg-rose-950/40',
      iconBadge: 'bg-rose-600/30 text-rose-400 border border-rose-500/50',
      closeBtn: 'text-rose-300 hover:text-white hover:bg-rose-900/50 active:bg-rose-800',
    },
    neutral: {
      card: 'bg-white text-slate-900 border border-slate-200 shadow-2xl',
      header: 'border-b border-slate-150 bg-slate-50/70',
      iconBadge: 'bg-slate-100 text-[#0F2E4A] border border-slate-200',
      closeBtn: 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:bg-slate-200',
    },
    glass: {
      card: 'bg-slate-950/85 text-white border border-white/20 shadow-[0_30px_70px_rgba(0,0,0,0.8)] backdrop-blur-3xl ring-1 ring-white/10',
      header: 'border-b border-white/10 bg-white/[0.03]',
      iconBadge: 'bg-white/10 text-white border border-white/20',
      closeBtn: 'text-slate-400 hover:text-white hover:bg-white/10 active:bg-white/20',
    },
  }[variant];

  if (!isOpen && !isClosing) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleClick}
      aria-labelledby={title ? headingId : undefined}
      aria-describedby={descId}
      role={variant === 'critical' ? 'alertdialog' : undefined}
      {...({ closedby: effectiveClosedBy } as any)}
      className="mk-modern-dialog focus:outline-none"
    >
      <div
        className={`w-full ${MAX_WIDTH_MAP[maxWidth]} rounded-3xl overflow-hidden flex flex-col max-h-[92vh] ${variantStyles.card} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        {(title || icon || (showCloseButton && !preventDismiss)) && (
          <header className={`px-6 py-5 flex items-start justify-between gap-4 ${variantStyles.header}`}>
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              {icon && (
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ${variantStyles.iconBadge}`}
                  aria-hidden="true"
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {title && (
                  <h2
                    id={headingId}
                    className="text-xl sm:text-2xl font-bold tracking-tight truncate leading-tight"
                  >
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p id={descId} className="text-xs sm:text-sm font-medium opacity-80 mt-1 line-clamp-2">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {showCloseButton && !preventDismiss && (
              <button
                type="button"
                onClick={handleUserDismiss}
                aria-label={closeButtonLabel}
                className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/50 cursor-pointer shrink-0 ${variantStyles.closeBtn}`}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </header>
        )}

        {/* Modal Body */}
        <div className={`p-6 overflow-y-auto flex-1 ${bodyClassName}`}>
          {children}
        </div>

        {/* Modal Footer */}
        {footer && (
          <footer className="px-6 py-4 border-t border-slate-700/40 bg-slate-950/30 flex items-center justify-end gap-3">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
};
