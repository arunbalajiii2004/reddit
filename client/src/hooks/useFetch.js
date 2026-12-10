import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { api, errorMessage } from '../api/axiosInstance';

// In-memory response cache: going back to a page shows its data instantly (no skeleton flash,
// scroll position restores), then the request refreshes it in the background.
const cache = new Map();

export const cacheGet = (key) => cache.get(key);
export const cacheSet = (key, value) => cache.set(key, value);
export const clearCache = () => cache.clear();
export function invalidate(prefix) {
  for (const key of [...cache.keys()]) if (key.startsWith(prefix)) cache.delete(key);
}

// Keep every cached copy of a post in step after a vote, save or edit.
export function patchPost(id, patch) {
  const fix = (p) => (p && p._id === id ? { ...p, ...patch } : p);
  for (const [key, value] of cache) {
    if (!value || typeof value !== 'object') continue;
    if (Array.isArray(value.posts)) cache.set(key, { ...value, posts: value.posts.map(fix) });
    else if (value.post) cache.set(key, { ...value, post: fix(value.post) });
    else if (Array.isArray(value.items)) cache.set(key, { ...value, items: value.items.map((i) => ({ ...i, post: fix(i.post) })) });
  }
}

const initial = (url) => ({ url, data: url ? cache.get(url) : undefined, error: null, loading: !!url && !cache.has(url) });

export function useFetch(url) {
  const [state, setState] = useState(() => initial(url));
  const [tick, setTick] = useState(0);
  if (state.url !== url) setState(initial(url)); // reset during render when the address changes

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    api
      .get(url, { signal: controller.signal })
      .then((res) => {
        cache.set(url, res.data);
        setState((s) => (s.url === url ? { url, data: res.data, error: null, loading: false } : s));
      })
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setState((s) => (s.url === url ? { ...s, error: errorMessage(err), loading: false } : s));
      });
    return () => controller.abort();
  }, [url, tick]);

  const setData = useCallback((updater) => {
    setState((s) => {
      const data = typeof updater === 'function' ? updater(s.data) : updater;
      if (s.url) cache.set(s.url, data);
      return { ...s, data };
    });
  }, []);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null, loading: s.data === undefined }));
    setTick((t) => t + 1);
  }, []);

  return { data: state.data, error: state.error, loading: state.loading, setData, reload };
}
