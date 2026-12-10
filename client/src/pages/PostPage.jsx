import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Menu, MenuItem } from '../components/ui/Menu';
import { Sheet } from '../components/ui/Sheet';
import { Page, Skeleton, EmptyState } from '../components/ui/Feedback';
import { VoteButtons } from '../components/posts/VoteButtons';
import { SaveButton, ShareButton } from '../components/posts/PostActions';
import { CommentTree } from '../components/comments/CommentTree';
import { AboutCommunity } from '../components/groups/RailCards';
import { JoinButton } from '../components/groups/JoinButton';
import { api, errorMessage } from '../api/axiosInstance';
import { useFetch, patchPost, invalidate } from '../hooks/useFetch';
import { useAutosize } from '../hooks/useAutosize';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo, plural } from '../lib/format';

export default function PostPage() {
  const { id } = useParams();
  const { data, error, setData, reload } = useFetch(`/posts/${id}`);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // "#comments" in the link scrolls to the discussion once the post has loaded.
  useEffect(() => {
    if (data && location.hash === '#comments') document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [!!data, location.hash]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !data) {
    return (
      <Page className="page page-narrow">
        <div className="card"><EmptyState icon="info" title="Post not available" text={error}><Button onClick={reload}>Try again</Button></EmptyState></div>
      </Page>
    );
  }
  if (!data) return <Page className="page page-narrow"><PostPageSkeleton /></Page>;

  const { post, comments } = data;
  const mine = user && String(user._id) === String(post.author._id);

  const addComment = (c) => {
    setData((d) => ({ ...d, post: { ...d.post, commentCount: d.post.commentCount + 1 }, comments: [...d.comments, c] }));
    patchPost(post._id, { commentCount: post.commentCount + 1 });
  };

  async function remove() {
    setDeleting(true);
    try {
      await api.delete(`/posts/${post._id}`);
      invalidate('/posts');
      invalidate('/saved');
      toast('Post deleted');
      navigate('/', { replace: true });
    } catch (err) {
      toast(errorMessage(err), { tone: 'error' });
      setDeleting(false);
    }
  }

  return (
    <Page>
      <div className="page-grid">
        <div className="page-col">
          <Button variant="ghost" size="sm" icon="arrowLeft" className="back-link" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))}>Back</Button>

          <article className="card post-detail">
            <div className="post-meta">
              <Avatar name={post.group.name} color={post.group.color} size={28} square />
              <div style={{ minWidth: 0 }}>
                <Link to={`/r/${post.group.name}`} className="group-link">r/{post.group.name}</Link>
                <div style={{ fontSize: 12.5 }}>u/{post.author.username} · {timeAgo(post.createdAt)}{post.updatedAt && new Date(post.updatedAt) - new Date(post.createdAt) > 60000 ? ' · edited' : ''}</div>
              </div>
              <span className="more">
                {mine && (
                  <Menu label="Post options">
                    <MenuItem icon="pencil" onSelect={() => setEditing(true)}>Edit post</MenuItem>
                    <MenuItem icon="trash" danger onSelect={() => setConfirmDelete(true)}>Delete post</MenuItem>
                  </Menu>
                )}
              </span>
            </div>

            {editing ? (
              <EditForm
                post={post}
                onCancel={() => setEditing(false)}
                onSaved={(patch) => {
                  setData((d) => ({ ...d, post: { ...d.post, ...patch } }));
                  patchPost(post._id, patch);
                  setEditing(false);
                  toast('Post updated');
                }}
              />
            ) : (
              <>
                <h1 className="post-title">{post.title}</h1>
                {post.body && <p className="post-body-full">{post.body}</p>}
              </>
            )}

            <div className="post-actions">
              <VoteButtons endpoint={`/posts/${post._id}/vote`} score={post.score} myVote={post.myVote} onChange={({ score, vote }) => { patchPost(post._id, { score, myVote: vote }); setData((d) => ({ ...d, post: { ...d.post, score, myVote: vote } })); }} />
              <a href="#comments" className="action" onClick={(e) => { e.preventDefault(); document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                <Icon name="message" size={18} /><span>{plural(post.commentCount, 'comment')}</span>
              </a>
              <SaveButton postId={post._id} saved={post.saved} onChange={(saved) => setData((d) => ({ ...d, post: { ...d.post, saved } }))} />
              <ShareButton postId={post._id} title={post.title} />
            </div>
          </article>

          <div className="only-compact" style={{ marginTop: 12 }}>
            <div className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar name={post.group.name} color={post.group.color} size={36} square />
              <Link to={`/r/${post.group.name}`} style={{ flex: 1, minWidth: 0 }}>
                <b className="truncate" style={{ display: 'block' }}>r/{post.group.name}</b>
                <span className="muted" style={{ fontSize: 12.5 }}>{post.group.title}</span>
              </Link>
              <JoinButton group={post.group} size="sm" />
            </div>
          </div>

          <section className="card comments-card" id="comments" style={{ scrollMarginTop: 'calc(var(--header-offset) + 12px)' }} aria-label="Comments">
            <div className="comments-head">
              <h2>{plural(post.commentCount, 'comment')}</h2>
              <span className="comments-hint hide-mobile"><Icon name="info" size={14} />Hover a thread line to see the branch, click it to collapse</span>
            </div>
            <CommentTree postId={post._id} opId={post.author._id} comments={comments} onAdd={addComment} />
          </section>
        </div>

        <aside className="rail" aria-label="About the community">
          <CommunityRail group={post.group} />
        </aside>
      </div>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete post?" size="sm">
        <p className="lead">This removes the post and all of its comments. You can't undo this.</p>
        <div className="sheet-footer">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button variant="danger" busy={deleting} onClick={remove} data-autofocus>Delete</Button>
        </div>
      </Sheet>
    </Page>
  );
}

