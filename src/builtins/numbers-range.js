// L040-numbers-range: numbers.range, numbers.range_step. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinNumbersRange / builtinNumbersRangeStep (topdown/numbers.go): both endpoints (and the step) are
// read with builtins.BigIntOperand, so any integer value works however it is written (`1e3`, `2.0`, an integer
// past float64), a non-number is `operand N must be integer but got <type>` and a fractional number is
// `operand N must be integer number but got floating-point number`. The range is inclusive at both ends and
// runs downward when the first endpoint is the larger; range_step takes the step's size in whichever direction
// the endpoints give, and a step that is not positive is the builtin error `step must be a positive integer`,
// checked after all three operands are read. There is no bound on the count of numbers generated.

import { num, toBigInt } from '../core/number.js';
import { builtinError, operandError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isNumber } from '../core/value.js';

// builtins.BigIntOperand: the exact integer value of operand `pos`, or OPA's operand error.
function bigIntOperand(name, pos, v) {
  if (!isNumber(v)) throw operandTypeError(name, pos, v, 'integer');
  const i = /^-?[0-9]+$/.test(v.text) ? BigInt(v.text) : toBigInt(v);
  if (i === null) {
    throw operandError(name, pos, 'must be integer number but got floating-point number');
  }
  return i;
}

function generate(x, y, step) {
  const out = [];
  if (x <= y) for (let i = x; i <= y; i += step) out.push(num(i));
  else for (let i = x; i >= y; i -= step) out.push(num(i));
  return arrayOf(out);
}

function range([a, b]) {
  const x = bigIntOperand('numbers.range', 1, a);
  const y = bigIntOperand('numbers.range', 2, b);
  return generate(x, y, 1n);
}

function rangeStep([a, b, s]) {
  const x = bigIntOperand('numbers.range_step', 1, a);
  const y = bigIntOperand('numbers.range_step', 2, b);
  const step = bigIntOperand('numbers.range_step', 3, s);
  if (step <= 0n) throw builtinError('numbers.range_step', 'step must be a positive integer');
  return generate(x, y, step);
}

defineBuiltin('numbers.range', { fn: range });
defineBuiltin('numbers.range_step', { fn: rangeStep });
