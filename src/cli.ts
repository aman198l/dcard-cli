import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { parseJsonl, profileDataset } from './stats.ts';
import { renderCard, type SchemaMeta } from './card.ts';

export interface CliOptions {
  data: string;
  out: string;
  label?: string;
  schema?: string;
  help: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { data: '', out: 'CARD.md', help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out') {
      options.out = argv[++i] ?? '';
    } else if (arg === '--label') {
      options.label = argv[++i];
    } else if (arg === '--schema') {
      options.schema = argv[++i];
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (!arg.startsWith('-') && !options.data) {
      options.data = arg;
    } else {
      throw new Error(`unknown option: ${arg}`);
    }
  }
  return options;
}

export function assertHttpUrl(raw: string): URL {
  const url = new URL(raw);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('schema URL must use http or https');
  return url;
}

export async function fetchSchemaMeta(raw: string): Promise<SchemaMeta> {
  const url = assertHttpUrl(raw);
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`schema request failed: ${response.status}`);
  const value: unknown = await response.json();
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('schema must be a JSON object');
  const record = value as Record<string, unknown>;
  return {
    title: typeof record.title === 'string' ? record.title : undefined,
    description: typeof record.description === 'string' ? record.description : undefined,
    source: url.toString()
  };
}

function usage(): string {
  return [
    'Usage: dcard <data.jsonl> [options]',
    '',
    'Options:',
    '  --out <path>      output Markdown path (default CARD.md)',
    '  --label <field>   label field override',
    '  --schema <url>    fetch JSON Schema title/description',
    '  -h, --help        show this help'
  ].join(String.fromCharCode(10));
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      process.stdout.write(`${usage()}\n`);
      return 0;
    }
    if (!options.data) throw new Error('missing JSONL path');
    const text = await readFile(options.data, 'utf8');
    const parsed = parseJsonl(text);
    const profile = profileDataset(parsed.rows, parsed.errors, options.label);
    const schema = options.schema ? await fetchSchemaMeta(options.schema) : undefined;
    const name = basename(options.data).replace(/\.jsonl?$/i, '') || 'dataset';
    const card = renderCard(profile, { name, schema });
    await writeFile(options.out, card, 'utf8');
    process.stdout.write(`wrote ${options.out} for ${profile.rows} records\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`dcard: ${message}\n`);
    return 2;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const code = await main();
  process.exitCode = code;
}
