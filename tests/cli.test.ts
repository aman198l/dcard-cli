import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs, assertHttpUrl } from '../src/cli.ts';

test('parse args reads output and label', () => {
  const options = parseArgs(['data.jsonl', '--out', 'card.md', '--label', 'target']);
  assert.equal(options.data, 'data.jsonl');
  assert.equal(options.out, 'card.md');
  assert.equal(options.label, 'target');
});

test('unknown flags are rejected', () => {
  assert.throws(() => parseArgs(['--nope']), /unknown option/);
});

test('schema url must use http', () => {
  assert.throws(() => assertHttpUrl('mailto:dataset'), /http/);
});
