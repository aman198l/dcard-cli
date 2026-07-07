export type JsonValue = string | number | boolean | null | JsonObject | JsonValue[];
export interface JsonObject { [key: string]: JsonValue; }

export interface FieldStat {
  name: string;
  present: number;
  types: Record<string, number>;
  distinct: number;
  examples: string[];
}

export interface DatasetProfile {
  rows: number;
  fields: FieldStat[];
  labels: Record<string, number>;
  labelField: string | null;
  parseErrors: number;
}

export function parseJsonl(text: string): { rows: JsonObject[]; errors: number } {
  const rows: JsonObject[] = [];
  let errors = 0;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const value: unknown = JSON.parse(trimmed);
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        rows.push(value as JsonObject);
      } else {
        errors += 1;
      }
    } catch {
      errors += 1;
    }
  }
  return { rows, errors };
}

function valueType(value: JsonValue): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function stable(value: JsonValue): string {
  if (typeof value === 'string') return JSON.stringify(value);
  return JSON.stringify(value) ?? String(value);
}

export function summarizeField(name: string, rows: JsonObject[]): FieldStat {
  const types: Record<string, number> = {};
  const distinct = new Set<string>();
  const examples: string[] = [];
  let present = 0;
  for (const row of rows) {
    if (!(name in row)) continue;
    present += 1;
    const value = row[name];
    const type = valueType(value);
    types[type] = (types[type] ?? 0) + 1;
    const token = stable(value);
    if (!distinct.has(token)) {
      distinct.add(token);
      if (examples.length < 3) examples.push(token);
    }
  }
  return { name, present, types, distinct: distinct.size, examples };
}

const LABEL_CANDIDATES = ['label', 'labels', 'class', 'category', 'target'];

export function detectLabelField(fields: string[], requested?: string): string | null {
  if (requested) return fields.includes(requested) ? requested : null;
  for (const candidate of LABEL_CANDIDATES) {
    if (fields.includes(candidate)) return candidate;
  }
  return null;
}

export function countLabels(rows: JsonObject[], field: string | null): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!field) return counts;
  for (const row of rows) {
    const value = row[field];
    if (value === undefined || value === null) continue;
    const key = typeof value === 'string' ? value : stable(value);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function profileDataset(rows: JsonObject[], parseErrors = 0, requestedLabel?: string): DatasetProfile {
  const names = new Set<string>();
  for (const row of rows) for (const key of Object.keys(row)) names.add(key);
  const fields = [...names].sort().map((name) => summarizeField(name, rows));
  const labelField = detectLabelField(fields.map((field) => field.name), requestedLabel);
  const labels = countLabels(rows, labelField);
  return { rows: rows.length, fields, labels, labelField, parseErrors };
}
