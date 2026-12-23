// L087-hmac: crypto.hmac.md5, .sha1, .sha256, .sha512, crypto.hmac.equal. Its row is in DESIGN.md "Leaves".
//
// OPA's topdown/crypto.go: each hmac builtin MACs the UTF-8 bytes of the message (operand 1) under the UTF-8
// bytes of the key (operand 2) and answers the MAC in lowercase hex. crypto.hmac.equal hex-decodes both MACs
// (Go's encoding/hex errors when either is not hex) and compares the decoded bytes. The HMAC itself is RFC 2104
// over the shared digest of L086-hashes: a key longer than the block is hashed first, then padded with zeros to
// the block, XORed with the inner (0x36) and outer (0x5c) pads.

import { keptBytes } from '../core/kept-bytes.js';
import { builtinError, operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { digest } from './hashes.js';

const BLOCKS = { md5: 64, sha1: 64, sha256: 64, sha512: 128 };

/** The HMAC (a Uint8Array) of the bytes `message` under the bytes `key`, for 'md5', 'sha1', 'sha256', 'sha512'. */
export function hmac(algorithm, key, message) {
  const block = BLOCKS[algorithm];
  let k = [...key];
  if (k.length > block) k = digest(algorithm, k);
  while (k.length < block) k.push(0);
  const inner = digest(algorithm, [...k.map((b) => b ^ 0x36), ...message]);
  return Uint8Array.from(digest(algorithm, [...k.map((b) => b ^ 0x5c), ...inner]));
}

// The UTF-8 bytes of a string, as in L086-hashes.
const LEADS = [0xc0, 0xe0, 0xf0];

function utf8(s) {
  const out = [];
  for (const ch of s) {
    let rest = ch.codePointAt(0);
    if (rest < 0x80) {
      out.push(rest);
      continue;
    }
    const tails = rest < 0x800 ? 1 : rest < 0x10000 ? 2 : 3;
    const bytes = [];
    for (let i = 0; i < tails; i++, rest >>= 6) bytes.unshift(0x80 | (rest & 63));
    out.push(LEADS[tails - 1] | rest, ...bytes);
  }
  return out;
}

// The bytes of the string operand at `pos`: kept bytes when the string carries them, else its UTF-8 bytes.
function bytesOf(bctx, pos, x) {
  const s = operandOf(bctx.name, pos, x, 'string');
  return keptBytes(bctx, s) ?? utf8(s);
}

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

for (const algorithm of Object.keys(BLOCKS)) {
  defineBuiltin(`crypto.hmac.${algorithm}`, {
    fn: ([message, key], bctx) => hex(hmac(algorithm, bytesOf(bctx, 2, key), bytesOf(bctx, 1, message))),
  });
}

// Go's encoding/hex decoding of `src`, its invalid-byte and odd-length errors included.
function hexDecode(name, src) {
  const digit = (b) => {
    const i = '0123456789abcdef'.indexOf(String.fromCharCode(b).toLowerCase());
    return b < 128 && i >= 0 ? i : -1;
  };
  const invalid = (b) => {
    const code = `U+${b.toString(16).toUpperCase().padStart(4, '0')}`;
    const printable = b >= 0x20 && b !== 0x7f && !(b >= 0x80 && b < 0xa0) && b !== 0xad;
    return builtinError(name, `encoding/hex: invalid byte: ${code}${printable ? ` '${String.fromCharCode(b)}'` : ''}`);
  };
  const out = [];
  let j = 1;
  for (; j < src.length; j += 2) {
    const a = digit(src[j - 1]);
    const b = digit(src[j]);
    if (a < 0) throw invalid(src[j - 1]);
    if (b < 0) throw invalid(src[j]);
    out.push(a * 16 + b);
  }
  if (src.length % 2 === 1) {
    if (digit(src[j - 1]) < 0) throw invalid(src[j - 1]);
    throw builtinError(name, 'encoding/hex: odd length hex string');
  }
  return out;
}

defineBuiltin('crypto.hmac.equal', {
  fn: ([mac1, mac2], bctx) => {
    const a = hexDecode(bctx.name, bytesOf(bctx, 1, mac1));
    const b = hexDecode(bctx.name, bytesOf(bctx, 2, mac2));
    return a.length === b.length && a.every((byte, i) => byte === b[i]);
  },
});
