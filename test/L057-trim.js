// L057-trim: trim, trim_left, trim_right, trim_prefix, trim_suffix, trim_space (DESIGN.md "Leaves").
// Expected outcomes are OPA v1.23.0's: Go's strings.Trim family, trim_space by unicode.IsSpace.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('trim, trim_left and trim_right strip a cutset of runes', () => {
  assert.deepEqual(bindings('x := trim("!!hello!!", "!")'), [{ x: 'hello' }]);
  assert.deepEqual(bindings('x := trim("abcahelloabc", "abc")'), [{ x: 'hello' }]);
  assert.deepEqual(bindings('x := trim_left("!!hello!!", "!")'), [{ x: 'hello!!' }]);
  assert.deepEqual(bindings('x := trim_right("!!hello!!", "!")'), [{ x: '!!hello' }]);
  assert.deepEqual(bindings('x := trim("😀hello😀", "😀")'), [{ x: 'hello' }]);
  assert.deepEqual(bindings('x := trim("hello", "")'), [{ x: 'hello' }]);
});

test('trim_prefix and trim_suffix strip one exact affix', () => {
  assert.deepEqual(bindings('x := trim_prefix("a/b/c", "a/")'), [{ x: 'b/c' }]);
  assert.deepEqual(bindings('x := trim_prefix("a/b/c", "b/")'), [{ x: 'a/b/c' }]);
  assert.deepEqual(bindings('x := trim_suffix("a/b/c", "/c")'), [{ x: 'a/b' }]);
  assert.deepEqual(bindings('x := trim_suffix("a/b/c", "")'), [{ x: 'a/b/c' }]);
});

test('trim_space strips Go unicode.IsSpace, not JavaScript \\s', () => {
  assert.deepEqual(bindings('x := trim_space(" \\t\\nhello \\r\\n")'), [{ x: 'hello' }]);
  assert.deepEqual(bindings('x := trim_space(input)', { input: '"\\u0085\\u00a0hi\\u3000"' }),
    [{ x: 'hi' }]);
  assert.deepEqual(bindings('x := trim_space(input)', { input: '"\\ufeffhi\\ufeff"' }),
    [{ x: '\ufeffhi\ufeff' }]);
});

test('wrong operand types error in OPA words, fatal only when strict', () => {
  assert.deepEqual(bindings('x := trim(input, "!")', { input: '1' }), []);
  assert.throws(
    () => rego({ query: 'x := trim_space(input)', input: '1', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'trim_space: operand 1 must be string but got number');
  assert.throws(
    () => rego({ query: 'x := trim_prefix("a/b", input)', input: '1', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'trim_prefix: operand 2 must be string but got number');
});
