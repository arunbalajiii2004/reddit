import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { spring } from '../../lib/format';

const LINKS = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/discover', label: 'Discover', icon: 'sparkles', badge: 'New' },
  { to: '/saved', label: 'Saved', icon: 'bookmark' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

function NavItem({ to, end, label, title, pillId, children }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title={title || label}>
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId={pillId} className="nav-pill" transition={spring} />}
          {children}
        </>
      )}
    </NavLink>
  );
}

// Used in the desktop sidebar and in the phone drawer (pillPrefix keeps their animations apart).
export function SideNav({ pillPrefix = 'side' }) {
  const { user } = useAuth();
  const pill = `${pillPrefix}-pill`;
  return (
    <nav aria-label="Main">
      <div className="nav-list">
        {LINKS.map((l) => (
          <NavItem key={l.to} {...l} pillId={pill}>
            <Icon name={l.icon} size={21} />
            <span className="nav-label">{l.label}</span>
            {l.badge && <span className="nav-badge">{l.badge}</span>}
          </NavItem>
        ))}
      </div>
      <div className="nav-divider" />
      <div className="nav-section">Your communities</div>
      <div className="nav-list">
        {user?.joinedGroups?.length ? (
          user.joinedGroups.map((g) => (
            <NavItem key={g._id} to={`/r/${g.name}`} label={g.title} title={`r/${g.name}`} pillId={pill}>
              <Avatar name={g.name} color={g.color} size={26} square />
              <span className="nav-label truncate">r/{g.name}</span>
            </NavItem>
          ))
        ) : (
          <p className="nav-empty">{user ? <>No communities yet. <NavLink to="/discover">Find some</NavLink></> : <>Log in to see your communities.</>}</p>
        )}
      </div>
      <div className="nav-footer">reddit+ · a student redesign.<br />Not affiliated with Reddit, Inc.</div>
    </nav>
  );
}
