import { useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { api, errorMessage } from '../../api/axiosInstance';
import { invalidate } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useRequireAuth } from '../../hooks/useRequireAuth';

// Joined state comes from the logged-in user, so every Join button on screen agrees.
export function JoinButton({ group, size = 'sm', onCount, block }) {
  const { user, setJoined } = useAuth();
  const toast = useToast();
  const requireAuth = useRequireAuth();
  const pending = useRef(false);
  const [hover, setHover] = useState(false);
  const joined = !!user?.joinedGroups?.some((g) => g._id === group._id);

  async function toggle(e) {
    e.stopPropagation();
    if (!requireAuth('join communities') || pending.current) return;
    const next = !joined;
    pending.current = true;
    setJoined(group, next);
    try {
      const { data } = next ? await api.post(`/groups/${group._id}/join`) : await api.delete(`/groups/${group._id}/join`);
      onCount?.(data.memberCount);
      invalidate('/users/me');
      if (next) toast(`Joined r/${group.name}`, { tone: 'success' });
    } catch (err) {
      setJoined(group, !next);
      toast(errorMessage(err), { tone: 'error' });
    } finally {
      pending.current = false;
    }
  }

  return (
    <Button
      size={size}
      block={block}
      variant={joined ? 'outline' : 'primary'}
      icon={joined ? (hover ? 'x' : 'check') : 'plus'}
      onClick={toggle}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
      aria-pressed={joined}
      style={{ minWidth: 96 }}
    >
      {joined ? (hover ? 'Leave' : 'Joined') : 'Join'}
    </Button>
  );
}
