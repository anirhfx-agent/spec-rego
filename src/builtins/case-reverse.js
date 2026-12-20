// L058-case-reverse: lower, upper (Go's per-rune case maps), strings.reverse. Its row is in DESIGN.md
// "Leaves".
//
// OPA's builtinLower, builtinUpper and builtinReverse (v1/topdown/strings.go) are Go's strings.ToLower,
// strings.ToUpper and a rune-wise reversal. The case maps are Go's unicode.ToLower/ToUpper: one rune to one
// rune, with no context and no expansion, so a final sigma lowers to σ like any other, ß does not grow to SS,
// and İ (U+0130, no simple lowercase) stands. JavaScript's whole-string case conversion does all three of
// those differently, so each rune is mapped on its own here and a mapping that would expand to more than one
// rune leaves the rune as it is. A wrong operand type is the operand type error at its position — reverse's
// error names it `reverse`, as OPA's does — fatal only when strict (DESIGN.md "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isString } from '../core/value.js';

function stringOperand(name, pos, v) {
  if (!isString(v)) throw operandTypeError(name, pos, v, 'string');
  return v;
}

// Go's per-rune simple case map, by JavaScript's single-rune one where it stays a single rune.
function caseMap(convert) {
  return ([x]) => {
    const s = stringOperand(convert === 'lower' ? 'lower' : 'upper', 1, x);
    let out = '';
    for (const ch of s) {
      const mapped = convert === 'lower' ? ch.toLowerCase() : ch.toUpperCase();
      out += [...mapped].length === 1 ? mapped : ch;
    }
    return out;
  };
}

function reverse([x]) {
  const s = stringOperand('reverse', 1, x);
  return [...s].reverse().join('');
}

defineBuiltin('lower', { fn: caseMap('lower') });
defineBuiltin('upper', { fn: caseMap('upper') });
defineBuiltin('strings.reverse', { fn: reverse });
