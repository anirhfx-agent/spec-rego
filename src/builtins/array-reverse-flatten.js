// L048-array-reverse-flatten: array.reverse, array.flatten. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinArrayReverse and builtinArrayFlatten (v1/topdown/array.go): reverse answers the array back to
// front. Flatten splices each element that is itself an array into the result in place of that element, one level
// only: an array nested inside a nested array stands as it is, and a non-array element stands as itself. Each
// operand must be an array; a wrong type is the operand type error, fatal only when strict (DESIGN.md "Builtin
// errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isArray } from '../core/value.js';

function arrayOperand(name, v) {
  if (!isArray(v)) throw operandTypeError(name, 1, v, 'array');
  return v;
}

function reverse([v]) {
  return arrayOf([...arrayOperand('array.reverse', v)].reverse());
}

function flatten([v]) {
  const out = [];
  for (const el of arrayOperand('array.flatten', v)) {
    if (isArray(el)) out.push(...el);
    else out.push(el);
  }
  return arrayOf(out);
}

defineBuiltin('array.reverse', { fn: reverse });
defineBuiltin('array.flatten', { fn: flatten });
