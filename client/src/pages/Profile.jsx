import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Avatar } from '../components/ui/Avatar';
import { Button, ButtonLink } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Sheet } from '../components/ui/Sheet';
import { Page, Skeleton, EmptyState, ErrorBox } from '../components/ui/Feedback';
import { PostFeed } from '../components/posts/PostFeed';
import { JoinButton } from '../components/groups/JoinButton';
import { api, errorMessage } from '../api/axiosInstance';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { compact, softSpring } from '../lib/format';

const TABS = [
  { value: 'posts', label: 'Posts', icon: 'message' },
  { value: 'communities', label: 'Communities', icon: 'users' },
];

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const { data, error, reload, setData } = useFetch('/users/me');
  const [tab, setTab] = useState('posts');
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  if (error && !data) return <Page><ErrorBox message={error} onRetry={reload} /></Page>;
  const profile = data?.user;
  const stats = data?.stats;
  const joinedIds = new Set(user?.joinedGroups.map((g) => g._id));
  const communities = (profile?.joinedGroups || []).filter((g) => joinedIds.has(g._id));

  return (
    <Page className="page page-narrow">
      <div className="card hero-card">
        <div className="banner" style={{ background: `linear-gradient(135deg, ${user.avatarColor}, color-mix(in srgb, ${user.avatarColor} 30%, #1d1d1f))` }} />
        <div className="hero-body">
          <Avatar name={user.displayName || user.username} color={user.avatarColor} size={88} className="hero-avatar" />
          <div className="hero-names">
            <h1>{user.displayName || user.username}</h1>
            <p>u/{user.username}</p>
          </div>
          <div className="hero-actions-row">
            <Button variant="secondary" size="sm" icon="pencil" onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="ghost" size="sm" icon="logout" onClick={() => { logout(); toast('Logged out', { tone: 'info' }); navigate('/'); }}>Log out</Button>
          </div>
        </div>
        {user.bio && <p className="hero-bio">{user.bio}</p>}
        <div className="stats">
          {[['Karma', stats?.karma], ['Posts', stats?.posts], ['Saved', stats?.saved], ['Communities', user.joinedGroups.length]].map(([label, value], i) => (
            <motion.div key={label} className="stat" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.04 * i }}>
              <div className="stat-value">{value == null ? <Skeleton w={40} h={20} /> : compact(value)}</div>
              <div className="stat-label">{label}</div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="section-head" style={{ marginTop: 22 }}>
        <SegmentedControl id="profile-tab" label="Profile sections" options={TABS} value={tab} onChange={setTab} />
        <ButtonLink to="/saved" variant="ghost" size="sm" icon="bookmark">Saved posts</ButtonLink>
      </div>

      {tab === 'posts' ? (
        <PostFeed
          query="sort=new&author=me"
          empty={<div className="card"><EmptyState icon="message" title="No posts yet" text="Share something with a community and it will show up here." /></div>}
        />
      ) : !profile ? (
        <div className="group-grid">{[0, 1].map((i) => <div key={i} className="card group-card"><Skeleton h={44} /><Skeleton h={12} w="80%" /></div>)}</div>
      ) : communities.length ? (
        <div className="group-grid">
          {communities.map((g, i) => (
            <motion.div key={g._id} className="card group-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...softSpring, delay: 0.04 * i }}>
              <div className="group-card-top">
                <Avatar name={g.name} color={g.color} size={42} square />
                <Link to={`/r/${g.name}`} style={{ minWidth: 0, flex: 1 }}>
                  <b className="truncate" style={{ display: 'block' }}>r/{g.name}</b>
                  <span className="muted" style={{ fontSize: 12.5 }}>{compact(g.memberCount)} members</span>
                </Link>
              </div>
              <p>{g.description}</p>
              <JoinButton group={g} size="sm" />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon="users" title="No communities yet" text="Take the quiz and we'll suggest some.">
            <ButtonLink to="/discover" icon="sparkles">Discover communities</ButtonLink>
          </EmptyState>
        </div>
      )}

      <EditProfile
        open={editing}
        user={user}
        onClose={() => setEditing(false)}
        onSaved={(patch) => { updateUser(patch); setData((d) => d && { ...d, user: { ...d.user, ...patch } }); toast('Profile updated'); }}
      />
    </Page>
  );
}

function EditProfile({ open, user, onClose, onSaved }) {
  const [form, setForm] = useState({ displayName: '', bio: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) { setForm({ displayName: user.displayName || user.username, bio: user.bio || '' }); setError(''); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/users/me', form);
      onSaved(data.user);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Edit profile">
      <form className="form" onSubmit={submit} noValidate>
        <div className="field">
          <input id="pf-name" placeholder=" " maxLength={40} value={form.displayName} onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))} />
          <label htmlFor="pf-name">Display name</label>
        </div>
        <div className="field">
          <textarea id="pf-bio" placeholder=" " maxLength={200} value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} style={{ minHeight: 110 }} />
          <label htmlFor="pf-bio">Bio</label>
          <span className="field-count">{form.bio.length}/200</span>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-footer">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy}>Save</Button>
        </div>
      </form>
    </Sheet>
  );
}
