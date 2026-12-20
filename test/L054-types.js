// L054-types: is_array, is_boolean, is_null, is_number, is_object, is_set, is_string, type_name
// (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's: the eight take any value and never error.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

const VALUES = [
  ['null', 'null'],
  ['true', 'boolean'],
  ['1.5', 'number'],
  ['"s"', 'string'],
  ['[1]', 'array'],
  ['{"a": 1}', 'object'],
  ['{1, 2}', 'set'],
];
const NAMES = ['is_array', 'is_boolean', 'is_null', 'is_number', 'is_object', 'is_set', 'is_string'];

test('type_name names every type as OPA does', () => {
  for (const [value, name] of VALUES) {
    assert.deepEqual(bindings(`x := type_name(${value})`), [{ x: name }], value);
  }
});

test('each is_* holds for its own type and answers false for every other', () => {
  for (const [value, name] of VALUES) {
    for (const fn of NAMES) {
      const want = fn === `is_${name}`;
      assert.deepEqual(bindings(`x := ${fn}(${value})`), [{ x: want }], `${fn}(${value})`);
    }
  }
});

test('a false answer does not hold as an expression, and never errors, even strict', () => {
  assert.deepEqual(bindings('data.test.p = x', { modules: ['package test\np if { is_array([1]) }'] }),
    [{ x: true }]);
  assert.deepEqual(bindings('data.test.p = x', { modules: ['package test\np if { is_array(1) }'] }), []);
  assert.deepEqual(bindings('x := is_string(input.foo)', { input: '{"foo": null}', strict: true }),
    [{ x: false }]);
  assert.deepEqual(bindings('type_name(input.foo, x)', { input: '{"foo": [1]}', strict: true }),
    [{ x: 'array' }]);
});
