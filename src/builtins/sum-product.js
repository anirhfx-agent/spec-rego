// L044-sum-product: sum, product. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinSum/builtinProduct (topdown/aggregates.go) accumulate over an array in its order, or a set in
// compare() order. When every element is an integer (1.0 and 1e3 are) the accumulation is exact on big integers,
// however large; otherwise it is a big.Float accumulation, each element read at precision 64, the sum kept at
// precision 64 and the product at precision 53 (big.NewFloat(1)'s), and the result written as FloatToNumber
// writes it. An empty collection sums to 0 and multiplies to 1. A non-number element is the operand element
// error, and any other operand type the operand type error naming set then array, in OPA's order; either is
// fatal only when strict (DESIGN.md "Builtin errors").

import { num, toBigInt } from '../core/number.js';
import { operandElementError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isArray, isNumber, isSet } from '../core/value.js';
import { add, fromParts, mul, parseFloat } from './arith/bigfloat.js';
import { floatText } from './arith/format.js';

function elements(name, v) {
  if (isArray(v)) return v;
  if (isSet(v)) return v.values();
  throw operandTypeError(name, 1, v, 'set', 'array');
}

// The exact accumulation, or null when some element is not an integer (a non-number included).
function exact(name, items) {
  let acc = name === 'sum' ? 0n : 1n;
  for (const el of items) {
    if (!isNumber(el)) return null;
    const i = toBigInt(el);
    if (i === null) return null;
    acc = name === 'sum' ? acc + i : acc * i;
  }
  return num(acc);
}

function aggregate(name, [v]) {
  const items = elements(name, v);
  const whole = exact(name, items);
  if (whole !== null) return whole;
  let acc = fromParts(name === 'sum' ? 0n : 1n, 0, name === 'sum' ? 64 : 53);
  for (const el of items) {
    if (!isNumber(el)) throw operandElementError(name, 1, v, el, 'number');
    const f = parseFloat(el.text);
    acc = name === 'sum' ? add(acc, f) : mul(acc, f, 53);
  }
  return num(floatText(acc));
}

defineBuiltin('sum', { fn: (args) => aggregate('sum', args) });
defineBuiltin('product', { fn: (args) => aggregate('product', args) });
