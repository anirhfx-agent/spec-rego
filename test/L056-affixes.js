// L056-affixes: startswith, endswith, strings.any_prefix_match, strings.any_suffix_match (DESIGN.md
// "Leaves"). Expected outcomes are OPA v1.23.0's.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('startswith and endswith answer a boolean', () => {
  assert.deepEqual(bindings('x := startswith("a/b/c", "a/")'), [{ x: true }]);
  assert.deepEqual(bindings('x := startswith("a/b/c", "b/")'), [{ x: false }]);
  assert.deepEqual(bindings('x := endswith("a/b/c", "/c")'), [{ x: true }]);
  assert.deepEqual(bindings('x := endswith("a/b/c", "")'), [{ x: true }]);
  assert.deepEqual(bindings('x := startswith("", "a")'), [{ x: false }]);
});

test('any_prefix_match and any_suffix_match over strings, sets and arrays', () => {
  assert.deepEqual(bindings('x := strings.any_prefix_match(["a/b", "e/f"], ["d/", "e/"])'),
    [{ x: true }]);
  assert.deepEqual(bindings('x := strings.any_prefix_match("a/b", {"d/", "a/"})'), [{ x: true }]);
  assert.deepEqual(bindings('x := strings.any_prefix_match({"a/b"}, "d/")'), [{ x: false }]);
  assert.deepEqual(bindings('x := strings.any_suffix_match(["a/b", "e/f"], ["/c", "/f"])'),
    [{ x: true }]);
  assert.deepEqual(bindings('x := strings.any_suffix_match([], ["/f"])'), [{ x: false }]);
  assert.deepEqual(bindings('x := strings.any_prefix_match(["a/b"], [""])'), [{ x: true }]);
});

test('both operands are checked whole, even behind a match', () => {
  assert.deepEqual(
    bindings('x := strings.any_prefix_match(input.s, input.p)',
      { input: '{"s":"a/b","p":["a/",1]}' }), []);
  assert.throws(
    () => rego({
      query: 'x := strings.any_prefix_match(input.s, input.p)',
      input: '{"s":"a/b","p":["a/",1]}', strict: true,
    }),
    (e) => e.code === 'eval_type_error' && e.message ===
      'strings.any_prefix_match: operand 2 must be array of strings but got array containing number');
  assert.throws(
    () => rego({ query: 'x := strings.any_suffix_match(input, ["/c"])', input: '1', strict: true }),
    (e) => e.code === 'eval_type_error' && e.message ===
      'strings.any_suffix_match: operand 1 must be one of {string, set, array} but got number');
  assert.throws(
    () => rego({ query: 'x := startswith(input, "a")', input: '1', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'startswith: operand 1 must be string but got number');
});
