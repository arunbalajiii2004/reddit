import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { Avatar } from '../ui/Avatar';
import { api } from '../../api/axiosInstance';
import { compact } from '../../lib/format';

// Search communities and posts as you type. Arrow keys move, Enter opens, Esc closes.
export function SearchBox({ inline = false, autoFocus = false, onDone }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState({ groups: [], posts: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const root = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) { setRes({ groups: [], posts: [] }); setLoading(false); return; }
    setLoading(true);
    const controller = new AbortController();
    const t = setTimeout(() => {
      api.get('/search', { params: { q: term }, signal: controller.signal })
        .then((r) => { setRes(r.data); setActive(0); setLoading(false); })
        .catch(() => setLoading(false));
    }, 160);
    return () => { clearTimeout(t); controller.abort(); };
  }, [q]);

  useEffect(() => {
    if (inline) return;
    const onDown = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [inline]);

  const items = [
    ...res.groups.map((g) => ({ key: g._id, to: `/r/${g.name}`, kind: 'group', g })),
    ...res.posts.map((p) => ({ key: p._id, to: `/post/${p._id}`, kind: 'post', p })),
  ];

  const go = (item) => {
    navigate(item.to);
    setOpen(false);
    setQ('');
    input.current?.blur();
    onDone?.();
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && items[active]) { e.preventDefault(); go(items[active]); }
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
  };

  const showPanel = (inline || open) && q.trim();

  const panel = (
    <div className={`search-panel ${inline ? 'inline' : ''}`} role="listbox" id="search-results">
      {!items.length && (
        <div className="search-empty">{loading ? 'Searching…' : `No results for "${q.trim()}"`}</div>
      )}
      {res.groups.length > 0 && <div className="search-section">Communities</div>}
      {items.map((item, i) => (
        <div key={item.key}>
          {item.kind === 'post' && i === res.groups.length && <div className="search-section">Posts</div>}
          <button
            type="button"
            role="option"
            aria-selected={i === active}
            data-active={i === active}
            className="search-item"
            onMouseEnter={() => setActive(i)}
            onClick={() => go(item)}
          >
            {item.kind === 'group' ? (
              <>
                <Avatar name={item.g.name} color={item.g.color} size={32} square />
                <span className="truncate">
                  <span className="search-item-title">r/{item.g.name}</span>
                  <span className="search-item-sub"> · {compact(item.g.memberCount)} members</span>
                </span>
              </>
            ) : (
              <>
                <span className="icon-btn icon-btn-sm" style={{ background: 'var(--surface-2)' }}><Icon name="message" size={16} /></span>
                <span style={{ minWidth: 0 }}>
                  <span className="search-item-title truncate" style={{ display: 'block' }}>{item.p.title}</span>
                  <span className="search-item-sub">r/{item.p.group?.name} · {compact(item.p.score)} votes</span>
                </span>
              </>
            )}
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="search" ref={root}>
      <label className="search-field">
        <Icon name="search" size={18} />
        <span className="sr-only">Search</span>
        <input
          ref={input}
          type="search"
          value={q}
          placeholder="Search communities and posts"
          autoFocus={autoFocus}
          autoComplete="off"
          aria-controls="search-results"
          aria-expanded={!!showPanel}
          role="combobox"
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        {q && (
          <button type="button" className="icon-btn icon-btn-sm" aria-label="Clear search" onClick={() => { setQ(''); input.current?.focus(); }} style={{ marginRight: -8 }}>
            <Icon name="x" size={16} />
          </button>
        )}
      </label>
      {inline ? showPanel && panel : (
        <AnimatePresence>
          {showPanel && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              style={{ position: 'absolute', inset: '100% 0 auto 0', zIndex: 45 }}
            >
              {panel}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
