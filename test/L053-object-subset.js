// L053-object-subset: object.subset (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's, quirks
// included: objects recurse (a nested array against a nested set does not), arrays ask for one contiguous run,
// and an array against a set counts repeats as they come, the empty set subset of every array but the empty
// one. Other pairings are the operand error, fatal only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('objects recurse key by key', () => {
  assert.deepEqual(bindings('x := object.subset({"a": 1, "b": {"c": 2, "d": 3}}, {"b": {"c": 2}})'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset({"a": 1}, {"a": 2})'), [{ x: false }]);
  assert.deepEqual(bindings('x := object.subset({"a": 1}, {"z": 1})'), [{ x: false }]);
  assert.deepEqual(bindings('x := object.subset({"a": {1, 2, 3}}, {"a": {2}})'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset({"a": [1, 2, 3]}, {"a": [2, 3]})'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset({"a": [1, 2, 3]}, {"a": {2}})'), [{ x: false }]);
  assert.deepEqual(bindings('x := object.subset({}, {})'), [{ x: true }]);
});

test('sets by membership, arrays as one contiguous run', () => {
  assert.deepEqual(bindings('x := object.subset({1, 2, 3}, {3, 1})'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset({{1, 2}}, {{1}})'), [{ x: false }]);
  assert.deepEqual(bindings('x := object.subset([1, 2, 3, 4], [2, 3])'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset([1, 2, 3, 4], [2, 4])'), [{ x: false }]);
  assert.deepEqual(bindings('x := object.subset([1, 1, 2], [1, 2])'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset([], [])'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset([1], [])'), [{ x: true }]);
});

test('an array against a set counts repeats as they come', () => {
  assert.deepEqual(bindings('x := object.subset([1, 2, 3], {3, 2})'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset([1, 1], {1, 2})'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset([1], set())'), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset([], set())'), [{ x: false }]);
  assert.deepEqual(bindings('x := object.subset([], {1})'), [{ x: false }]);
});

test('other pairings are undefined, or the operand error when strict', () => {
  assert.deepEqual(bindings('x := object.subset(input.a, [1])', { input: '{"a": [1, 2]}' }), [{ x: true }]);
  assert.deepEqual(bindings('x := object.subset(input.a, input.b)', { input: '{"a": {"k": 1}, "b": [1]}' }), []);
  assert.deepEqual(bindings('x := object.subset(input.a, input.a)', { input: '{"a": 1}' }), []);
  assert.throws(
    () => rego({ query: 'x := object.subset(input.a, input.b)', input: '{"a": {"k": 1}, "b": [1]}', strict: true }),
    (err) => err.code === 'eval_type_error'
      && err.message === 'object.subset: both arguments object.subset must be of the same type or array and set',
  );
});
