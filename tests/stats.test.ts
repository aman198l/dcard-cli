import test from 'node:test';
import assert from 'node:assert/strict';
import { parseJsonl, profileDataset } from '../src/stats.ts';

test('parse jsonl keeps object rows', () => {
  const line = JSON.stringify({ a: 1 });
  const parsed = parseJsonl(line + '\n\n[1,2]\nnot json\n');
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.errors, 2);
});

test('profile counts missing values and labels', () => {
  const rows = [
    { text: 'a', label: 'yes' },
    { text: 'b' },
    { text: 'c', label: 'no' }
  ];
  const profile = profileDataset(rows);
  assert.equal(profile.rows, 3);
  assert.equal(profile.labelField, 'label');
  assert.equal(profile.labels.yes, 1);
  assert.equal(profile.labels.no, 1);
  const text = profile.fields.find((field) => field.name === 'text');
  assert.ok(text);
  assert.equal(text.present, 3);
  const label = profile.fields.find((field) => field.name === 'label');
  assert.ok(label);
  assert.equal(label.present, 2);
});

test('requested label field wins', () => {
  const rows = [{ label: 'x', target: 'y' }];
  const profile = profileDataset(rows, 0, 'target');
  assert.equal(profile.labelField, 'target');
  assert.equal(profile.labels.y, 1);
});
