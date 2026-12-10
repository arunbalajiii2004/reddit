import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { api, errorMessage } from '../../api/axiosInstance';
import { invalidate, patchPost } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { spring } from '../../lib/format';

export function SaveButton({ postId, saved: initial, onChange }) {
  const [saved, setSaved] = useState(initial);
  const pending = useRef(false);
  const toast = useToast();
  const requireAuth = useRequireAuth();
  useEffect(() => { if (!pending.current) setSaved(initial); }, [initial]);

  async function toggle(e) {
    e.stopPropagation();
    if (!requireAuth('save posts') || pending.current) return;
    const next = !saved;
    setSaved(next);
    pending.current = true;
    try {
      if (next) await api.post('/saved', { postId });
      else await api.delete(`/saved/${postId}`);
      patchPost(postId, { saved: next });
      invalidate('/saved');
      invalidate('/folders');
      onChange?.(next);
      toast(next ? 'Saved' : 'Removed from saved', { tone: 'success' });
    } catch (err) {
      setSaved(!next);
      toast(errorMessage(err), { tone: 'error' });
    } finally {
      pending.current = false;
    }
  }

  return (
    <motion.button type="button" className={`action ${saved ? 'is-on' : ''}`} aria-pressed={saved} whileTap={{ scale: 0.92 }} transition={spring} onClick={toggle}>
      <motion.span style={{ display: 'grid' }} animate={{ scale: saved ? [1, 1.3, 1] : 1 }} transition={{ duration: 0.35 }}>
        <Icon name="bookmark" size={18} fill={saved ? 'currentColor' : 'none'} />
      </motion.span>
      <span className="label">{saved ? 'Saved' : 'Save'}</span>
    </motion.button>
  );
}

export function ShareButton({ postId, title }) {
  const toast = useToast();
  async function share(e) {
    e.stopPropagation();
    const url = `${window.location.origin}/post/${postId}`;
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', { tone: 'success' }); }
    } catch (err) {
      if (err?.name !== 'AbortError') toast('Could not copy the link', { tone: 'error' });
    }
  }
  return (
    <motion.button type="button" className="action" whileTap={{ scale: 0.92 }} transition={spring} onClick={share}>
      <Icon name="share" size={18} /><span className="label">Share</span>
    </motion.button>
  );
}
