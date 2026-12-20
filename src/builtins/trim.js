// L057-trim: trim, trim_left, trim_right, trim_prefix, trim_suffix, trim_space (Go's unicode.IsSpace). Its row
// is in DESIGN.md "Leaves".
//
// OPA's builtinTrim, builtinTrimLeft, builtinTrimRight, builtinTrimPrefix, builtinTrimSuffix and
// builtinTrimSpace (v1/topdown/strings.go) are Go's strings.Trim, TrimLeft, TrimRight, TrimPrefix, TrimSuffix
// and TrimSpace: the cutset is a set of runes stripped from either end, the affix forms strip one exact affix,
// and trim_space strips Go's unicode.IsSpace runes — the Latin-1 spaces (tab, newline, vertical tab, form
// feed, carriage return, space, U+0085, U+00A0) and the Unicode White_Space table beyond them, which is not
// JavaScript's \s (that one keeps U+0085 and adds U+FEFF). A wrong operand type is the operand type error at
// its position, fatal only when strict (DESIGN.md "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isString } from '../core/value.js';

function stringOperand(name, pos, v) {
  if (!isString(v)) throw operandTypeError(name, pos, v, 'string');
  return v;
}

// Go's unicode.IsSpace: the Latin-1 set and the White_Space ranges above it.
const SPACE = new Set([
  '\t', '\n', '\v', '\f', '\r', ' ', '\u0085', '\u00a0', '\u1680',
  '\u2000', '\u2001', '\u2002', '\u2003', '\u2004', '\u2005', '\u2006', '\u2007', '\u2008', '\u2009',
  '\u200a', '\u2028', '\u2029', '\u202f', '\u205f', '\u3000',
]);

// The runes of `s` with the leading (left) or trailing (right) ones in `cut` stripped, as a string.
function strip(s, cut, left, right) {
  const runes = [...s];
  let lo = 0;
  let hi = runes.length;
  if (left) while (lo < hi && cut.has(runes[lo])) lo += 1;
  if (right) while (hi > lo && cut.has(runes[hi - 1])) hi -= 1;
  return runes.slice(lo, hi).join('');
}

function cutset(name, left, right) {
  return ([x, cut]) => {
    const s = stringOperand(name, 1, x);
    const c = stringOperand(name, 2, cut);
    return strip(s, new Set(c), left, right);
  };
}

function trimPrefix([x, prefix]) {
  const s = stringOperand('trim_prefix', 1, x);
  const p = stringOperand('trim_prefix', 2, prefix);
  return s.startsWith(p) ? s.slice(p.length) : s;
}

function trimSuffix([x, suffix]) {
  const s = stringOperand('trim_suffix', 1, x);
  const p = stringOperand('trim_suffix', 2, suffix);
  return p !== '' && s.endsWith(p) ? s.slice(0, s.length - p.length) : s;
}

function trimSpace([x]) {
  return strip(stringOperand('trim_space', 1, x), SPACE, true, true);
}

defineBuiltin('trim', { fn: cutset('trim', true, true) });
defineBuiltin('trim_left', { fn: cutset('trim_left', true, false) });
defineBuiltin('trim_right', { fn: cutset('trim_right', false, true) });
defineBuiltin('trim_prefix', { fn: trimPrefix });
defineBuiltin('trim_suffix', { fn: trimSuffix });
defineBuiltin('trim_space', { fn: trimSpace });
