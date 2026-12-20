// L044-sum-product: sum, product (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's: integers accumulate
// exactly however large, anything else accumulates as a big.Float (the sum at precision 64, the product at 53),
// and a non-number element is the operand element error, fatal only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('sum and product over arrays and sets', () => {
  assert.deepEqual(bindings('x := sum([1, 2, 3, 4])'), [{ x: 10 }]);
  assert.deepEqual(bindings('x := product([1, 2, 3, 4])'), [{ x: 24 }]);
  assert.deepEqual(bindings('x := sum({1, 2, 3})'), [{ x: 6 }]);
  assert.deepEqual(bindings('x := product({2, 3})'), [{ x: 6 }]);
  assert.deepEqual(bindings('sum([1, 2], x)'), [{ x: 3 }]);
  assert.deepEqual(bindings('x := sum([])'), [{ x: 0 }]);
  assert.deepEqual(bindings('x := product(set())'), [{ x: 1 }]);
});

test('integers accumulate exactly, in any spelling', () => {
  assert.deepEqual(bindings('x := sum([9007199254740993, 1])'), [{ x: 9007199254740994 }]);
  assert.deepEqual(bindings('x := product([9007199254740993, 2.0])'), [{ x: 18014398509481986 }]);
  assert.deepEqual(bindings('x := sum([1e30, 1])'),
    [{ x: 1000000000000000000000000000001 }]);
  assert.deepEqual(bindings('x := product([123456789, 987654321])'),
    [{ x: 121932631112635269 }]);
});

test('non-integers accumulate as a big.Float', () => {
  assert.deepEqual(bindings('x := sum([0.1, 0.2])'), [{ x: 0.3 }]);
  assert.deepEqual(bindings('x := sum([1.5, 2.5])'), [{ x: 4 }]);
  assert.deepEqual(bindings('x := product([0.1, 0.2])'), [{ x: 0.02 }]);
  assert.deepEqual(bindings('x := sum([0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1])'),
    [{ x: 1.0000000000000000001 }]);
});

test('a wrong type is undefined, or the operand error when strict', () => {
  assert.deepEqual(bindings('x := sum(input.a)', { input: '{"a": [1, "s"]}' }), []);
  assert.deepEqual(bindings('x := product(input.a)', { input: '{"a": "s"}' }), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := sum(input.a)', '{"a": [1, "s"]}',
    'sum: operand 1 must be array of numbers but got array containing string');
  strict('x := product(input.a)', '{"a": "s"}',
    'product: operand 1 must be one of {set, array} but got string');
  strict('x := sum({input.a, 1})', '{"a": "s"}',
    'sum: operand 1 must be set of numbers but got set containing string');
});
