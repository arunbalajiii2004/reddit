import { createContext, useContext, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { VoteButtons } from '../posts/VoteButtons';
import { api, errorMessage } from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useAutosize } from '../../hooks/useAutosize';
import { timeAgo } from '../../lib/format';

const TreeContext = createContext(null);
const collapse = { initial: { height: 0, opacity: 0 }, animate: { height: 'auto', opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: { duration: 0.26, ease: [0.2, 0.8, 0.2, 1] } };

export function Composer({ postId, parentId, onPosted, onCancel, autoFocus, placeholder = 'Add a comment' }) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const ref = useAutosize(body);

  async function submit(e) {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/posts/${postId}/comments`, { body, parentId });
      setBody('');
      onPosted({ ...data, isNew: true });
    } catch (err) {
      toast(errorMessage(err), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        ref={ref}
        value={body}
        rows={1}
        maxLength={10000}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e); if (e.key === 'Escape') onCancel?.(); }}
      />
      <div className="composer-actions">
        <span className="muted hide-mobile">Ctrl + Enter to send</span>
        {onCancel && <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" size="sm" busy={busy} disabled={!body.trim()}>{parentId ? 'Reply' : 'Comment'}</Button>
      </div>
    </form>
  );
}

function Comment({ c }) {
  const { kids, counts, collapsed, toggle, replyTo, setReplyTo, postId, opId, add } = useContext(TreeContext);
  const [active, setActive] = useState(false);
  const requireAuth = useRequireAuth();
  const isCollapsed = collapsed.has(c._id);
  const children = kids.get(c._id) || [];
  const hidden = counts.get(c._id) || 0;
  const name = c.author?.username || 'deleted';
  const hot = { onPointerEnter: () => setActive(true), onPointerLeave: () => setActive(false), onFocus: () => setActive(true), onBlur: () => setActive(false) };

  return (
    <div className={`comment ${active ? 'is-active' : ''} ${c.isNew ? 'is-new' : ''}`} id={`c-${c._id}`}>
      <div className="c-gutter">
        <Avatar name={name} color={c.author?.avatarColor} size={c.depth ? 26 : 30} />
        {!isCollapsed && (
          <button
            type="button"
            className="thread-line"
            aria-label={`Collapse u/${name}'s comment${hidden ? ` and ${hidden} ${hidden === 1 ? 'reply' : 'replies'}` : ''}`}
            aria-expanded="true"
            title="Click to collapse this thread"
            onClick={() => toggle(c._id)}
            {...hot}
          />
        )}
      </div>
      <div className="c-body">
        <div className="c-head">
          <span className="c-author truncate">u/{name}</span>
          {String(c.author?._id) === String(opId) && <span className="chip chip-accent c-op">OP</span>}
          <span className="c-time">· {timeAgo(c.createdAt)}</span>
          {isCollapsed && (
            <>
              <span className="c-hidden">· {hidden ? `${hidden} ${hidden === 1 ? 'reply' : 'replies'} hidden` : 'collapsed'}</span>
              <Icon name="plusCircle" size={16} style={{ color: 'var(--text-3)', marginLeft: 2, flexShrink: 0 }} />
              <button type="button" className="c-expand" aria-expanded="false" aria-label={`Expand u/${name}'s thread`} onClick={() => toggle(c._id)} />
            </>
          )}
        </div>
        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div key="content" className="c-collapse-wrap" {...collapse}>
              <p className="c-text">{c.body}</p>
              <div className="c-actions">
                <VoteButtons compact endpoint={`/posts/comments/${c._id}/vote`} score={c.score} myVote={c.myVote} />
                <button type="button" className="action" onClick={() => requireAuth('reply') && setReplyTo(replyTo === c._id ? null : c._id)}>
                  <Icon name="message" size={16} /><span>Reply</span>
                </button>
                {children.length > 0 && (
                  <button type="button" className="action" onClick={() => toggle(c._id)} aria-label="Collapse thread" {...hot}>
                    <Icon name="minusCircle" size={16} /><span className="hide-mobile">Collapse</span>
                  </button>
                )}
              </div>
              <AnimatePresence initial={false}>
                {replyTo === c._id && (
                  <motion.div key="reply" className="c-collapse-wrap" {...collapse}>
                    <div className="reply-box">
                      <Composer
                        postId={postId}
                        parentId={c._id}
                        autoFocus
                        placeholder={`Reply to u/${name}`}
                        onCancel={() => setReplyTo(null)}
                        onPosted={(nc) => { add(nc); setReplyTo(null); }}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              {children.length > 0 && (
                <div className="c-children">
                  {children.map((k) => <Comment key={k._id} c={k} />)}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Nested comments with thread lines: hover a line to highlight its whole branch, click it to collapse.
export function CommentTree({ postId, opId, comments, onAdd }) {
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [replyTo, setReplyTo] = useState(null);
  const { user } = useAuth();
  const requireAuth = useRequireAuth();

  const { roots, kids, counts } = useMemo(() => {
    const kids = new Map();
    for (const c of comments) {
      const key = c.parent || 'root';
      if (!kids.has(key)) kids.set(key, []);
      kids.get(key).push(c);
    }
    const order = (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || b.score - a.score || new Date(a.createdAt) - new Date(b.createdAt);
    for (const list of kids.values()) list.sort(order);
    const counts = new Map();
    const count = (id) => {
      const list = kids.get(id) || [];
      const n = list.reduce((s, k) => s + 1 + count(k._id), 0);
      counts.set(id, n);
      return n;
    };
    for (const c of kids.get('root') || []) count(c._id);
    return { roots: kids.get('root') || [], kids, counts };
  }, [comments]);

  const toggle = (id) => setCollapsed((s) => {
    const n = new Set(s);
    if (!n.delete(id)) n.add(id);
    return n;
  });

  const add = (c) => {
    if (c.parent) setCollapsed((s) => { const n = new Set(s); n.delete(c.parent); return n; });
    onAdd(c);
  };

  const ctx = { kids, counts, collapsed, toggle, replyTo, setReplyTo, postId, opId, add };

  return (
    <TreeContext.Provider value={ctx}>
      {user ? (
        <Composer postId={postId} onPosted={add} placeholder="Join the conversation" />
      ) : (
        <Button variant="secondary" block icon="message" onClick={() => requireAuth('comment')}>Log in to comment</Button>
      )}
      {roots.length ? (
        <div className="comment-list">
          {roots.map((c) => <Comment key={c._id} c={c} />)}
        </div>
      ) : (
        <p className="muted" style={{ textAlign: 'center', padding: '28px 0 8px' }}>No comments yet. Start the conversation.</p>
      )}
    </TreeContext.Provider>
  );
}
