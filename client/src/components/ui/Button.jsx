import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon } from './Icon';
import { spring } from '../../lib/format';

const MotionLink = motion.create(Link);
const cls = ({ variant = 'primary', size, block, className = '' }) =>
  ['btn', `btn-${variant}`, size && `btn-${size}`, block && 'btn-block', className].filter(Boolean).join(' ');

export const Button = forwardRef(function Button(
  { variant, size, block, busy = false, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  const off = disabled || busy;
  return (
    <motion.button
      ref={ref}
      type={type}
      className={cls({ variant, size, block, className })}
      disabled={off}
      data-busy={busy || undefined}
      aria-busy={busy || undefined}
      whileTap={off ? undefined : { scale: 0.97 }}
      transition={spring}
      {...rest}
    >
      {busy && <span className="spinner" aria-hidden="true" />}
      <span className="btn-content">
        {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} stroke={2.2} />}
        {children}
      </span>
    </motion.button>
  );
});

export function ButtonLink({ variant, size, block, icon, className, children, ...rest }) {
  return (
    <MotionLink className={cls({ variant, size, block, className })} whileTap={{ scale: 0.97 }} transition={spring} {...rest}>
      <span className="btn-content">
        {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} stroke={2.2} />}
        {children}
      </span>
    </MotionLink>
  );
}

export const IconButton = forwardRef(function IconButton(
  { icon, label, size = 'md', iconSize, className = '', active, fill, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type="button"
      className={`icon-btn ${size === 'sm' ? 'icon-btn-sm' : ''} ${className}`}
      aria-label={label}
      title={label}
      aria-pressed={active}
      whileTap={{ scale: 0.88 }}
      transition={spring}
      {...rest}
    >
      <Icon name={icon} size={iconSize || (size === 'sm' ? 18 : 20)} fill={fill} />
    </motion.button>
  );
});
