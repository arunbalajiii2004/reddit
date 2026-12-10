import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { api, errorMessage } from '../../api/axiosInstance';
import { useToast } from '../../context/ToastContext';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { compact, spring } from '../../lib/format';

// Optimistic up/down vote. The number rolls up or down; a failed request rolls back with a toast.
export function VoteButtons({ endpoint, score: initialScore, myVote: initialVote, compact: small, onChange }) {
  const [state, setState] = useState({ score: initialScore, vote: initialVote });
  const [dir, setDir] = useState(1);
  const pending = useRef(false);
  const toast = useToast();
  const requireAuth = useRequireAuth();

  useEffect(() => { if (!pending.current) setState({ score: initialScore, vote: initialVote }); }, [initialScore, initialVote]);

  async function cast(e, value) {
    e.stopPropagation();
    if (!requireAuth('vote') || pending.current) return;
    const prev = state;
    const vote = prev.vote === value ? 0 : value;
    const next = { vote, score: prev.score + vote - prev.vote };
    setDir(next.score >= prev.score ? 1 : -1);
    setState(next);
    pending.current = true;
    try {
      const { data } = await api.post(endpoint, { value: vote });
      const synced = { score: data.score, vote: data.myVote };
      setState(synced);
      onChange?.(synced);
    } catch (err) {
      setState(prev);
      toast(errorMessage(err), { tone: 'error' });
    } finally {
      pending.current = false;
    }
  }

  return (
    <div className={`vote ${small ? 'compact' : ''}`} data-vote={state.vote || undefined}>
      <motion.button type="button" className="vote-btn up" aria-label="Upvote" aria-pressed={state.vote === 1} whileTap={{ scale: 0.8 }} transition={spring} onClick={(e) => cast(e, 1)}>
        <Icon name="up" size={small ? 17 : 19} fill={state.vote === 1 ? 'currentColor' : 'none'} />
      </motion.button>
      <span className="vote-score" aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout" custom={dir}>
          <motion.span
            key={state.score}
            custom={dir}
            variants={{ in: (d) => ({ y: d * 14, opacity: 0 }), at: { y: 0, opacity: 1 }, out: (d) => ({ y: d * -14, opacity: 0 }) }}
            initial="in"
            animate="at"
            exit="out"
            transition={spring}
          >
            {compact(state.score)}
          </motion.span>
        </AnimatePresence>
      </span>
      <motion.button type="button" className="vote-btn down" aria-label="Downvote" aria-pressed={state.vote === -1} whileTap={{ scale: 0.8 }} transition={spring} onClick={(e) => cast(e, -1)}>
        <Icon name="down" size={small ? 17 : 19} fill={state.vote === -1 ? 'currentColor' : 'none'} />
      </motion.button>
    </div>
  );
}
