import { useLayoutEffect, useRef } from 'react';

// Grows a textarea with its content (no inner scrollbar until its CSS max-height).
export function useAutosize(value) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return ref;
}
