// L050-object-get-keys: object.get (a key or a path), object.keys. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinObjectGet and builtinObjectKeys (v1/topdown/object.go): the first operand must be an object. A
// key that is not an array looks straight into it; an array key is a path walked one step at a time as ast.Term.Get
// walks it (v1/ast/term.go): into an object by key, into an array by an index whose text util.Atoi64 reads, into
// a set by an element it holds, answering that element; any step that finds nothing, and a step into a scalar,
// answers the default instead. An empty path answers the object itself. object.keys is the set of the object's
// keys. A wrong first operand is the operand type error, fatal only when strict (DESIGN.md "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isNumber, isObject, isSet, setOf } from '../core/value.js';

function objectOperand(name, v) {
  if (!isObject(v)) throw operandTypeError(name, 1, v, 'object');
  return v;
}

// The array index a path step is, or null: a number whose text util.Atoi64 reads (see L047's indices).
function indexOf(key) {
  if (!isNumber(key)) return null;
  const m = /^(-?)([0-9]+)(?:\.0*)?$/.exec(key.text);
  if (m === null || key.text.length - m[1].length > 19) return null;
  let n = 0n;
  for (const ch of m[2]) n = BigInt.asIntN(64, n * 10n + BigInt(ch));
  if (m[1] === '') return n < 0n ? null : n;
  n = BigInt.asIntN(64, -n);
  return n > 0n ? null : n;
}

// One path step, ast.Term.Get: the value under `key` in `curr`, or undefined when there is none.
function step(curr, key) {
  if (isObject(curr)) return curr.get(key);
  if (isArray(curr)) {
    const i = indexOf(key);
    return i !== null && i >= 0n && i < BigInt(curr.length) ? curr[Number(i)] : undefined;
  }
  if (isSet(curr)) return curr.has(key) ? key : undefined;
  return undefined;
}

function get([obj, key, fallback]) {
  const object = objectOperand('object.get', obj);
  if (!isArray(key)) return object.has(key) ? object.get(key) : fallback;
  let curr = object;
  for (const name of key) {
    curr = step(curr, name);
    if (curr === undefined) return fallback;
  }
  return curr;
}

function keys([obj]) {
  return setOf(objectOperand('object.keys', obj).keys());
}

defineBuiltin('object.get', { fn: get });
defineBuiltin('object.keys', { fn: keys });
