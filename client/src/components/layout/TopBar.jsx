import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, ButtonLink, IconButton } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Menu, MenuItem, MenuSeparator, MenuLabel } from '../ui/Menu';
import { Sheet } from '../ui/Sheet';
import { ThemeToggle } from '../ui/ThemeToggle';
import { SearchBox } from './SearchBox';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="bm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a45" /><stop offset="1" stopColor="#d63500" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#bm)" />
      <path d="M16 9v14M9 16h14" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export function TopBar({ onMenu, onCompose }) {
  const { user, logout } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <header className="topbar">
      <IconButton icon="menu" label="Open navigation" className="only-mobile" onClick={onMenu} />
      <Link to="/" className="brand" aria-label="reddit+ home">
        <BrandMark />
        <span className="brand-text">reddit<span>+</span></span>
      </Link>

      <div className="topbar-search">
        <div className="hide-mobile" style={{ width: '100%', display: 'flex', justifyContent: 'center' }}><SearchBox /></div>
        <IconButton icon="search" label="Search" className="only-mobile" onClick={() => setSearchOpen(true)} />
      </div>

      <div className="topbar-actions">
        <Button variant="ghost" icon="plus" className="hide-mobile" onClick={onCompose}>Create</Button>
        <ThemeToggle />
        {user ? (
          <Menu
            label="Account"
            renderTrigger={(props) => (
              <button type="button" className="icon-btn" aria-label="Account menu" {...props}>
                <Avatar name={user.displayName || user.username} color={user.avatarColor} size={32} />
              </button>
            )}
          >
            <MenuLabel>u/{user.username}</MenuLabel>
            <MenuItem icon="user" onSelect={() => navigate('/profile')}>Profile</MenuItem>
            <MenuItem icon="bookmark" onSelect={() => navigate('/saved')}>Saved posts</MenuItem>
            <MenuItem icon="sparkles" onSelect={() => navigate('/discover')}>Discover communities</MenuItem>
            <MenuSeparator />
            <MenuItem icon="logout" onSelect={() => { logout(); toast('Logged out', { tone: 'info' }); navigate('/'); }}>Log out</MenuItem>
          </Menu>
        ) : (
          <ButtonLink to="/login" size="sm" variant="primary">Log in</ButtonLink>
        )}
      </div>

      <Sheet open={searchOpen} onClose={() => setSearchOpen(false)} title="Search">
        <SearchBox inline autoFocus onDone={() => setSearchOpen(false)} />
      </Sheet>
    </header>
  );
}
