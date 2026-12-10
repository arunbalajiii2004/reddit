import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { IconButton } from './Button';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { spring } from '../../lib/format';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Modal dialog: centered card on larger screens, bottom sheet (drag down to close) on phones.
export function Sheet({ open, onClose, title, size, children }) {
  const phone = useMediaQuery('(max-width: 639px)');
  const panel = useRef(null);
  const drag = useDragControls();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const root = document.documentElement;
    root.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);

    const raf = requestAnimationFrame(() => {
      const target = panel.current?.querySelector('[data-autofocus]') || panel.current?.querySelector('input, textarea, select') || panel.current;
      target?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      root.style.overflow = '';
      previous?.focus?.({ preventScroll: true });
    };
  }, [open]);

  const motionProps = phone
    ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' }, transition: { type: 'spring', stiffness: 380, damping: 38 } }
    : { initial: { opacity: 0, scale: 0.96, y: 10 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.97, y: 6, transition: { duration: 0.16 } }, transition: spring };

  return createPortal(
    <AnimatePresence>
      {open && [
        <motion.div key="scrim" className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} onClick={onClose} />,
        <motion.div key="wrap" className="sheet-wrap" exit={{ opacity: 1 }}>
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className={`sheet ${size === 'sm' ? 'sheet-sm' : ''}`}
            drag={phone ? 'y' : false}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_e, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
            {...motionProps}
          >
            <div onPointerDown={(e) => phone && drag.start(e)} style={{ touchAction: phone ? 'none' : undefined }}>
              <div className="sheet-handle" />
              {title && (
                <div className="sheet-header">
                  <h2>{title}</h2>
                  <IconButton icon="x" label="Close" onClick={onClose} />
                </div>
              )}
            </div>
            {children}
          </motion.div>
        </motion.div>,
      ]}
    </AnimatePresence>,
    document.body,
  );
}
