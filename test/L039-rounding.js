// L039-rounding: abs, ceil, floor, round (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's: the four
// are float64 functions (NumberToFloat, then math.Abs/Ceil/Floor/Round, answered as FloatNumber), so round is
// half away from zero and the text of a result is never in exponent form.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});
const text = (query, extra = {}) => rego({ query, ...extra });

test('abs, ceil, floor, round on ordinary values', () => {
  assert.deepEqual(bindings('x := abs(-10)'), [{ x: 10 }]);
  assert.deepEqual(bindings('x := abs(-1.5)'), [{ x: 1.5 }]);
  assert.deepEqual(bindings('x := abs(0)'), [{ x: 0 }]);
  assert.deepEqual(bindings('x := ceil(1.01)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := ceil(1)'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := ceil(-1.99999)'), [{ x: -1 }]);
  assert.deepEqual(bindings('x := floor(1.99)'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := floor(-1.001)'), [{ x: -2 }]);
  assert.deepEqual(bindings('x := round(1.4)'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := round(1.5)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := round(-1.5)'), [{ x: -2 }]);
  assert.deepEqual(bindings('x := round(2.5)'), [{ x: 3 }]);
  assert.deepEqual(bindings('ceil(2222.2222222222, x)'), [{ x: 2223 }]);
});

test('the float64 reading and the FloatNumber text, as OPA writes them', () => {
  // -0 survives ceil and round, as math.Ceil and math.Round answer it.
  assert.match(text('x := ceil(-0.5)'), /"x":-0/);
  assert.match(text('x := round(-0.4)'), /"x":-0/);
  assert.match(text('x := floor(0.5)'), /"x":0[,}]/);
  // No exponent form, however large or small.
  assert.match(text('x := abs(1e21)'), /"x":1000000000000000000000/);
  assert.match(text('x := abs(-1e21)'), /"x":1000000000000000000000/);
  assert.match(text('x := abs(1.5e-7)'), /"x":0\.00000015/);
  // A big integer is the nearest float64 first: 2^53 + 1 reads as 2^53.
  assert.deepEqual(bindings('x := ceil(9007199254740993)'), [{ x: 9007199254740992 }]);
  assert.deepEqual(bindings('x := abs(-9007199254740993)'), [{ x: 9007199254740992 }]);
});

test('a non-number operand is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := abs(input.foo)', { input: '{"foo": "s"}' }), []);
  assert.throws(
    () => rego({ query: 'x := ceil(input.foo)', input: '{"foo": "s"}', strict: true }),
    (err) => {
      assert.deepEqual([err.name, err.code, err.message], [
        'RegoError', 'eval_type_error', 'ceil: operand 1 must be number but got string',
      ]);
      return true;
    },
  );
});

test('a value past float64 range is the ParseFloat error when strict', () => {
  assert.deepEqual(bindings('x := abs(input.foo)', { input: '{"foo": 1e999}' }), []);
  assert.throws(
    () => rego({ query: 'x := abs(input.foo)', input: '{"foo": 1e999}', strict: true }),
    (err) => err.code === 'eval_builtin_error'
      && err.message === 'abs: strconv.ParseFloat: parsing "1e999": value out of range',
  );
});
