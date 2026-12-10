import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../api/axiosInstance';
import { cacheGet, cacheSet } from './useFetch';

const PAGE = 10;
const fresh = (key) => ({ key, ...(cacheGet(key) || { posts: [], hasMore: true, loaded: false }), loading: false, error: null });

// Paged feed with infinite scroll. `query` is e.g. "sort=best" or "sort=new&group=webdev".
export function useFeed(query) {
  const key = `/posts?${query}`;
  const [state, setState] = useState(() => fresh(key));
  if (state.key !== key) setState(fresh(key));
  const busy = useRef(false);

  const loadMore = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const skip = (cacheGet(key)?.posts || []).length;
      const { data } = await api.get(`${key}&skip=${skip}&limit=${PAGE}`);
      const prev = cacheGet(key)?.posts || [];
      const seen = new Set(prev.map((p) => p._id));
      const next = { posts: [...prev, ...data.posts.filter((p) => !seen.has(p._id))], hasMore: data.hasMore, loaded: true };
      cacheSet(key, next);
      setState((s) => (s.key === key ? { ...s, ...next, loading: false } : s));
    } catch (err) {
      setState((s) => (s.key === key ? { ...s, loading: false, error: errorMessage(err) } : s));
    } finally {
      busy.current = false;
    }
  }, [key]);

  useEffect(() => {
    if (!cacheGet(key)?.loaded) loadMore();
  }, [key, loadMore]);

  // Observe a sentinel near the end of the list; load the next page well before it is visible.
  const sentinel = useRef(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !state.hasMore || !state.loaded || state.error) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), { rootMargin: '800px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [state.hasMore, state.loaded, state.error, loadMore]);

  const removePost = useCallback((id) => {
    setState((s) => {
      const posts = s.posts.filter((p) => p._id !== id);
      cacheSet(key, { posts, hasMore: s.hasMore, loaded: s.loaded });
      return { ...s, posts };
    });
  }, [key]);

  return { ...state, loadMore, sentinel, removePost };
}
