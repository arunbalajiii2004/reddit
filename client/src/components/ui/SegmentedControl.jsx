import { motion } from 'motion/react';
import { Icon } from './Icon';
import { spring } from '../../lib/format';

// iOS-style segmented control; the thumb slides between options with a shared layout animation.
export function SegmentedControl({ id, options, value, onChange, label, className = '' }) {
  return (
    <div className={`seg ${className}`} role="group" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" className="seg-item" aria-pressed={on} onClick={() => !on && onChange(o.value)}>
            {on && <motion.span layoutId={`seg-${id}`} className="seg-thumb" transition={spring} />}
            {o.icon && <Icon name={o.icon} size={16} stroke={2.2} />}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
