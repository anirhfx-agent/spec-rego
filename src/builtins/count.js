// L043-count: count over arrays, objects, sets and strings (code points). Its row is in DESIGN.md "Leaves".
//
// OPA's builtinCount (topdown/aggregates.go): an array, object or set counts its elements; a string counts its
// runes (utf8.RuneCountInString), so a character outside the BMP is one, and a combining mark counts on its own.
// Anything else is the operand type error naming the four types in OPA's order. L005-eval answers `count` inside
// the evaluator (eval/eval/builtins.js SIMPLE_BUILTINS, counting UTF-16 units and leaving a wrong type undefined)
// until this leaf lands; this module retires it there, so the evaluator's builtin-table path calls the function
// below and its error is strict or not as the query decides (DESIGN.md "Builtin errors").

import { SIMPLE_BUILTINS } from '../eval/eval/builtins.js';
import { num } from '../core/number.js';
import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isObject, isSet, isString } from '../core/value.js';

SIMPLE_BUILTINS.delete('count');

// The runes of `s`: one per code point, a lone surrogate one on its own, as Go counts a string's runes.
function runes(s) {
  let n = 0;
  for (const _ch of s) n += 1;
  return n;
}

function count([v]) {
  if (isString(v)) return num(BigInt(runes(v)));
  if (isArray(v)) return num(BigInt(v.length));
  if (isObject(v) || isSet(v)) return num(BigInt(v.size));
  throw operandTypeError('count', 1, v, 'array', 'object', 'set', 'string');
}

defineBuiltin('count', { fn: count });
