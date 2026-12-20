// L066-json-marshal-options: json.marshal_with_options (DESIGN.md "Leaves"). Expected outcomes are OPA
// v1.23.0's: an explicit "pretty" decides, "prefix"/"indent" alone imply it, pretty is Go's json.MarshalIndent
// (prefix before the first line too), and bad options are operand errors in compare order of the keys.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const bindings = (query, extra = {}) =>
  JSON.parse(rego({ query, ...extra })).map((row) => row.bindings ?? {});

const strictError = (query, extra = {}) => {
  try {
    rego({ query, strict: true, ...extra });
  } catch (err) {
    return [err.code, err.message];
  }
  throw new Error('expected a RegoError');
};

test('pretty, prefix and indent', () => {
  assert.deepEqual(bindings('x := json.marshal_with_options([1, 2], {})'), [{ x: '[1,2]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options([1, 2], {"pretty": true})'),
    [{ x: '[\n\t1,\n\t2\n]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options([1, 2], {"indent": "  "})'),
    [{ x: '[\n  1,\n  2\n]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options({"b": 1, "a": [true]}, {"prefix": "JSON => "})'),
    [{ x: 'JSON => {\nJSON => \t"a": [\nJSON => \t\ttrue\nJSON => \t],\nJSON => \t"b": 1\nJSON => }' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options([1], {"pretty": false, "prefix": "NO!", "indent": "BAD!"})'),
    [{ x: '[1]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options(1, {"prefix": "P"})'), [{ x: 'P1' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options([1, 2], {"indent": ""})'), [{ x: '[\n1,\n2\n]' }]);
});

test('empty containers and strings stay whole', () => {
  assert.deepEqual(bindings('x := json.marshal_with_options([], {"indent": "    ", "prefix": "---"})'),
    [{ x: '---[]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options([[], {}], {"indent": " "})'),
    [{ x: '[\n [],\n {}\n]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options({"a": "{[,:]}"}, {"pretty": true})'),
    [{ x: '{\n\t"a": "{[,:]}"\n}' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options({2, 1}, {"pretty": true})'),
    [{ x: '[\n\t1,\n\t2\n]' }]);
  assert.deepEqual(bindings('x := json.marshal_with_options(["<a>&"], {"pretty": true})'),
    [{ x: '[\n\t"\\u003ca\\u003e\\u0026"\n]' }]);
});

test('bad options are operand errors, undefined when not strict', () => {
  assert.deepEqual(bindings('x := json.marshal_with_options([], {"bogus": true})'), []);
  assert.deepEqual(strictError('x := json.marshal_with_options([], {"indent": "  ", "bogus": true})'),
    ['eval_type_error', 'json.marshal_with_options: operand 2 object contained unknown key "bogus"']);
  assert.deepEqual(strictError('x := json.marshal_with_options(1, input)', { input: '"s"' }),
    ['eval_type_error', 'json.marshal_with_options: operand 2 must be object but got string']);
  assert.deepEqual(strictError('x := json.marshal_with_options([], input)', { input: '{"indent": 1}' }),
    ['eval_type_error',
      'json.marshal_with_options: operand 2 key "indent" failed cast to string: ' +
      'operand 0 must be string but got number']);
  assert.deepEqual(strictError('x := json.marshal_with_options([], input)', { input: '{"pretty": "yes"}' }),
    ['eval_type_error', 'json.marshal_with_options: operand 2 key "pretty" failed cast to bool']);
  assert.deepEqual(
    strictError('o := {k: v | some k in {true, "indent"}; v := "x"}; x := json.marshal_with_options([], o)'),
    ['eval_type_error',
      'json.marshal_with_options: operand 2 failed to stringify key true at index 0: ' +
      'operand 0 must be string but got boolean']);
});
