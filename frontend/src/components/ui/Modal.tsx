import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  disableClose?: boolean;
};

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  initialFocusRef,
  disableClose = false,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const target = initialFocusRef?.current;
    if (target) {
      target.focus();
      return;
    }

    const firstFocusable = panelRef.current?.querySelector<HTMLElement>(
      'input, button, select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
    );
    firstFocusable?.focus();
  }, [open, initialFocusRef]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disableClose) {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [disableClose, onClose, open]);

  if (!open) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !disableClose) {
          onClose();
        }
      }}
      style={{ animation: 'modal-backdrop-in 180ms ease-out' }}
    >
      <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="relative z-10 w-full max-w-md rounded-2xl border border-white/80 bg-white/95 p-6 shadow-[0_24px_64px_-34px_rgba(15,23,42,0.6)] backdrop-blur-xl"
        style={{ animation: 'modal-panel-in 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        <div className="mb-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight text-slate-800">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="mt-1 text-sm text-slate-600">
              {description}
            </p>
          ) : null}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