function CommunityRail({ group }) {
  const { data } = useFetch(`/groups/${group.name}`);
  const [count, setCount] = useState(null);
  const full = data?.group ? { ...data.group, memberCount: count ?? data.group.memberCount } : group;
  return <AboutCommunity group={full} onCount={setCount} />;
}

function EditForm({ post, onCancel, onSaved }) {
  const [title, setTitle] = useState(post.title);
  const [body, setBody] = useState(post.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useAutosize(body);

  async function save(e) {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required.'); return; }
    setBusy(true);
    try {
      const { data } = await api.put(`/posts/${post._id}`, { title, body });
      onSaved(data);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={save} style={{ margin: '14px 0 16px' }}>
      <div className="field">
        <input id="edit-title" placeholder=" " maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        <label htmlFor="edit-title">Title</label>
      </div>
      <div className="field">
        <textarea id="edit-body" ref={bodyRef} placeholder=" " maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} />
        <label htmlFor="edit-body">Body</label>
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>Save changes</Button>
      </div>
    </form>
  );
}

function PostPageSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton w={80} h={30} r={15} style={{ marginBottom: 14 }} />
      <div className="card post-detail">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Skeleton w={28} h={28} r={9} /><Skeleton w={160} h={12} /></div>
        <Skeleton h={26} w="85%" r={8} style={{ margin: '18px 0 12px' }} />
        <Skeleton h={14} w="100%" style={{ marginBottom: 8 }} />
        <Skeleton h={14} w="92%" style={{ marginBottom: 8 }} />
        <Skeleton h={14} w="70%" style={{ marginBottom: 18 }} />
        <div style={{ display: 'flex', gap: 8 }}><Skeleton w={98} h={36} r={18} /><Skeleton w={120} h={36} r={18} /></div>
      </div>
      <div className="card comments-card">
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
            <Skeleton w={30} h={30} r={15} />
            <div style={{ flex: 1 }}><Skeleton w={140} h={11} style={{ marginBottom: 10 }} /><Skeleton w="90%" h={13} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
