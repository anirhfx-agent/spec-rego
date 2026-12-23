// L079-glob: prebuilt tests. Expected outcomes are OPA v1.23.0's.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bound = (query) => JSON.parse(rego({ query })).map((row) => row.bindings?.x);
const m = (pattern, delims, match) =>
  bound(`x := glob.match(${JSON.stringify(pattern)}, ${delims}, ${JSON.stringify(match)})`);

test('glob.match wildcards and delimiters', () => {
  assert.deepEqual(m('*.github.com', '["."]', 'api.github.com'), [true]);
  assert.deepEqual(m('*.github.com', '["."]', 'api.not-github.com'), [false]);
  assert.deepEqual(m('api.**.com', '["."]', 'api.cdn.github.com'), [true]);
  assert.deepEqual(m('*', '[]', 'foo.bar'), [false]);
  assert.deepEqual(m('*', 'null', 'foo.bar'), [true]);
  assert.deepEqual(m('?at', '["f"]', 'fat'), [false]);
  assert.deepEqual(m('a/*/b', 'null', 'a/b'), [false]);
  assert.deepEqual(m('a/**/b', 'null', 'a//b'), [true]);
  assert.deepEqual(m('**/x', 'null', 'x'), [false]);
  assert.deepEqual(m('***', '["."]', ''), [true]);
});

test('glob.match classes, alternatives, escapes', () => {
  assert.deepEqual(m('[abc]at', '[]', 'cat'), [true]);
  assert.deepEqual(m('[!a-c]at', '[]', 'fat'), [true]);
  assert.deepEqual(m('{cat,bat,[fr]at}', '[]', 'rat'), [true]);
  assert.deepEqual(m('{**/,}x', 'null', 'x'), [true]);
  assert.deepEqual(m('\\*', 'null', '*'), [true]);
  assert.deepEqual(m('[!0-9]', 'null', ''), [false]);
});

test('glob.quote_meta', () => {
  assert.deepEqual(bound('x := glob.quote_meta("*.github.com")'), ['\\*.github.com']);
});
