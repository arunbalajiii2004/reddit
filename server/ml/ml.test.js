import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, tfidf, cosine, topTerms, sharedTerms } from './tfidf.js';
import { clusterDocs } from './kmeans.js';

test('tokenize drops stopwords and folds plurals', () => {
  assert.deepEqual(tokenize('The recipes and the Strategies of 2024 focus'), ['recipe', 'strategy', 'focus']);
});

test('cosine of a vector with itself is 1, unrelated docs are 0', () => {
  const { vectors } = tfidf(['python code error', 'pasta sauce garlic']);
  assert.ok(Math.abs(cosine(vectors[0], vectors[0]) - 1) < 1e-9);
  assert.equal(cosine(vectors[0], vectors[1]), 0);
});

test('topTerms and sharedTerms pick the heaviest words', () => {
  const { vectors } = tfidf(['python python python code', 'python snake', 'garden snake']);
  assert.equal(topTerms(vectors[0], 1)[0], 'python');
  assert.deepEqual(sharedTerms(vectors[0], vectors[1]), ['python']);
});

test('clusterDocs separates cooking from coding and names the clusters', () => {
  const docs = [
    'pasta recipe with garlic sauce',
    'easy garlic pasta dinner recipe',
    'slow cooker curry recipe dinner',
    'python error in my code loop',
    'javascript code bug in loop',
    'debugging python code faster',
  ];
  const { labels, clusters } = clusterDocs(docs);
  assert.equal(new Set(labels.slice(0, 3)).size, 1);
  assert.equal(new Set(labels.slice(3)).size, 1);
  assert.notEqual(labels[0], labels[3]);
  const cooking = clusters.find((c) => c.id === labels[0]);
  assert.ok(cooking.terms.includes('recipe'), cooking.terms.join(','));
});
