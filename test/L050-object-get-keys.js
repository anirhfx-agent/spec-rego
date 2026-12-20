// L050-object-get-keys: object.get (a key or a path), object.keys (DESIGN.md "Leaves"). Expected outcomes are
// OPA v1.23.0's: a path walks objects by key, arrays by index and sets by an element they hold, any missed step
// answering the default; keys is a set; a wrong first operand is the operand type error, fatal only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('object.get by a single key, the default when it is not there', () => {
  assert.deepEqual(bindings('x := object.get({"a": "b"}, "a", "c")'), [{ x: 'b' }]);
  assert.deepEqual(bindings('x := object.get({"a": "b"}, "z", "c")'), [{ x: 'c' }]);
  assert.deepEqual(bindings('x := object.get({1: 2}, 1.0, 3)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": null}, "a", "c")'), [{ x: null }]);
});

test('object.get by a path, through objects, arrays and sets', () => {
  assert.deepEqual(bindings('x := object.get({"a": 1}, [], 2)'), [{ x: { a: 1 } }]);
  assert.deepEqual(bindings('x := object.get({"a": {"b": {"c": 1}}}, ["a", "b", "c"], 2)'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := object.get({"a": {"b": [{"c": 1}]}}, ["a", "b", 0, "c"], 2)'), [{ x: 1 }]);
  assert.deepEqual(bindings('x := object.get({"a": {1, 2}}, ["a", 2], 9)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": {"b": 1}}, ["a", "z"], 2)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": 1}, ["a", "b"], 2)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": [1]}, ["a", 1], 2)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": [1]}, ["a", -1], 2)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": [1, 2]}, ["a", 1.0], 9)'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := object.get({"a": [1, 2]}, ["a", 1e0], 9)'), [{ x: 9 }]);
  assert.deepEqual(bindings('x := object.get({"a": {1, 2}}, ["a", 3], 9)'), [{ x: 9 }]);
});

test('object.keys is the set of the keys', () => {
  assert.deepEqual(bindings('x := object.keys({"a": 1, "b": 2})'), [{ x: ['a', 'b'] }]);
  assert.deepEqual(bindings('x := object.keys({})'), [{ x: [] }]);
  assert.deepEqual(bindings('x := object.keys({[1]: "a", {2}: "b"})'), [{ x: [[1], [2]] }]);
});

test('a wrong first operand is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := object.get(input.a, "a", 2)', { input: '{"a": "s"}' }), []);
  assert.deepEqual(bindings('x := object.keys(input.a)', { input: '{"a": [1]}' }), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := object.get(input.a, "a", 2)', '{"a": "s"}', 'object.get: operand 1 must be object but got string');
  strict('x := object.keys(input.a)', '{"a": "s"}', 'object.keys: operand 1 must be object but got string');
});
