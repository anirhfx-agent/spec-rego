// L047-array-concat-slice: array.concat, array.slice (DESIGN.md "Leaves"). Expected outcomes are OPA
// v1.23.0's: slice clamps both indices, answers [] at once for a start at or past the end (the stop index
// unchecked), and an index is a number whose text Atoi64 reads, so 1.0 stands and 1e3 is the floating-point
// error; a wrong type is the operand type error, fatal only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('array.concat joins two arrays', () => {
  assert.deepEqual(bindings('x := array.concat([1, 2], [3])'), [{ x: [1, 2, 3] }]);
  assert.deepEqual(bindings('x := array.concat([], [])'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.concat([[]], [[1]])'), [{ x: [[], [1]] }]);
});

test('array.slice clamps its indices into range', () => {
  assert.deepEqual(bindings('x := array.slice([1, 2, 3, 4, 5], 1, 3)'), [{ x: [2, 3] }]);
  assert.deepEqual(bindings('x := array.slice([1, 2, 3], -2, 2)'), [{ x: [1, 2] }]);
  assert.deepEqual(bindings('x := array.slice([1, 2, 3], 1, 99)'), [{ x: [2, 3] }]);
  assert.deepEqual(bindings('x := array.slice([1, 2, 3], 2, 1)'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.slice([1, 2, 3], -3, -1)'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.slice([1, 2, 3], 3, 3)'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.slice([], 0, 0)'), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.slice([1, 2, 3], 1.0, 2.00)'), [{ x: [2] }]);
});

test('a start at or past the end answers [] before the stop index is checked', () => {
  assert.deepEqual(bindings('x := array.slice([1], 5, input.a)', { input: '{"a": "s"}' }), [{ x: [] }]);
  assert.deepEqual(bindings('x := array.slice([1], 5, 1.5)', { strict: true }), [{ x: [] }]);
});

test('a wrong type is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := array.concat(input.a, [])', { input: '{"a": {}}' }), []);
  assert.deepEqual(bindings('x := array.concat([], input.a)', { input: '{"a": "s"}' }), []);
  assert.deepEqual(bindings('x := array.slice(input.a, 0, 1)', { input: '{"a": {}}' }), []);
  assert.deepEqual(bindings('x := array.slice([1], input.a, 1)', { input: '{"a": "s"}' }), []);
  assert.deepEqual(bindings('x := array.slice([1, 2], 0, 1.5)'), []);
  assert.deepEqual(bindings('x := array.slice([1, 2], 1e3, 2)'), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := array.concat(input.a, [])', '{"a": {}}', 'array.concat: operand 1 must be array but got object');
  strict('x := array.concat([], input.a)', '{"a": 1}', 'array.concat: operand 2 must be array but got number');
  strict('x := array.slice([1], input.a, 1)', '{"a": "s"}', 'array.slice: operand 2 must be number but got string');
  strict('x := array.slice([1, 2], 0, 1.5)', undefined,
    'array.slice: operand 3 must be integer number but got floating-point number');
  strict('x := array.slice([1, 2], 1e3, 2)', undefined,
    'array.slice: operand 2 must be integer number but got floating-point number');
});
