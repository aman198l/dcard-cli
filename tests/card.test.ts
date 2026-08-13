import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCard } from '../src/card.ts';
import type { DatasetProfile } from '../src/stats.ts';

const profile: DatasetProfile = {
  rows: 3,
  parseErrors: 1,
  labelField: 'label',
  labels: { yes: 2, no: 1 },
  fields: [
    { name: 'text', present: 3, types: { string: 3 }, distinct: 3, examples: ['a', 'b'] },
    { name: 'label', present: 3, types: { string: 3 }, distinct: 2, examples: ['yes', 'no'] }
  ]
};

test('render card includes summary and field rows', () => {
  const card = renderCard(profile, { name: 'sample', generatedAt: '2024-01-01' });
  assert.ok(card.includes('# Dataset Card: sample'));
  assert.ok(card.includes('Records: 3'));
  assert.ok(card.includes('| text | 3 | 0 |'));
  assert.ok(card.includes('| yes | 2 |'));
});

test('render card includes schema metadata', () => {
  const card = renderCard(profile, {
    name: 'sample',
    generatedAt: '2024-01-01',
    schema: { title: 'Reviews', description: 'Short reviews', source: 'schema' }
  });
  assert.ok(card.includes('Title: Reviews'));
  assert.ok(card.includes('Description: Short reviews'));
});
