// L041-to-number: to_number, format_int. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinToNumber (topdown/casts.go): null is 0, a boolean 1 or 0, a number itself, and a string is read
// as strconv.ParseFloat reads it and kept as the number's own text. A string that is inf, infinity or nan in
// any case, behind any run of leading + and -, is the operand type error `must be valid number string`; any
// other string ParseFloat refuses is its error (`strconv.ParseFloat: parsing "...": invalid syntax`, or
// `value out of range` past float64, underflow to zero included). Anything else is the operand type error
// naming null, boolean, number and string.
//
// builtinFormatInt (topdown/strings.go): the base is the number 2, 8, 10 or 16 by its exact text (10.0 is the
// enum error), an integer literal is formatted exactly however large, and any other number goes through
// builtins.NumberToFloat (a big.Float of 64 bits) and truncates toward zero: format_int(15.9, 16) is "f".

import { isNumberText, num } from '../core/number.js';
import { builtinError, operandEnumError, operandTypeError } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { isBoolean, isNumber, isString } from '../core/value.js';
import { parseFloat as bigParseFloat } from './arith/bigfloat.js';

// Go's strconv.Quote, as far as a ParseFloat error needs it.
function goQuote(s) {
  let out = '"';
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (ch === '"' || ch === '\\') out += `\\${ch}`;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (cp < 0x20 || cp === 0x7f) out += `\\x${cp.toString(16).padStart(2, '0')}`;
    else out += ch;
  }
  return `${out}"`;
}

// Underscores as Go literal separators: between digits, or right after a 0x prefix; never doubled or trailing.
function underscoresOk(s) {
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] !== '_') continue;
    const before = s[i - 1] ?? '';
    const after = s[i + 1] ?? '';
    const hexPrefix = (before === 'x' || before === 'X') && s[i - 2] === '0';
    if (!(/[0-9a-fA-F]/.test(before) || hexPrefix) || !/[0-9a-fA-F]/.test(after)) return false;
  }
  return true;
}

const DECIMAL = /^[+-]?(?:[0-9][0-9_]*(?:\.[0-9_]*)?|\.[0-9][0-9_]*)(?:[eE][+-]?[0-9][0-9_]*)?$/;
const HEXFLOAT = /^[+-]?0[xX](?:[0-9a-fA-F][0-9a-fA-F_]*(?:\.[0-9a-fA-F_]*)?|\.[0-9a-fA-F][0-9a-fA-F_]*)[pP][+-]?[0-9][0-9_]*$/;

// The exact decimal text of a ParseFloat-accepted string that is no JSON number text (`+1`, `01`, `.5`,
// `1_000`, `0x1p4`): OPA keeps the string itself as the number's text, which no JSON reader accepts, so the
// value stands in its plain decimal spelling instead.
function decimalText(s) {
  const clean = s.replace(/_/g, '');
  if (!/^[+-]?0[xX]/.test(clean)) {
    const neg = clean.startsWith('-');
    const body = clean.replace(/^[+-]/, '');
    const [mantissa, exp] = body.split(/[eE]/);
    const [int, frac = ''] = mantissa.split('.');
    const digits = (int + frac).replace(/^0+(?=\d)/, '');
    const text = frac ? `${int.replace(/^0+(?=\d)/, '') || '0'}.${frac}` : digits;
    return `${neg ? '-' : ''}${text}${exp !== undefined ? `e${exp.replace(/^\+/, '')}` : ''}`;
  }
  const neg = clean.startsWith('-');
  const [mantissa, p] = clean.replace(/^[+-]/, '').slice(2).split(/[pP]/);
  const [int, frac = ''] = mantissa.split('.');
  let value = BigInt(`0x${int || '0'}`);
  let scale = BigInt(p);
  for (const ch of frac) {
    value = value * 16n + BigInt(parseInt(ch, 16));
    scale -= 4n;
  }
  if (value === 0n) return neg ? '-0' : '0';
  if (scale >= 0n) return `${neg ? '-' : ''}${value << scale}`;
  const places = Number(-scale);
  const scaled = (value * 5n ** BigInt(places)).toString().padStart(places + 1, '0');
  return `${neg ? '-' : ''}${scaled.slice(0, -places)}.${scaled.slice(-places)}`;
}

function toNumber([v]) {
  if (v === null) return num(0n);
  if (isBoolean(v)) return num(v ? 1n : 0n);
  if (isNumber(v)) return v;
  if (!isString(v)) throw operandTypeError('to_number', 1, v, 'null', 'boolean', 'number', 'string');
  const trimmed = v.replace(/^[+-]+/, '').toLowerCase();
  if (trimmed === 'inf' || trimmed === 'infinity' || trimmed === 'nan') {
    throw operandTypeError('to_number', 1, v, 'valid number string');
  }
  const syntax = underscoresOk(v) && (DECIMAL.test(v) || HEXFLOAT.test(v));
  if (!syntax) {
    throw builtinError('to_number', `strconv.ParseFloat: parsing ${goQuote(v)}: invalid syntax`);
  }
  const text = isNumberText(v) ? v : decimalText(v);
  const f = Number(text);
  if (!Number.isFinite(f) || (f === 0 && /[1-9]/.test(text))) {
    throw builtinError('to_number', `strconv.ParseFloat: parsing ${goQuote(v)}: value out of range`);
  }
  return num(text);
}

function formatInt([v, b]) {
  if (!isNumber(v)) throw operandTypeError('format_int', 1, v, 'number');
  if (!isNumber(b)) throw operandTypeError('format_int', 2, b, 'number');
  const radix = { 2: 2, 8: 8, 10: 10, 16: 16 }[b.text];
  if (radix === undefined) throw operandEnumError('format_int', 2, '2', '8', '10', '16');
  if (/^-?[0-9]+$/.test(v.text)) return BigInt(v.text).toString(radix);
  const f = bigParseFloat(v.text);
  const mag = f.e >= 0 ? f.m << BigInt(f.e) : f.m >> BigInt(-f.e);
  return (f.neg ? -mag : mag).toString(radix);
}

defineBuiltin('to_number', { fn: toNumber });
defineBuiltin('format_int', { fn: formatInt });
