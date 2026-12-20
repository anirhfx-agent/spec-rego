// L046-sort: sort. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinSort (topdown/aggregates.go) returns an array's or a set's elements as an array in the total
// order of values, mixed types included: null, boolean, number, string, array, object, set. Duplicates of an
// array stand. Any other operand type is the operand type error naming set then array, in OPA's order, fatal
// only when strict (DESIGN.md "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, compare, isArray, isSet } from '../core/value.js';

function sort([v]) {
  if (isSet(v)) return arrayOf(v.values());
  if (!isArray(v)) throw operandTypeError('sort', 1, v, 'set', 'array');
  return arrayOf([...v].sort(compare));
}

defineBuiltin('sort', { fn: sort });
