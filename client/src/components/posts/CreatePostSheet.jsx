import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sheet } from '../ui/Sheet';
import { Button } from '../ui/Button';
import { api, errorMessage } from '../../api/axiosInstance';
import { invalidate, useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAutosize } from '../../hooks/useAutosize';

export function CreatePostSheet({ open, onClose, defaultGroup }) {
  const { user } = useAuth();
  const { data } = useFetch(open ? '/groups' : null);
  const [form, setForm] = useState({ groupId: '', title: '', body: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const bodyRef = useAutosize(form.body);

  useEffect(() => {
    if (open) { setForm({ groupId: defaultGroup || user?.joinedGroups?.[0]?._id || '', title: '', body: '' }); setError(''); setTouched(false); }
  }, [open, defaultGroup, user]);

  const joinedIds = new Set(user?.joinedGroups?.map((g) => g._id));
  const groups = data?.groups || [];
  const mine = groups.filter((g) => joinedIds.has(g._id));
  const others = groups.filter((g) => !joinedIds.has(g._id));
  const titleError = touched && !form.title.trim() ? 'Give your post a title.' : '';

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    if (!form.title.trim() || !form.groupId || busy) return;
    setBusy(true);
    setError('');
    try {
      const { data: res } = await api.post('/posts', form);
      invalidate('/posts?');
      onClose();
      toast('Your post is live', { tone: 'success' });
      navigate(`/post/${res.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Sheet open={open} onClose={onClose} title="Create a post">
      <form className="form" onSubmit={submit} noValidate>
        <div className="field">
          <select id="cp-group" value={form.groupId} onChange={set('groupId')} required>
            <option value="" disabled>Choose a community</option>
            {mine.length > 0 && <optgroup label="Your communities">{mine.map((g) => <option key={g._id} value={g._id}>r/{g.name}</option>)}</optgroup>}
            <optgroup label={mine.length ? 'All communities' : 'Communities'}>{others.map((g) => <option key={g._id} value={g._id}>r/{g.name}</option>)}</optgroup>
          </select>
          <label htmlFor="cp-group">Community</label>
        </div>
        <div className="field" data-invalid={!!titleError}>
          <input id="cp-title" placeholder=" " maxLength={300} value={form.title} onChange={set('title')} onBlur={() => setTouched(true)} data-autofocus />
          <label htmlFor="cp-title">Title</label>
          <span className="field-count">{form.title.length}/300</span>
          {titleError && <div className="field-error">{titleError}</div>}
        </div>
        <div className="field">
          <textarea id="cp-body" ref={bodyRef} placeholder=" " maxLength={10000} value={form.body} onChange={set('body')} />
          <label htmlFor="cp-body">Body (optional)</label>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="sheet-footer">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy} disabled={!form.groupId}>Post</Button>
        </div>
      </form>
    </Sheet>
  );
}
