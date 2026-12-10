import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from './Icon';
import { IconButton } from './Button';

const MenuContext = createContext(() => {});

// Dropdown menu. Opens below its trigger, or above it when there is no room below.
export function Menu({ icon = 'more', label, align = 'right', renderTrigger, children, className = '' }) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState('bottom');
  const anchor = useRef(null);
  const menu = useRef(null);
  const trigger = useRef(null);

  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const rect = anchor.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setSide(below < 320 && rect.top > below ? 'top' : 'bottom');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!anchor.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...(menu.current?.querySelectorAll('.menu-item') || [])];
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    const raf = requestAnimationFrame(() => menu.current?.querySelector('.menu-item')?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (e) => { e.stopPropagation(); setOpen((o) => !o); };
  const close = () => setOpen(false);

  return (
    <span className={`menu-anchor ${className}`} ref={anchor} onClick={(e) => e.stopPropagation()}>
      {renderTrigger
        ? renderTrigger({ ref: trigger, onClick: toggle, 'aria-expanded': open, 'aria-haspopup': 'menu' })
        : <IconButton ref={trigger} icon={icon} label={label} size="sm" onClick={toggle} aria-expanded={open} aria-haspopup="menu" />}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menu}
            role="menu"
            className="menu"
            data-side={side}
            data-align={align}
            initial={{ opacity: 0, scale: 0.94, y: side === 'bottom' ? -4 : 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 500, damping: 34 }}
          >
            <MenuContext.Provider value={close}>{children}</MenuContext.Provider>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

export function MenuItem({ icon, children, onSelect, checked, danger }) {
  const close = useContext(MenuContext);
  return (
    <button type="button" role="menuitem" className={`menu-item ${danger ? 'danger' : ''}`} onClick={() => { close(); onSelect?.(); }}>
      {icon && <Icon name={icon} size={18} />}
      <span className="truncate">{children}</span>
      {checked && <Icon name="check" size={16} stroke={2.6} className="check" />}
    </button>
  );
}

export const MenuSeparator = () => <div className="menu-sep" role="separator" />;
export const MenuLabel = ({ children }) => <div className="menu-label">{children}</div>;
