// L066-json-marshal-options: json.marshal_with_options: prefix, indent, pretty. Its row is in DESIGN.md "Leaves".
//
// OPA's builtinJSONMarshalWithOpts (v1/topdown/encoding.go): operand 2 is an options object whose keys are read in
// compare order; "prefix" and "indent" must be strings, "pretty" a boolean, and any other key, or a key that is
// no string, is an operand error naming its index in that order. An explicit "pretty" decides; without one, the
// presence of "prefix" or "indent" turns pretty printing on. Pretty is Go's json.MarshalIndent with the prefix
// (default "") and indent (default "\t"), the prefix also standing before the first line; not pretty is
// json.marshal plain, prefix and indent ignored. The compact text is L065's marshal, re-indented as Go's
// encoding/json Indent does: a newline, the prefix and one indent per depth after each opening bracket and comma
// and before each closing bracket, empty containers staying "[]"/"{}", and a space after each colon.

import { operandError, operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { textOf } from '../core/text.js';
import { isBoolean, isString, typeName } from '../core/value.js';
import { marshal } from './json-marshal.js';

const NAME = 'json.marshal_with_options';

// Go's json.Indent over the compact JSON text `text`.
function indentJSON(text, prefix, indent) {
  let out = '';
  let depth = 0;
  let inString = false;
  const newline = () => `\n${prefix}${indent.repeat(depth)}`;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (ch === '\\') out += text[++i];
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
      out += ch;
    } else if (ch === '{' || ch === '[') {
      out += ch;
      if (text[i + 1] !== '}' && text[i + 1] !== ']') {
        depth++;
        out += newline();
      }
    } else if (ch === '}' || ch === ']') {
      if (text[i - 1] !== '{' && text[i - 1] !== '[') {
        depth--;
        out += newline();
      }
      out += ch;
    } else if (ch === ',') out += ch + newline();
    else if (ch === ':') out += ': ';
    else out += ch;
  }
  return out;
}

function marshalWithOptions([value, opts]) {
  operandOf(NAME, 2, opts, 'object');
  let prefix = '';
  let indent = '\t';
  let pretty = null;
  let implicit = false;
  const entries = opts.entries();
  for (let idx = 0; idx < entries.length; idx++) {
    const [key, val] = entries[idx];
    if (!isString(key)) {
      throw operandError(NAME, 2,
        `failed to stringify key ${textOf(key)} at index ${idx}: ` +
        `operand ${idx} must be string but got ${typeName(key)}`);
    }
    if (key === 'prefix' || key === 'indent') {
      if (!isString(val)) {
        throw operandError(NAME, 2,
          `key ${textOf(key)} failed cast to string: operand ${idx} must be string but got ${typeName(val)}`);
      }
      if (key === 'prefix') prefix = val;
      else indent = val;
      implicit = true;
    } else if (key === 'pretty') {
      if (!isBoolean(val)) throw operandError(NAME, 2, `key ${textOf(key)} failed cast to bool`);
      pretty = val;
    } else {
      throw operandError(NAME, 2, `object contained unknown key ${textOf(key)}`);
    }
  }
  const text = marshal(value);
  if (!(pretty ?? implicit)) return text;
  return prefix + indentJSON(text, prefix, indent);
}

defineBuiltin(NAME, { fn: marshalWithOptions });
