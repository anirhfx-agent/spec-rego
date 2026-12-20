// L055-concat-split: concat, split, strings.split_n (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's:
// Go's strings.Split/SplitN, and concat over an array or a set of strings.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('concat joins an array, and a set in OPA order', () => {
  assert.deepEqual(bindings('x := concat(".", ["a", "b", "c"])'), [{ x: 'a.b.c' }]);
  assert.deepEqual(bindings('x := concat(".", {"c", "a", "b"})'), [{ x: 'a.b.c' }]);
  assert.deepEqual(bindings('x := concat(".", [])'), [{ x: '' }]);
  assert.deepEqual(bindings('x := concat("", ["a", "b"])'), [{ x: 'ab' }]);
});

test('split is Go strings.Split, empty separator per rune', () => {
  assert.deepEqual(bindings('x := split("a.b.c", ".")'), [{ x: ['a', 'b', 'c'] }]);
  assert.deepEqual(bindings('x := split("a..c", ".")'), [{ x: ['a', '', 'c'] }]);
  assert.deepEqual(bindings('x := split("", ".")'), [{ x: [''] }]);
  assert.deepEqual(bindings('x := split("a😀b", "")'), [{ x: ['a', '😀', 'b'] }]);
  assert.deepEqual(bindings('x := split("", "")'), [{ x: [] }]);
});

test('strings.split_n keeps the first n pieces, or the last |n|', () => {
  assert.deepEqual(bindings('x := strings.split_n("a.b.c", ".", 2)'), [{ x: ['a', 'b'] }]);
  assert.deepEqual(bindings('x := strings.split_n("a.b.c", ".", 1)'), [{ x: ['a'] }]);
  assert.deepEqual(bindings('x := strings.split_n("a.b.c", ".", 0)'), [{ x: [] }]);
  assert.deepEqual(bindings('x := strings.split_n("a.b.c", ".", -1)'), [{ x: ['c'] }]);
  assert.deepEqual(bindings('x := strings.split_n("a.b.c", ".", -2)'), [{ x: ['b', 'c'] }]);
  assert.deepEqual(bindings('x := strings.split_n("a.b.c", ".", 10)'), [{ x: ['a', 'b', 'c'] }]);
  assert.deepEqual(bindings('x := strings.split_n("abc", "", 2)'), [{ x: ['a', 'b'] }]);
  assert.deepEqual(bindings('x := strings.split_n("", "", 1)'), [{ x: [] }]);
  assert.deepEqual(bindings('x := strings.split_n("a.b", ".", 2.0)'), [{ x: ['a', 'b'] }]);
});

test('wrong operand types error in OPA words, fatal only when strict', () => {
  assert.deepEqual(bindings('x := concat(".", input)', { input: '[1]' }), []);
  assert.throws(
    () => rego({ query: 'x := concat(".", input)', input: '[1]', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'concat: operand 2 must be array of strings but got array containing number');
  assert.throws(
    () => rego({ query: 'x := strings.split_n("a.b", ".", 1.5)', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'strings.split_n: operand 3 must be integer number but got floating-point number');
  assert.throws(
    () => rego({ query: 'x := split(input, ".")', input: '1', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'split: operand 1 must be string but got number');
});
