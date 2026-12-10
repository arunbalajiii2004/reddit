import { AnimatePresence, motion } from 'motion/react';
import { Icon } from './Icon';
import { useTheme } from '../../context/ThemeContext';
import { spring } from '../../lib/format';

const ICON = { system: 'monitor', light: 'sun', dark: 'moon' };
const LABEL = { system: 'System', light: 'Light', dark: 'Dark' };

export function ThemeToggle() {
  const { pref, cycle } = useTheme();
  return (
    <motion.button
      type="button"
      className="icon-btn"
      onClick={cycle}
      aria-label={`Theme: ${LABEL[pref]}. Click to change.`}
      title={`Theme: ${LABEL[pref]}`}
      whileTap={{ scale: 0.88 }}
      transition={spring}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={pref}
          style={{ display: 'grid' }}
          initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
          transition={spring}
        >
          <Icon name={ICON[pref]} size={20} />
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
