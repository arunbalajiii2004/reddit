import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Page, Skeleton, EmptyState } from '../components/ui/Feedback';
import { PostFeed } from '../components/posts/PostFeed';
import { JoinButton } from '../components/groups/JoinButton';
import { AboutCommunity, RailFooter } from '../components/groups/RailCards';
import { useFetch } from '../hooks/useFetch';
import { compact } from '../lib/format';

const SORTS = [
  { value: 'best', label: 'Best', icon: 'flame' },
  { value: 'new', label: 'New', icon: 'clock' },
  { value: 'top', label: 'Top', icon: 'chart' },
];

export default function Community() {
  const { name } = useParams();
  const [params, setParams] = useSearchParams();
  const sort = SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'best';
  const { data, error } = useFetch(`/groups/${name}`);
  const [count, setCount] = useState(null);

  if (error && !data) return <Page><div className="card"><EmptyState icon="compass" title="Community not found" text={error} /></div></Page>;
  const group = data?.group && { ...data.group, memberCount: count ?? data.group.memberCount };

  return (
    <Page>
      <div className="card hero-card" style={{ marginBottom: 20 }}>
        <div className="banner" style={{ background: group ? `linear-gradient(135deg, ${group.color}, color-mix(in srgb, ${group.color} 45%, #000))` : 'var(--skeleton)' }} />
        <div className="hero-body" style={{ paddingBottom: 18 }}>
          {group ? <Avatar name={group.name} color={group.color} size={84} square className="hero-avatar" /> : <Skeleton w={84} h={84} r={25} />}
          <div className="hero-names">
            {group ? (
              <>
                <h1>r/{group.name}</h1>
                <p>{group.title} · {compact(group.memberCount)} members</p>
              </>
            ) : <><Skeleton w={200} h={24} style={{ marginBottom: 8 }} /><Skeleton w={140} h={12} /></>}
          </div>
          {group && <div className="hero-actions-row"><JoinButton group={group} size="md" onCount={setCount} /></div>}
        </div>
      </div>
      <div className="page-grid">
        <div className="page-col">
          <div className="section-head">
            <h2 style={{ fontSize: 18 }}>Posts</h2>
            <SegmentedControl id="community-sort" label="Sort posts" options={SORTS} value={sort} onChange={(v) => setParams({ sort: v }, { replace: true })} />
          </div>
          <PostFeed query={`sort=${sort}&group=${encodeURIComponent(name)}`} />
        </div>
        <aside className="rail">
          {group && <AboutCommunity group={group} onCount={setCount} />}
          <RailFooter />
        </aside>
      </div>
    </Page>
  );
}
