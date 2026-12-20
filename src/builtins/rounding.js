// L039-rounding: abs, ceil, floor, round. Its row is in DESIGN.md "Leaves".
//
// OPA's four (topdown/numbers.go) are float64 functions, not exact ones: each reads its operand with
// builtins.NumberToFloat (strconv.ParseFloat on the number's text, so a value past float64's range is that
// parse's error) and answers ast.FloatNumber of math.Abs, math.Ceil, math.Floor or math.Round. So round is half
// away from zero, ceil of a value in (-1, 0) is -0, and a large integer is rounded to the nearest float64 before
// anything else happens. FloatNumber writes strconv.FormatFloat(f, 'f', -1, 64): the shortest decimal that reads
// back as f, never in exponent form. A non-number operand is the operand type error.

import { num, toFloat } from '../core/number.js';
import { builtinError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isNumber } from '../core/value.js';

// FormatFloat(f, 'f', -1, 64) for a finite f: JavaScript's shortest text for f, with any exponent written out.
function floatText(f) {
  if (f === 0) return Object.is(f, -0) ? '-0' : '0';
  const s = String(f);
  const e = s.indexOf('e');
  if (e === -1) return s;
  const mantissa = s.slice(0, e);
  const exp = Number(s.slice(e + 1));
  const negative = mantissa.startsWith('-');
  const digits = mantissa.replace('-', '').replace('.', '');
  const dot = mantissa.indexOf('.');
  const point = dot === -1 ? digits.length : dot - (negative ? 1 : 0);
  const at = point + exp;
  let out;
  if (at <= 0) out = `0.${'0'.repeat(-at)}${digits}`;
  else if (at >= digits.length) out = digits + '0'.repeat(at - digits.length);
  else out = `${digits.slice(0, at)}.${digits.slice(at)}`;
  return negative ? `-${out}` : out;
}

// math.Round: half away from zero (JavaScript's Math.round is half toward +Infinity, and rounds
// 0.49999999999999994 up), keeping the -0 of a value in (-0.5, 0).
function round(f) {
  const t = Math.trunc(f);
  const d = f - t;
  if (d >= 0.5) return t + 1;
  if (d <= -0.5) return t - 1;
  return t;
}

const OPS = { abs: Math.abs, ceil: Math.ceil, floor: Math.floor, round };

function rounding(name, [v]) {
  if (!isNumber(v)) throw operandTypeError(name, 1, v, 'number');
  const f = toFloat(v);
  if (!Number.isFinite(f)) {
    throw builtinError(name, `strconv.ParseFloat: parsing "${v.text}": value out of range`);
  }
  return num(floatText(OPS[name](f)));
}

for (const name of Object.keys(OPS)) {
  defineBuiltin(name, { fn: (args) => rounding(name, args) });
}
