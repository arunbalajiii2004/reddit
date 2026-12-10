import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import { SavedRow } from './SavedRow';
import { softSpring } from '../../lib/format';

const COLORS = ['#ff6a3d', '#7c5cff', '#16a34a', '#0ea5e9', '#e11d48', '#f59e0b', '#14b8a6', '#a855f7'];
const titleOf = (terms) => (terms?.length ? terms.slice(0, 2).join(' & ') : 'Topic');

// Saved posts grouped into topics found by TF-IDF + K-means on the server.
export function ClusterView({ items, rowProps, onCluster, clustering }) {
  const [closed, setClosed] = useState(() => new Set());

  const { clusters, unsorted } = useMemo(() => {
    const map = new Map();
    const unsorted = [];
    for (const item of items) {
      if (item.clusterId == null) { unsorted.push(item); continue; }
      if (!map.has(item.clusterId)) map.set(item.clusterId, { id: item.clusterId, terms: item.clusterTerms, items: [] });
      map.get(item.clusterId).items.push(item);
    }
    const clusters = [...map.values()].sort((a, b) => b.items.length - a.items.length).map((c, i) => ({ ...c, color: COLORS[i % COLORS.length] }));
    return { clusters, unsorted };
  }, [items]);

  if (!clusters.length) {
    return (
      <div className="card">
        <EmptyState icon="layers" title="Organize by topic" text={`We'll read your ${items.length} saved posts and group similar ones together automatically.`}>
          <Button icon="sparkles" busy={clustering} onClick={onCluster} disabled={items.length < 2}>Group my saved posts</Button>
        </EmptyState>
      </div>
    );
  }

  const toggle = (id) => setClosed((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const groups = unsorted.length ? [...clusters, { id: 'unsorted', terms: null, items: unsorted, unsorted: true }] : clusters;

  return (
    <>
      <div className="card topics-banner">
        <div className="icon-wrap"><Icon name="sparkles" size={20} /></div>
        <div style={{ minWidth: 0 }}>
          <h3>{clusters.length} topics found in your saved posts</h3>
          <p>Grouped by what the posts are about (TF-IDF + K-means clustering).{unsorted.length ? ` ${unsorted.length} new save${unsorted.length === 1 ? '' : 's'} not grouped yet.` : ''}</p>
        </div>
        <Button variant="secondary" size="sm" icon="refresh" busy={clustering} onClick={onCluster}>Re-group</Button>
      </div>
      <div className="cluster-list">
        {groups.map((c, i) => {
          const open = !closed.has(c.id);
          return (
            <motion.section
              key={c.id}
              layout="position"
              className={`card cluster ${c.unsorted ? 'cluster-unsorted' : ''}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...softSpring, delay: i * 0.04 }}
            >
              <button type="button" className="cluster-head" aria-expanded={open} onClick={() => toggle(c.id)}>
                <span className="cluster-dot" style={{ background: c.color }} />
                <span style={{ minWidth: 0 }}>
                  <span className="cluster-title" style={{ display: 'block' }}>{c.unsorted ? 'Not grouped yet' : titleOf(c.terms)}</span>
                  <span className="cluster-sub">
                    {c.items.length} post{c.items.length === 1 ? '' : 's'}
                    {!c.unsorted && c.terms?.length > 0 && <> · {c.terms.join(', ')}</>}
                  </span>
                </span>
                <Icon name="chevronDown" size={20} className="chev" />
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    key="body"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div className="cluster-body">
                      {c.items.map((item) => <SavedRow key={item.post._id} item={item} {...rowProps} />)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          );
        })}
      </div>
    </>
  );
}
