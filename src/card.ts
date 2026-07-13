import type { DatasetProfile, FieldStat } from './stats.ts';

export interface SchemaMeta {
  title?: string;
  description?: string;
  source: string;
}

const NL = String.fromCharCode(10);

function escapeCell(text: string): string {
  return text.replace(/\|/g, '\\|');
}

function typeSummary(types: Record<string, number>): string {
  return Object.entries(types)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => `${name} (${count})`)
    .join(', ') || 'none';
}

function fieldRows(fields: FieldStat[], rows: number): string {
  const lines = ['| Field | Present | Missing | Types | Distinct | Examples |', '| --- | ---: | ---: | --- | ---: | --- |'];
  for (const field of fields) {
    const missing = rows - field.present;
    const examples = field.examples.map(escapeCell).join('<br>') || '';
    lines.push(`| ${escapeCell(field.name)} | ${field.present} | ${missing} | ${typeSummary(field.types)} | ${field.distinct} | ${examples} |`);
  }
  return lines.join(NL);
}

function labelRows(labels: Record<string, number>): string {
  const entries = Object.entries(labels).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!entries.length) return '_No label field detected._';
  const lines = ['| Label | Count |', '| --- | ---: |'];
  for (const [label, count] of entries) lines.push(`| ${escapeCell(label)} | ${count} |`);
  return lines.join(NL);
}

export function renderCard(profile: DatasetProfile, options: { name: string; schema?: SchemaMeta; generatedAt?: string }): string {
  const generated = options.generatedAt ?? new Date().toISOString().slice(0, 10);
  const sections = [
    `# Dataset Card: ${options.name}`,
    '',
    `Generated ${generated} from ${profile.rows} JSONL records (${profile.parseErrors} parse errors).`,
    '',
    '## Summary',
    '',
    `- Records: ${profile.rows}`,
    `- Fields: ${profile.fields.length}`,
    `- Label field: ${profile.labelField ?? 'none'}`,
    `- Label values: ${Object.keys(profile.labels).length}`,
    ''
  ];
  if (options.schema) {
    sections.push('## Schema', '');
    if (options.schema.title) sections.push(`- Title: ${options.schema.title}`);
    if (options.schema.description) sections.push(`- Description: ${options.schema.description}`);
    sections.push(`- Source: ${options.schema.source}`, '');
  }
  sections.push('## Field Profile', '', fieldRows(profile.fields, profile.rows), '', '## Label Distribution', '', labelRows(profile.labels), '', '## Method', '', 'Field presence is counted per record. Missing values are absent keys only; explicit nulls are typed as null. Distinct counts use a stable JSON encoding.', '');
  return sections.join(NL);
}
