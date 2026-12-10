import { PostCard } from './PostCard';
import { PostSkeleton, EmptyState, ErrorBox } from '../ui/Feedback';
import { useFeed } from '../../hooks/useFeed';

export function PostFeed({ query, empty }) {
  const { posts, loaded, loading, hasMore, error, loadMore, sentinel } = useFeed(query);

  if (!loaded && error) return <ErrorBox message={error} onRetry={loadMore} />;
  if (!loaded) return <div className="post-list">{[0, 1, 2].map((i) => <PostSkeleton key={i} />)}</div>;
  if (!posts.length) return empty || <EmptyState icon="inbox" title="No posts yet" text="Be the first to start a conversation here." />;

  return (
    <div className="post-list">
      {posts.map((p, i) => <PostCard key={p._id} post={p} index={i} />)}
      {loading && <PostSkeleton />}
      {error && <ErrorBox message={error} onRetry={loadMore} />}
      {hasMore && <div ref={sentinel} style={{ height: 1 }} aria-hidden="true" />}
      {!hasMore && posts.length > 4 && <p className="muted" style={{ textAlign: 'center', padding: '18px 0 4px', fontSize: 13.5 }}>You're all caught up</p>}
    </div>
  );
}
