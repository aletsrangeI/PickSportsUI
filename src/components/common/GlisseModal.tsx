import React, { useEffect, useImperativeHandle, useState } from 'react';
import { Modal, Sheet } from 'glisse';

export interface GlisseModalHandle {
  showModal: () => void;
  close: () => void;
}

export interface GlisseModalProps {
  ref?: React.Ref<GlisseModalHandle>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: React.ReactNode;
  footer?: React.ReactNode;
  dismissible?: boolean;
  className?: string;
  children: React.ReactNode;
}

function useIsMobileViewport(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

/**
 * Adaptador responsivo de overlay sobre `glisse`:
 * - Mobile (<768px): Sheet deslizable con glass.
 * - Desktop (>=768px): Modal centrado con glass.
 * Soporta apertura controlada (`open`/`onOpenChange`) o imperativa vía `ref` (React 19).
 */
export function GlisseModal({
  ref,
  open: controlledOpen,
  onOpenChange,
  title,
  footer,
  dismissible = true,
  className,
  children,
}: GlisseModalProps): React.JSX.Element {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;
  const isMobile = useIsMobileViewport(768);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  useImperativeHandle(ref, () => ({
    showModal: () => handleOpenChange(true),
    close: () => handleOpenChange(false),
  }));

  if (isMobile) {
    return (
      <Sheet
        open={isOpen}
        onOpenChange={handleOpenChange}
        title={title}
        closeButton={dismissible}
        dismissible={dismissible}
        handle
        fullWidth
        data-glisse-modal="true"
        className={className}
      >
        <div className="glisse-modal__body">{children}</div>
        {footer && <div className="glisse-modal__body glisse-modal__footer">{footer}</div>}
      </Sheet>
    );
  }

  return (
    <Modal
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={title}
      closeButton={dismissible}
      dismissible={dismissible}
      footer={footer}
      size="lg"
      data-glisse-modal="true"
      className={className}
    >
      <div className="glisse-modal__body">{children}</div>
    </Modal>
  );
}
