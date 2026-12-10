export function timeAgo(date) {
  const s = Math.max(1, (Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  const units = [['y', 31536000], ['mo', 2592000], ['d', 86400], ['h', 3600], ['m', 60]];
  for (const [label, secs] of units) if (s >= secs) return `${Math.floor(s / secs)}${label} ago`;
  return 'just now';
}

const compactFmt = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export const compact = (n) => compactFmt.format(n || 0);
export const plural = (n, word) => `${compact(n)} ${word}${n === 1 ? '' : 's'}`;

export const spring = { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 };
export const softSpring = { type: 'spring', stiffness: 300, damping: 32 };
