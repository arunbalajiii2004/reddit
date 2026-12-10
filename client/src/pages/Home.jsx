import { useSearchParams } from 'react-router-dom';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Page } from '../components/ui/Feedback';
import { PostFeed } from '../components/posts/PostFeed';
import { DiscoverPromo, PopularCommunities, RailFooter } from '../components/groups/RailCards';
import { useAuth } from '../context/AuthContext';

const SORTS = [
  { value: 'best', label: 'Best', icon: 'flame' },
  { value: 'new', label: 'New', icon: 'clock' },
  { value: 'top', label: 'Top', icon: 'chart' },
];

export default function Home() {
  const [params, setParams] = useSearchParams();
  const sort = SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'best';
  const { user } = useAuth();

  return (
    <Page>
      <div className="page-grid">
        <div className="page-col">
          <div className="section-head">
            <div>
              <h1 className="page-title">{user ? `Welcome back, ${user.displayName || user.username}` : 'Home'}</h1>
              <p className="page-sub">The best conversations from across reddit+</p>
            </div>
            <SegmentedControl id="home-sort" label="Sort posts" options={SORTS} value={sort} onChange={(v) => setParams({ sort: v }, { replace: true })} />
          </div>
          <div className="only-compact" style={{ marginBottom: 14 }}><DiscoverPromo inline /></div>
          <PostFeed query={`sort=${sort}`} />
        </div>
        <aside className="rail" aria-label="Sidebar">
          <DiscoverPromo />
          <PopularCommunities />
          <RailFooter />
        </aside>
      </div>
    </Page>
  );
}
