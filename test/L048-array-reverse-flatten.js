// L048-array-reverse-flatten: array.reverse, array.flatten (DESIGN.md "Leaves"). Expected outcomes are OPA
// v1.23.0's: flatten splices nested arrays one level only, and a wrong type is the operand type error, fatal
// only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('array.reverse answers the array back to front', () => {
  assert.deepEqual(bindings('x := array.reverse([1, 2, 3])'), [{ x: [3, 2, 1] }]);
  assert.deepEqual(bindings('x := array.reverse([])'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.reverse([[1], [2, 3]])'), [{ x: [[2, 3], [1]] }]);
});

test('array.flatten splices nested arrays one level only', () => {
  assert.deepEqual(bindings('x := array.flatten([])'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.flatten([[1, 2], [3], []])'), [{ x: [1, 2, 3] }]);
  assert.deepEqual(bindings('x := array.flatten([[1, [2]], 3, "s", {"a": 1}, [[4]]])'),
    [{ x: [1, [2], 3, 's', { a: 1 }, [4]] }]);
  assert.deepEqual(bindings('x := array.flatten([1, 2])'), [{ x: [1, 2] }]);
});

test('a wrong type is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := array.reverse(input.a)', { input: '{"a": {}}' }), []);
  assert.deepEqual(bindings('x := array.flatten(input.a)', { input: '{"a": 1}' }), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := array.reverse(input.a)', '{"a": {}}', 'array.reverse: operand 1 must be array but got object');
  strict('x := array.flatten(input.a)', '{"a": 1}', 'array.flatten: operand 1 must be array but got number');
});
