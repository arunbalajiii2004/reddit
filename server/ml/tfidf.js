// TF-IDF on sparse vectors (Map<term, weight>). All vectors are unit length, so cosine = dot.
const STOP = new Set(`a about above after again against all also always am an and any anyone are as at be because been before being
below between both but by can could did do does doing done dont down during each even every few for from further get gets
getting got had has have having he her here hers him his how i if im in into is it its ive just know like made make many me
more most much my need no nor not now of off on once one only or other our out over own really same she should so some
someone something still such than that the their them then there these they thing things think this those through to too
under until up us use used using very want was way we were what when where which while who whom why will with would yet you
your yours going lot new day days year years time anything everything since back keep around week weeks month months
first finally actually worth hard yourself people better best every today ever never`.split(/\s+/));

const stem = (w) =>
  w.endsWith('ies') && w.length > 4 ? w.slice(0, -3) + 'y'
  : w.endsWith('s') && w.length > 3 && !/(ss|us|is)$/.test(w) ? w.slice(0, -1)
  : w;

export function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w))
    .map(stem);
}

export function buildIdf(tokenLists) {
  const df = new Map();
  for (const tokens of tokenLists) for (const w of new Set(tokens)) df.set(w, (df.get(w) || 0) + 1);
  const n = tokenLists.length;
  const idf = new Map();
  for (const [w, d] of df) idf.set(w, Math.log((1 + n) / (1 + d)) + 1);
  return idf;
}

export function normalize(v) {
  let sum = 0;
  for (const x of v.values()) sum += x * x;
  const len = Math.sqrt(sum) || 1;
  const out = new Map();
  for (const [w, x] of v) out.set(w, x / len);
  return out;
}

// Sublinear term frequency times idf; words unknown to the corpus are dropped.
export function vectorize(tokens, idf) {
  const tf = new Map();
  for (const w of tokens) if (idf.has(w)) tf.set(w, (tf.get(w) || 0) + 1);
  const v = new Map();
  for (const [w, c] of tf) v.set(w, (1 + Math.log(c)) * idf.get(w));
  return normalize(v);
}

export function dot(a, b) {
  if (a.size > b.size) [a, b] = [b, a];
  let s = 0;
  for (const [w, x] of a) {
    const y = b.get(w);
    if (y) s += x * y;
  }
  return s;
}

export const cosine = dot; // inputs are unit vectors

export function tfidf(docs) {
  const tokenLists = docs.map(tokenize);
  const idf = buildIdf(tokenLists);
  return { idf, vectors: tokenLists.map((t) => vectorize(t, idf)) };
}

export const topTerms = (v, n = 3) =>
  [...v].sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);

// Terms that contribute most to the similarity of a and b.
export function sharedTerms(a, b, n = 4) {
  const out = [];
  for (const [w, x] of a) {
    const y = b.get(w);
    if (y) out.push([w, x * y]);
  }
  return out.sort((p, q) => q[1] - p[1]).slice(0, n).map(([w]) => w);
}
