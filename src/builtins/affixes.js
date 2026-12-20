// L056-affixes: startswith, endswith, strings.any_prefix_match, strings.any_suffix_match. Its row is in
// DESIGN.md "Leaves".
//
// OPA's builtinStartsWith, builtinEndsWith and builtinAnyPrefixMatch/builtinAnySuffixMatch
// (v1/topdown/strings.go). The any_* pair take a string, a set of strings or an array of strings on each side
// and answer whether any string on the left carries any affix on the right; both operands are read whole
// first, so a non-string element errors even behind a match. A wrong operand type is the operand type error
// at its position, fatal only when strict (DESIGN.md "Builtin errors").

import { operandElementError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isSet, isString } from '../core/value.js';

function stringOperand(name, pos, v) {
  if (!isString(v)) throw operandTypeError(name, pos, v, 'string');
  return v;
}

// A string, set of strings or array of strings operand, as the array of its strings, every element checked.
function stringsOperand(name, pos, v) {
  if (isString(v)) return [v];
  if (!isArray(v) && !isSet(v)) throw operandTypeError(name, pos, v, 'string', 'set', 'array');
  const out = [];
  for (const el of v) {
    if (!isString(el)) throw operandElementError(name, pos, v, el, 'string');
    out.push(el);
  }
  return out;
}

function affix(name, test) {
  return ([x, y]) => test(stringOperand(name, 1, x), stringOperand(name, 2, y));
}

function anyMatch(name, test) {
  return ([x, y]) => {
    const strings = stringsOperand(name, 1, x);
    const affixes = stringsOperand(name, 2, y);
    return strings.some((s) => affixes.some((a) => test(s, a)));
  };
}

defineBuiltin('startswith', { fn: affix('startswith', (s, p) => s.startsWith(p)) });
defineBuiltin('endswith', { fn: affix('endswith', (s, p) => s.endsWith(p)) });
defineBuiltin('strings.any_prefix_match', {
  fn: anyMatch('strings.any_prefix_match', (s, p) => s.startsWith(p)),
});
defineBuiltin('strings.any_suffix_match', {
  fn: anyMatch('strings.any_suffix_match', (s, p) => s.endsWith(p)),
});
