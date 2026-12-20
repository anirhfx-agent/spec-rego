// L047-array-concat-slice: array.concat, array.slice. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinArrayConcat and builtinArraySlice (v1/topdown/array.go): concat joins two arrays, each operand
// checked in turn. Slice reads its start index first and answers the empty array at once when it is at or past
// the end, before the stop index is even checked; otherwise both indices clamp into range, a negative one to
// zero and the stop to the length, the start to the stop. An index is builtins.IntOperand: a number whose text
// util.Atoi64 reads (digits, an optional sign, zeros after a decimal point, at most 19 characters after the
// sign, wrapping in int64), so 1.0 is an index and 1e3 is the floating-point error. A wrong type is the operand
// type error at its position, fatal only when strict (DESIGN.md "Builtin errors").

import { operandError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isArray, isNumber } from '../core/value.js';

function arrayOperand(name, pos, v) {
  if (!isArray(v)) throw operandTypeError(name, pos, v, 'array');
  return v;
}

// util.Atoi64 over a number's text, as a bigint, or null when it does not read.
function atoi64(text) {
  const m = /^(-?)([0-9]+)(?:\.0*)?$/.exec(text);
  if (m === null || text.length - m[1].length > 19) return null;
  let n = 0n;
  for (const ch of m[2]) n = BigInt.asIntN(64, n * 10n + BigInt(ch));
  if (m[1] === '') return n < 0n ? null : n;
  n = BigInt.asIntN(64, -n);
  return n > 0n ? null : n;
}

// builtins.IntOperand: the int64 a number's text is, or the operand error at its position.
function intOperand(name, pos, v) {
  if (!isNumber(v)) throw operandTypeError(name, pos, v, 'number');
  const n = atoi64(v.text);
  if (n === null) throw operandError(name, pos, 'must be integer number but got floating-point number');
  return n;
}

function concat([a, b]) {
  const left = arrayOperand('array.concat', 1, a);
  const right = arrayOperand('array.concat', 2, b);
  return arrayOf([...left, ...right]);
}

function slice([arr, start, stop]) {
  const a = arrayOperand('array.slice', 1, arr);
  const from = intOperand('array.slice', 2, start);
  if (from >= BigInt(a.length)) return arrayOf();
  let to = intOperand('array.slice', 3, stop);
  if (to < 0n) to = 0n;
  else if (to > BigInt(a.length)) to = BigInt(a.length);
  const lo = from < 0n ? 0 : from > to ? Number(to) : Number(from);
  return arrayOf(a.slice(lo, Number(to)));
}

defineBuiltin('array.concat', { fn: concat });
defineBuiltin('array.slice', { fn: slice });
