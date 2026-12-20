// L041-to-number: to_number, format_int (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's:
// strconv.ParseFloat for strings, exact big integers for format_int.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('to_number casts null, booleans, numbers and numeric strings', () => {
  assert.deepEqual(bindings('x := to_number(null)'), [{ x: 0 }]);
  assert.deepEqual(bindings('x := to_number(true)'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := to_number(false)'), [{ x: 0 }]);
  assert.deepEqual(bindings('x := to_number(100.1)'), [{ x: 100.1 }]);
  assert.deepEqual(bindings('x := to_number("-42.0")'), [{ x: -42 }]);
  assert.deepEqual(bindings('x := to_number("1e3")'), [{ x: 1000 }]);
  assert.deepEqual(bindings('x := to_number("9007199254740993")'), [{ x: 9007199254740993 }]);
});

test('to_number refuses inf and nan spellings as a type error', () => {
  for (const s of ['inf', '-inf', 'Infinity', 'nan', '-NaN', 'iNf']) {
    assert.throws(
      () => rego({ query: `x := to_number("${s}")`, strict: true }),
      /to_number: operand 1 must be valid number string but got string/,
    );
  }
});

test('to_number string errors are ParseFloat errors, fatal only when strict', () => {
  assert.deepEqual(bindings('x := to_number("broken")'), []);
  assert.throws(
    () => rego({ query: 'x := to_number("broken")', strict: true }),
    /to_number: strconv\.ParseFloat: parsing "broken": invalid syntax/,
  );
  assert.throws(
    () => rego({ query: 'x := to_number("1e999")', strict: true }),
    /to_number: strconv\.ParseFloat: parsing "1e999": value out of range/,
  );
  assert.throws(
    () => rego({ query: 'x := to_number(input)', input: '[1]', strict: true }),
    /to_number: operand 1 must be one of \{null, boolean, number, string\} but got array/,
  );
});

test('format_int formats exact integers in bases 2, 8, 10 and 16', () => {
  assert.deepEqual(bindings('x := format_int(255, 16)'), [{ x: 'ff' }]);
  assert.deepEqual(bindings('x := format_int(255, 8)'), [{ x: '377' }]);
  assert.deepEqual(bindings('x := format_int(5, 2)'), [{ x: '101' }]);
  assert.deepEqual(bindings('x := format_int(-255, 16)'), [{ x: '-ff' }]);
  assert.deepEqual(
    bindings('x := format_int(18446744073709551617, 16)'),
    [{ x: '10000000000000001' }],
  );
});

test('format_int truncates fractions toward zero', () => {
  assert.deepEqual(bindings('x := format_int(15.9, 16)'), [{ x: 'f' }]);
  assert.deepEqual(bindings('x := format_int(-15.9, 16)'), [{ x: '-f' }]);
  assert.deepEqual(bindings('x := format_int(1e3, 10)'), [{ x: '1000' }]);
});

test('format_int base must be 2, 8, 10 or 16 by its exact text', () => {
  assert.throws(
    () => rego({ query: 'x := format_int(4.1, 199)', strict: true }),
    /format_int: operand 2 must be one of \{2, 8, 10, 16\}/,
  );
  assert.throws(
    () => rego({ query: 'x := format_int(4, 10.0)', strict: true }),
    /format_int: operand 2 must be one of \{2, 8, 10, 16\}/,
  );
});
