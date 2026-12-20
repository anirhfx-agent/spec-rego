// L058-case-reverse: lower, upper, strings.reverse (DESIGN.md "Leaves"). Expected outcomes are OPA
// v1.23.0's: Go's per-rune simple case maps and rune-wise reversal.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('lower and upper map rune by rune, with no expansion or context', () => {
  assert.deepEqual(bindings('x := lower("AbCdEf")'), [{ x: 'abcdef' }]);
  assert.deepEqual(bindings('x := upper("AbCdEf")'), [{ x: 'ABCDEF' }]);
  assert.deepEqual(bindings('x := lower("ΣΣ")'), [{ x: 'σσ' }]);
  assert.deepEqual(bindings('x := upper("straße")'), [{ x: 'STRAßE' }]);
  assert.deepEqual(bindings('x := lower("İ")'), [{ x: 'İ' }]);
  assert.deepEqual(bindings('x := upper("ﬀ")'), [{ x: 'ﬀ' }]);
});

test('strings.reverse reverses runes', () => {
  assert.deepEqual(bindings('x := strings.reverse("abc")'), [{ x: 'cba' }]);
  assert.deepEqual(bindings('x := strings.reverse("a😀b")'), [{ x: 'b😀a' }]);
  assert.deepEqual(bindings('x := strings.reverse("")'), [{ x: '' }]);
});

test('wrong operand types error in OPA words, fatal only when strict', () => {
  assert.deepEqual(bindings('x := lower(input)', { input: '1' }), []);
  assert.throws(
    () => rego({ query: 'x := strings.reverse(input)', input: '1', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'reverse: operand 1 must be string but got number');
  assert.throws(
    () => rego({ query: 'x := upper(input)', input: '{}', strict: true }),
    (e) => e.code === 'eval_type_error' &&
      e.message === 'upper: operand 1 must be string but got object');
});
