// L049-sets: `&`, `|`, intersection, union (DESIGN.md "Leaves"). Expected outcomes are OPA v1.23.0's: every
// operand (and every element of intersection's and union's) must be a set, and a wrong type is the operand type
// error, fatal only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('& and | intersect and union two sets', () => {
  assert.deepEqual(bindings('x := {1, 2, 3} & {2, 3, 4}'), [{ x: [2, 3] }]);
  assert.deepEqual(bindings('x := {1, 2} & {3}'), [{ x: [] }]);
  assert.deepEqual(bindings('x := set() & {1}'), [{ x: [] }]);
  assert.deepEqual(bindings('x := {1, 2} | {2, 3}'), [{ x: [1, 2, 3] }]);
  assert.deepEqual(bindings('x := set() | {1}'), [{ x: [1] }]);
  assert.deepEqual(bindings('x := {{1}, {2}} & {{2}, {3}}'), [{ x: [[2]] }]);
  assert.deepEqual(bindings('and({1, 2}, {2}, x)'), [{ x: [2] }]);
  assert.deepEqual(bindings('or({1}, {2}, x)'), [{ x: [1, 2] }]);
});

test('intersection and union fold a set of sets', () => {
  assert.deepEqual(bindings('x := intersection(set())'), [{ x: [] }]);
  assert.deepEqual(bindings('x := intersection({{1, 2, 3}, {2, 3}, {3, 4}})'), [{ x: [3] }]);
  assert.deepEqual(bindings('x := intersection({set(), {1}})'), [{ x: [] }]);
  assert.deepEqual(bindings('x := union(set())'), [{ x: [] }]);
  assert.deepEqual(bindings('x := union({{1, 2}, {2, 3}, set()})'), [{ x: [1, 2, 3] }]);
  assert.deepEqual(bindings('x := union({{{1}}, {{2}}})'), [{ x: [[1], [2]] }]);
});

test('a wrong type is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := input.a & {1}', { input: '{"a": [1]}' }), []);
  assert.deepEqual(bindings('x := {1} | input.a', { input: '{"a": "s"}' }), []);
  assert.deepEqual(bindings('x := union({input.a})', { input: '{"a": [1]}' }), []);
  assert.deepEqual(bindings('x := union(input.a)', { input: '{"a": 5}' }), []);
  const strict = (query, input, message) => assert.throws(
    () => rego({ query, input, strict: true }),
    (err) => err.code === 'eval_type_error' && err.message === message,
  );
  strict('x := input.a & {1}', '{"a": [1]}', 'and: operand 1 must be set but got array');
  strict('x := {1} & input.a', '{"a": null}', 'and: operand 2 must be set but got null');
  strict('x := {1} | input.a', '{"a": "s"}', 'or: operand 2 must be set but got string');
  strict('x := intersection(input.a)', '{"a": 5}', 'intersection: operand 1 must be set but got number');
  // An element that is not a set is refused at position 1, as OPA checks it.
  strict('x := union({input.a})', '{"a": [1]}', 'union: operand 1 must be set but got array');
});
