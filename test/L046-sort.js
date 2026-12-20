// L046-sort: sort (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's: an array or a set becomes an array
// in the total order of values, and a wrong operand type is the operand type error naming set then array, fatal
// only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('sort orders an array or a set', () => {
  assert.deepEqual(bindings('x := sort([4, 3, 2, 1])'), [{ x: [1, 2, 3, 4] }]);
  assert.deepEqual(bindings('x := sort({3, 1, 2})'), [{ x: [1, 2, 3] }]);
  assert.deepEqual(bindings('x := sort([])'), [{ x: [] }]);
  assert.deepEqual(bindings('x := sort(set())'), [{ x: [] }]);
  assert.deepEqual(bindings('sort(["b", "a"], x)'), [{ x: ['a', 'b'] }]);
  assert.deepEqual(bindings('x := sort([2, 1, 2, 1])'), [{ x: [1, 1, 2, 2] }]);
});

test('mixed types follow the total order', () => {
  assert.deepEqual(bindings('x := sort([{}, [], "a", 1, true, null, false])'),
    [{ x: [null, false, true, 1, 'a', [], {}] }]);
  assert.deepEqual(bindings('x := sort([{1}, {"a": 1}])'), [{ x: [{ a: 1 }, [1]] }]);
  assert.deepEqual(bindings('x := sort([[1, 3], [1, 2], [2], [1]])'),
    [{ x: [[1], [1, 2], [1, 3], [2]] }]);
  assert.deepEqual(bindings('x := sort([{"b": 1}, {"a": 2}, {"a": 1}])'),
    [{ x: [{ a: 1 }, { a: 2 }, { b: 1 }] }]);
});

test('a wrong type is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := sort(input.a)', { input: '{"a": "s"}' }), []);
  assert.deepEqual(bindings('x := sort(input.a)', { input: '{"a": {"k": 1}}' }), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := sort(input.a)', '{"a": "s"}', 'sort: operand 1 must be one of {set, array} but got string');
  strict('x := sort(input.a)', '{"a": 5}', 'sort: operand 1 must be one of {set, array} but got number');
});
