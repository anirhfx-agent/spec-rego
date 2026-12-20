// L040-numbers-range: numbers.range, numbers.range_step (DESIGN.md "Leaves"). Expected outcomes are OPA
// v1.23.0's: inclusive at both ends, downward when the first endpoint is larger, exact big integers.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('numbers.range is inclusive and runs either way', () => {
  assert.deepEqual(bindings('x := numbers.range(1, 5)'), [{ x: [1, 2, 3, 4, 5] }]);
  assert.deepEqual(bindings('x := numbers.range(5, 1)'), [{ x: [5, 4, 3, 2, 1] }]);
  assert.deepEqual(bindings('x := numbers.range(3, 3)'), [{ x: [3] }]);
  assert.deepEqual(bindings('x := numbers.range(-2, 2)'), [{ x: [-2, -1, 0, 1, 2] }]);
  assert.deepEqual(bindings('x := numbers.range(1.0, 1e1)'), [{ x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }]);
});

test('numbers.range is exact past float64', () => {
  assert.deepEqual(
    bindings('x := numbers.range(9007199254740993, 9007199254740995)'),
    [{ x: [9007199254740993, 9007199254740994, 9007199254740995] }],
  );
});

test('numbers.range_step steps toward the second endpoint', () => {
  assert.deepEqual(bindings('x := numbers.range_step(0, 10, 3)'), [{ x: [0, 3, 6, 9] }]);
  assert.deepEqual(bindings('x := numbers.range_step(10, 0, 3)'), [{ x: [10, 7, 4, 1] }]);
  assert.deepEqual(bindings('x := numbers.range_step(0, 10, 99999999999999999999)'), [{ x: [0] }]);
  assert.deepEqual(bindings('x := numbers.range_step(2, 2, 5)'), [{ x: [2] }]);
});

test('wrong operands error in OPA words, fatal only when strict', () => {
  assert.deepEqual(bindings('x := numbers.range(1.5, 5)'), []);
  assert.deepEqual(bindings('x := numbers.range_step(0, 10, 0)'), []);
  assert.throws(
    () => rego({ query: 'x := numbers.range(1.5, 5)', strict: true }),
    /numbers\.range: operand 1 must be integer number but got floating-point number/,
  );
  assert.throws(
    () => rego({ query: 'x := numbers.range(input, 5)', input: '"1"', strict: true }),
    /numbers\.range: operand 1 must be integer but got string/,
  );
  assert.throws(
    () => rego({ query: 'x := numbers.range_step(0, 10, -2)', strict: true }),
    /numbers\.range_step: step must be a positive integer/,
  );
  assert.throws(
    () => rego({ query: 'x := numbers.range_step(0, 10, 0)', strict: true }),
    /numbers\.range_step: step must be a positive integer/,
  );
});
