// L043-count: count over arrays, objects, sets and strings (DESIGN.md "Leaves"). Expected outcomes are
// OPA v1.23.0's: a string counts runes, and a wrong type is the operand type error, fatal only when strict.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

test('arrays, objects and sets count their elements', () => {
  assert.deepEqual(bindings('x := count([1, 2, 3])'), [{ x: 3 }]);
  assert.deepEqual(bindings('x := count([])'), [{ x: 0 }]);
  assert.deepEqual(bindings('x := count({"a": 1, "b": 2})'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := count({1, 2, 2, 3})'), [{ x: 3 }]);
  assert.deepEqual(bindings('x := count(set())'), [{ x: 0 }]);
  assert.deepEqual(bindings('count([1, 2], x)'), [{ x: 2 }]);
});

test('a string counts code points, not UTF-16 units or graphemes', () => {
  assert.deepEqual(bindings('x := count("")'), [{ x: 0 }]);
  assert.deepEqual(bindings('x := count("hello")'), [{ x: 5 }]);
  assert.deepEqual(bindings('x := [count("😀"), count("😀a"), count("日本語"), count("héllo")]'),
    [{ x: [1, 2, 3, 5] }]);
  // e + combining acute is two runes; a flag is two regional indicators.
  assert.deepEqual(bindings('x := count("e\\u0301")'), [{ x: 2 }]);
  assert.deepEqual(bindings('x := count("🇮🇩")'), [{ x: 2 }]);
});

test('a wrong type is undefined, or the operand type error when strict', () => {
  assert.deepEqual(bindings('x := count(input.foo)', { input: '{"foo": null}' }), []);
  assert.deepEqual(bindings('x := count(input.foo)', { input: '{"foo": 5}' }), []);
  assert.throws(
    () => rego({ query: 'x := count(input.foo)', input: '{"foo": null}', strict: true }),
    (err) => {
      assert.deepEqual([err.name, err.code, err.message], [
        'RegoError', 'eval_type_error',
        'count: operand 1 must be one of {array, object, set, string} but got null',
      ]);
      return true;
    },
  );
  assert.throws(
    () => rego({ query: 'x := count(input.foo)', input: '{"foo": true}', strict: true }),
    (err) => err.code === 'eval_type_error'
      && err.message === 'count: operand 1 must be one of {array, object, set, string} but got boolean',
  );
});
