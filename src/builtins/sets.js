// L049-sets: `&`, `|`, intersection, union. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinBinaryAnd/builtinBinaryOr (topdown/binary.go) intersect and union two sets, and
// builtinSetIntersection/builtinSetUnion (topdown/sets.go) fold a set of sets: intersection of the empty set is
// the empty set, and so is union's. Every operand must be a set, and so must every element of intersection's and
// union's operand; a wrong type is the operand type error at that position (an element's at position 1, as OPA
// checks it with SetOperand), fatal only when strict (DESIGN.md "Builtin errors"). Elements keep their spelling:
// of two equal elements the one already standing stays, as setOf keeps the first.

import { operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isSet, setOf } from '../core/value.js';

function setOperand(name, pos, v) {
  if (!isSet(v)) throw operandTypeError(name, pos, v, 'set');
  return v;
}

// The sets in `v`, the operand of intersection/union, in compare() order as OPA iterates its Slice.
function setsIn(name, v) {
  return setOperand(name, 1, v).values().map((el) => setOperand(name, 1, el));
}

function and([a, b]) {
  const s1 = setOperand('and', 1, a);
  const s2 = setOperand('and', 2, b);
  return setOf(s1.values().filter((v) => s2.has(v)));
}

function or([a, b]) {
  const s1 = setOperand('or', 1, a);
  const s2 = setOperand('or', 2, b);
  return setOf([...s1.values(), ...s2.values()]);
}

function intersection([v]) {
  const sets = setsIn('intersection', v);
  if (sets.length === 0) return setOf();
  return setOf(sets[0].values().filter((el) => sets.every((s) => s.has(el))));
}

function union([v]) {
  return setOf(setsIn('union', v).flatMap((s) => s.values()));
}

defineBuiltin('and', { fn: and });
defineBuiltin('or', { fn: or });
defineBuiltin('intersection', { fn: intersection });
defineBuiltin('union', { fn: union });
