// L045-min-max: max, min over arrays and sets. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinMax/builtinMin (topdown/aggregates.go) take the greatest or least element of an array or a set
// under the total order of values, mixed types included; an empty array or set is undefined, strict or not. Of
// equal elements of an array the last one's spelling stands (OPA replaces on <= and >=). Any other operand type
// is the operand type error naming set then array, in OPA's order, fatal only when strict (DESIGN.md
// "Builtin errors").

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { compare, isArray, isSet } from '../core/value.js';

function extreme(name, [v]) {
  if (!isArray(v) && !isSet(v)) throw operandTypeError(name, 1, v, 'set', 'array');
  const items = isArray(v) ? v : v.values();
  if (items.length === 0) return undefined;
  let best = items[0];
  for (const el of items.slice(1)) {
    const c = compare(best, el);
    if (name === 'max' ? c <= 0 : c >= 0) best = el;
  }
  return best;
}

defineBuiltin('max', { fn: (args) => extreme('max', args) });
defineBuiltin('min', { fn: (args) => extreme('min', args) });
