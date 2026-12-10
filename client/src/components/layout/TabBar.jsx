import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { spring } from '../../lib/format';

const TABS = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/discover', label: 'Discover', icon: 'sparkles' },
  null,
  { to: '/saved', label: 'Saved', icon: 'bookmark' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

export function TabBar({ onCompose }) {
  return (
    <nav className="tabbar" aria-label="Tabs">
      {TABS.map((t) =>
        t ? (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                <motion.span style={{ display: 'grid' }} animate={{ scale: isActive ? 1.08 : 1, y: isActive ? -1 : 0 }} transition={spring}>
                  <Icon name={t.icon} size={23} stroke={isActive ? 2.3 : 1.9} fill={isActive && t.icon === 'bookmark' ? 'currentColor' : 'none'} />
                </motion.span>
                <span>{t.label}</span>
              </>
            )}
          </NavLink>
        ) : (
          <motion.button key="create" type="button" className="tab-item" onClick={onCompose} whileTap={{ scale: 0.9 }} transition={spring} aria-label="Create post">
            <span className="tab-create"><Icon name="plus" size={22} stroke={2.6} /></span>
          </motion.button>
        ),
      )}
    </nav>
  );
}
