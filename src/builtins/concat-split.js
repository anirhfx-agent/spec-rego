// L055-concat-split: concat, split, strings.split_n. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinConcat, builtinSplit and builtinSplitN (v1/topdown/strings.go). concat joins the strings of an
// array or a set (a set in OPA's order of its elements) with a delimiter. split is Go's strings.Split: an empty
// separator splits after each rune. strings.split_n splits everywhere and then keeps the first n pieces, or the
// last |n| when n is negative; zero keeps none. A wrong operand type is the operand type error at its position,
// fatal only when strict (DESIGN.md "Builtin errors"); split_n's count is builtins.IntOperand, a number whose
// text util.Atoi64 reads.

import { operandElementError, operandError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isArray, isNumber, isSet, isString } from '../core/value.js';

function stringOperand(name, pos, v) {
  if (!isString(v)) throw operandTypeError(name, pos, v, 'string');
  return v;
}

// util.Atoi64 over a number's text, as a bigint, or null when it does not read (as in L047-array-concat-slice).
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

function concat([delim, coll]) {
  const d = stringOperand('concat', 1, delim);
  if (!isArray(coll) && !isSet(coll)) throw operandTypeError('concat', 2, coll, 'set', 'array');
  const parts = [];
  for (const el of coll) {
    if (!isString(el)) throw operandElementError('concat', 2, coll, el, 'string');
    parts.push(el);
  }
  return parts.join(d);
}

// Go's strings.Split: every piece, an empty separator splitting after each rune (and "" into no pieces).
function splitAll(s, sep) {
  if (sep === '') return [...s];
  return s.split(sep);
}

function split([x, delim]) {
  const s = stringOperand('split', 1, x);
  const d = stringOperand('split', 2, delim);
  return arrayOf(splitAll(s, d));
}

function splitN([x, delim, count]) {
  const s = stringOperand('strings.split_n', 1, x);
  const d = stringOperand('strings.split_n', 2, delim);
  const n = intOperand('strings.split_n', 3, count);
  const pieces = splitAll(s, d);
  if (n === 0n) return arrayOf();
  if (n > 0n) return arrayOf(pieces.slice(0, Number(n > BigInt(pieces.length) ? pieces.length : n)));
  const keep = -n > BigInt(pieces.length) ? pieces.length : Number(-n);
  return arrayOf(pieces.slice(pieces.length - keep));
}

defineBuiltin('concat', { fn: concat });
defineBuiltin('split', { fn: split });
defineBuiltin('strings.split_n', { fn: splitN });
