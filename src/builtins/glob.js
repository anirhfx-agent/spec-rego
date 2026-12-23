// L079-glob: glob.match with delimiters (gobwas/glob semantics), glob.quote_meta. Its row is in DESIGN.md "Leaves".
//
// OPA's glob.match compiles the pattern with gobwas/glob: `*` matches any run of non-delimiter
// characters, `**` any run at all, `?` one non-delimiter character, `[...]`/`[!...]` a character
// list or range (negated with `!`), `{a,b}` alternatives, and `\` quotes the next character.
// A null delimiters operand means no delimiters; an empty array means the default `.`.
// glob.quote_meta backslash-escapes the pattern meta characters.

import { builtinError, operandElementError, operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { typeName } from '../core/value.js';

const META = '*?[]{},\\';
const escRe = (ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escClass = (ch) => ch.replace(/[\\\]\[^-]/g, '\\$&');

function delimitersOf(value) {
  if (value === null) return [];
  operandOf('glob.match', 2, value, 'array');
  if (value.length === 0) return ['.'];
  const out = [];
  for (const item of value) {
    if (typeName(item) !== 'string') throw operandElementError('glob.match', 2, value, item, 'string');
    const runes = [...item];
    if (runes.length !== 1) throw builtinError('glob.match', 'delimiters must be single characters');
    out.push(runes[0]);
  }
  return out;
}

// Compile a gobwas pattern to a RegExp source. Throws builtinError on a malformed pattern.
function compile(pattern, delims) {
  const chars = [...pattern];
  const notDelim = delims.length === 0 ? '[\\s\\S]' : `[^${delims.map(escClass).join('')}]`;
  let i = 0;
  const fail = (msg) => { throw builtinError('glob.match', msg); };

  function parseClass() {
    // chars[i] === '['
    i += 1;
    let negated = false;
    if (chars[i] === '!') { negated = true; i += 1; }
    let body = '';
    let first = true;
    while (i < chars.length && (chars[i] !== ']' || first)) {
      first = false;
      let lo = chars[i];
      if (lo === '\\') { i += 1; if (i >= chars.length) fail('unexpected end of input'); lo = chars[i]; }
      i += 1;
      if (chars[i] === '-' && i + 1 < chars.length && chars[i + 1] !== ']') {
        i += 1;
        let hi = chars[i];
        if (hi === '\\') { i += 1; if (i >= chars.length) fail('unexpected end of input'); hi = chars[i]; }
        i += 1;
        if (lo.codePointAt(0) > hi.codePointAt(0)) fail(`invalid range ${lo}-${hi}`);
        body += `${escClass(lo)}-${escClass(hi)}`;
      } else {
        body += escClass(lo);
      }
    }
    if (i >= chars.length) fail('unexpected end of input');
    i += 1; // ']'
    if (body === '') fail('unexpected token ]');
    return `[${negated ? '^' : ''}${body}]`;
  }

  function parseSeq(stop) {
    let out = '';
    while (i < chars.length && !stop.includes(chars[i])) {
      const ch = chars[i];
      if (ch === '*') {
        let run = 0;
        while (chars[i] === '*') { run += 1; i += 1; }
        // gobwas: `**` is the super wildcard; a longer run is super followed by singles.
        out += run >= 2 ? '[\\s\\S]*' : `${notDelim}*`;
        if (run > 2) out += `${notDelim}*`.repeat(run - 2);
      } else if (ch === '?') {
        i += 1;
        out += notDelim;
      } else if (ch === '[') {
        out += parseClass();
      } else if (ch === '{') {
        i += 1;
        const alts = [parseSeq(',}')];
        while (chars[i] === ',') { i += 1; alts.push(parseSeq(',}')); }
        if (chars[i] !== '}') fail('unexpected end of input');
        i += 1;
        out += `(?:${alts.join('|')})`;
      } else if (ch === '\\') {
        i += 1;
        if (i >= chars.length) fail('unexpected end of input');
        out += escRe(chars[i]);
        i += 1;
      } else {
        out += escRe(ch);
        i += 1;
      }
    }
    return out;
  }

  const source = parseSeq('');
  if (i < chars.length) fail(`unexpected token ${chars[i]}`);
  return new RegExp(`^${source}$`, 'u');
}

defineBuiltin('glob.match', {
  fn: ([pattern, delims, match]) => {
    operandOf('glob.match', 1, pattern, 'string');
    operandOf('glob.match', 3, match, 'string');
    return compile(pattern, delimitersOf(delims)).test(match);
  },
});

defineBuiltin('glob.quote_meta', {
  fn: ([pattern]) => [...operandOf('glob.quote_meta', 1, pattern, 'string')]
    .map((ch) => (META.includes(ch) ? `\\${ch}` : ch)).join(''),
});
