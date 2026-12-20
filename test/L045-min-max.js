// L045-min-max: max, min over arrays and sets (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's: the
// total order decides across mixed types, an empty collection is undefined even when strict, and a wrong operand
// type is the operand type error naming set then array.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('max and min over arrays and sets', () => {
  assert.deepEqual(bindings('x := max([1, 2, 3])'), [{ x: 3 }]);
  assert.deepEqual(bindings('x := min([3, 2, 1])'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := max({1, 2, 3})'), [{ x: 3 }]);
  assert.deepEqual(bindings('x := min({"b", "a"})'), [{ x: 'a' }]);
  assert.deepEqual(bindings('max([1, 5, 2], x)'), [{ x: 5 }]);
  assert.deepEqual(bindings('x := max([-1.5, -2, 0])'), [{ x: 0 }]);
});

test('mixed types follow the total order', () => {
  assert.deepEqual(bindings('x := max([null, false, true, 1, "a", [], {}])'), [{ x: {} }]);
  assert.deepEqual(bindings('x := min([null, false, true, 1, "a", [], {}])'), [{ x: null }]);
  assert.deepEqual(bindings('x := max([{1}, {"a": 1}])'), [{ x: [1] }]);
  assert.deepEqual(bindings('x := min([[1, 2], [1, 3], [2]])'), [{ x: [1, 2] }]);
});

test('an empty collection is undefined, strict or not', () => {
  assert.deepEqual(bindings('x := max([])'), []);
  assert.deepEqual(bindings('x := min(set())'), []);
  assert.deepEqual(bindings('x := max([])', { strict: true }), []);
  assert.deepEqual(bindings('x := [min([])]'), []);
});

test('a wrong type is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := max(input.a)', { input: '{"a": "s"}' }), []);
  assert.deepEqual(bindings('x := min(input.a)', { input: '{"a": {"k": 1}}' }), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := max(input.a)', '{"a": "s"}', 'max: operand 1 must be one of {set, array} but got string');
  strict('x := min(input.a)', '{"a": null}', 'min: operand 1 must be one of {set, array} but got null');
});
