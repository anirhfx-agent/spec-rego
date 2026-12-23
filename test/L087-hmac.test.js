// L087-hmac: tests. Expected outcomes are OPA v1.23.0's (RFC 2202/4231 vectors included).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

function outcome(query, input) {
  try {
    const rows = JSON.parse(rego({ query, input, strict: true }));
    return rows.map((row) => JSON.stringify(row.bindings.x)).join();
  } catch (e) {
    return `${e.code}: ${e.message}`;
  }
}

function check(cases) {
  for (const [query, expected, input] of cases) assert.equal(outcome(query, input), expected, query);
}

const q = (s) => JSON.stringify(s);

test('macs', () => {
  check([
    ['x := crypto.hmac.md5("foo", "bar")', q('31b6db9e5eb4addb42f1a6ca07367adc')],
    ['x := crypto.hmac.sha1("foo", "bar")', q('85d155c55ed286a300bd1cf124de08d87e914f3a')],
    ['x := crypto.hmac.sha256("foo", "bar")', q('147933218aaabc0b8b10a2b3a5c34684c8d94341bcf10a4736dc7270f7741851')],
    [
      'x := crypto.hmac.sha512("foo", "bar")',
      q('24257d7210582a65c731ec55159c8184cc24c02489453e58587f71f44c23a2d61b4b72154a89d17b2d49448a8452ea066f4fc56a2bcead45c088572ffccdb3d8'),
    ],
    ['x := crypto.hmac.md5("", "")', q('74e6f7298a9c2d168935f58c001bad88')],
    ['x := crypto.hmac.sha256("", "")', q('b613679a0814d9ec772f95d778c35fc5ff1697c493715653c6c712144292c5ad')],
    [
      'x := crypto.hmac.sha512("", "")',
      q('b936cee86c9f87aa5d3c6f2e84cb5a4239a5fe50480a6ec66b70ab5b1f4ac6730c6c515421b327ec1d69402e53dfb49ad7381eb067b338fd7b0cb22247225d47'),
    ],
    // RFC 4231 case 2; a key longer than the block (131 two-byte runes, hashed first).
    ['x := crypto.hmac.sha256("what do ya want for nothing?", "Jefe")', q('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843')],
    [
      `x := crypto.hmac.sha512("Test Using Larger Than Block-Size Key - Hash Key First", ${q('\u00aa'.repeat(131))})`,
      q('a20c3d64b9fe607ad8cbc30dc43ad0126a1a41615ef9da44d6b3a5fc215fa738bc30c2f69b7ff44e810d18d650c1e43053a3dd8607cc4089375b434fccba2be8'),
    ],
    // Keys at and past each block size.
    ['x := crypto.hmac.sha256("m", input)', q('3b7a8d453e76edb519238a515105a57508d0f169f480ebeee120a9e7803289fa'), q('k'.repeat(64))],
    ['x := crypto.hmac.sha256("m", input)', q('c2d7d4c2256ddb097409ec0c67e1d58fa1a007fc6932cac0d892a525d08af7cc'), q('k'.repeat(65))],
    [
      'x := crypto.hmac.sha512("m", input)',
      q('9592ecd80ce4ede3e27656eda4ba50730bb9f3220571039ccd3970f290c3aed45ae9ec0522d64471f8628a1a57e686d758a1881724e54a67a9f8868d425caa02'),
      q('k'.repeat(128)),
    ],
    [
      'x := crypto.hmac.sha512("m", input)',
      q('1a960aeb80731a01e1b88da7d4379138aed9e5778f86ca8d9b1fce9d1f5dea33ac12e8ff60126388cbbd55eae65f426e0aa2a3bbda1a5fc589f61c00a21fbc98'),
      q('k'.repeat(129)),
    ],
  ]);
});

test('equal', () => {
  check([
    ['x := crypto.hmac.equal("31b6db9e5eb4addb42f1a6ca07367adc", "31b6db9e5eb4addb42f1a6ca07367adc")', 'true'],
    ['x := crypto.hmac.equal("31B6DB9E5EB4ADDB42F1A6CA07367ADC", "31b6db9e5eb4addb42f1a6ca07367adc")', 'true'],
    ['x := crypto.hmac.equal("", "")', 'true'],
    ['x := crypto.hmac.equal("31b6", "31b7")', 'false'],
    ['x := crypto.hmac.equal("31b6", "31b6db")', 'false'],
    ['x := crypto.hmac.equal("zz", "zz")', "eval_builtin_error: crypto.hmac.equal: encoding/hex: invalid byte: U+007A 'z'"],
    ['x := crypto.hmac.equal("31b", "31b")', 'eval_builtin_error: crypto.hmac.equal: encoding/hex: odd length hex string'],
  ]);
});

test('refusals', () => {
  check([
    ['x := crypto.hmac.sha256(input, "bar")', 'eval_type_error: crypto.hmac.sha256: operand 1 must be string but got number', '1'],
    ['x := crypto.hmac.sha256("foo", input)', 'eval_type_error: crypto.hmac.sha256: operand 2 must be string but got number', '1'],
    ['x := crypto.hmac.equal(input, "31b6")', 'eval_type_error: crypto.hmac.equal: operand 1 must be string but got number', '1'],
  ]);
});
