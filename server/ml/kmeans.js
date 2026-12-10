import { dot, normalize, tfidf } from './tfidf.js';

// Seeded PRNG (mulberry32) so the same saved posts always give the same clusters.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist = (a, b) => 1 - dot(a, b); // cosine distance on unit vectors

function centroidOf(vectors) {
  const m = new Map();
  for (const v of vectors) for (const [w, x] of v) m.set(w, (m.get(w) || 0) + x);
  return normalize(m);
}

// Spherical K-means with k-means++ initialisation.
export function kmeans(vectors, k, seed = 42, maxIter = 50) {
  const rand = rng(seed);
  const n = vectors.length;
  const centroids = [vectors[Math.floor(rand() * n)]];
  while (centroids.length < k) {
    const d = vectors.map((v) => Math.min(...centroids.map((c) => dist(v, c))) ** 2);
    const total = d.reduce((a, b) => a + b, 0);
    let r = rand() * total;
    let i = 0;
    while (i < n - 1 && r > d[i]) r -= d[i++];
    centroids.push(vectors[i]);
  }

  const labels = new Array(n).fill(-1);
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bestD = Infinity;
      centroids.forEach((c, j) => {
        const dd = dist(vectors[i], c);
        if (dd < bestD) [bestD, best] = [dd, j];
      });
      if (labels[i] !== best) [labels[i], changed] = [best, true];
    }
    if (!changed) break;
    for (let j = 0; j < k; j++) {
      const members = vectors.filter((_, i) => labels[i] === j);
      if (members.length) centroids[j] = centroidOf(members);
    }
  }
  return { labels, centroids };
}

// Mean silhouette score in [-1, 1]; higher means tighter, better separated clusters.
export function silhouette(vectors, labels) {
  const n = vectors.length;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const sums = new Map();
    const counts = new Map();
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      sums.set(labels[j], (sums.get(labels[j]) || 0) + dist(vectors[i], vectors[j]));
      counts.set(labels[j], (counts.get(labels[j]) || 0) + 1);
    }
    if (!counts.get(labels[i])) continue; // singleton cluster scores 0
    const a = sums.get(labels[i]) / counts.get(labels[i]);
    let b = Infinity;
    for (const [l, s] of sums) if (l !== labels[i]) b = Math.min(b, s / counts.get(l));
    if (b === Infinity) continue;
    total += (b - a) / Math.max(a, b);
  }
  return total / n;
}

// Terms with high weight in this centroid and low weight in the others.
function distinctiveTerms(c, others, n = 3) {
  return [...c]
    .map(([w, x]) => [w, x - others.reduce((s, o) => s + (o.get(w) || 0), 0) / (others.length || 1)])
    .sort((p, q) => q[1] - p[1])
    .slice(0, n)
    .map(([w]) => w);
}

// Group documents by topic. k is picked by the best silhouette score in [minK, maxK].
export function clusterDocs(docs, { minK = 2, maxK = 6 } = {}) {
  const { vectors } = tfidf(docs);
  if (docs.length < 4) {
    return { labels: docs.map(() => 0), clusters: [{ id: 0, size: docs.length, terms: distinctiveTerms(centroidOf(vectors), []) }] };
  }
  // K-means can get stuck in a poor local optimum, so each k gets several seeded restarts.
  let best = null;
  for (let k = minK; k <= Math.min(maxK, docs.length - 1); k++) {
    for (let seed = 1; seed <= 10; seed++) {
      const run = kmeans(vectors, k, seed);
      const score = silhouette(vectors, run.labels);
      if (!best || score > best.score) best = { ...run, score };
    }
  }
  const clusters = best.centroids
    .map((c, id) => ({
      id,
      size: best.labels.filter((l) => l === id).length,
      terms: distinctiveTerms(c, best.centroids.filter((_, j) => j !== id)),
    }))
    .filter((c) => c.size > 0);
  return { labels: best.labels, clusters };
}
