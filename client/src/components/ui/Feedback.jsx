import { motion } from 'motion/react';
import { Icon } from './Icon';
import { Button } from './Button';
import { softSpring } from '../../lib/format';

export const Skeleton = ({ w = '100%', h = 14, r = 8, style }) => (
  <div className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />
);

export function PostSkeleton() {
  return (
    <div className="card post-card" aria-hidden="true" style={{ cursor: 'default' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Skeleton w={22} h={22} r={7} /><Skeleton w={140} h={12} />
      </div>
      <Skeleton h={18} w="78%" style={{ margin: '14px 0 10px' }} />
      <Skeleton h={12} w="96%" style={{ marginBottom: 8 }} />
      <Skeleton h={12} w="64%" style={{ marginBottom: 14 }} />
      <div style={{ display: 'flex', gap: 8, paddingBottom: 6 }}>
        <Skeleton w={98} h={34} r={17} /><Skeleton w={70} h={34} r={17} /><Skeleton w={70} h={34} r={17} />
      </div>
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="saved-row" aria-hidden="true">
      <Skeleton w={44} h={44} r={13} />
      <div><Skeleton h={14} w="80%" style={{ marginBottom: 8 }} /><Skeleton h={11} w="45%" /></div>
      <Skeleton w={34} h={34} r={17} />
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, text, children }) {
  return (
    <motion.div className="empty" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}>
      <div className="empty-icon"><Icon name={icon} size={26} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </motion.div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="error-box" role="alert">
      <Icon name="info" size={18} />
      <span>{message}</span>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

// Page wrapper: every route fades and lifts in with a spring.
export function Page({ children, className = 'page' }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}>
      {children}
    </motion.div>
  );
}
