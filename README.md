# dcard-cli

dcard-cli produces a Markdown dataset card from JSONL records. It reports row counts, field presence, inferred JSON types, distinct value counts, parse errors, and label distributions. A JSON Schema URL can supply title and description metadata through the fetch API.

## Quick start

```sh
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Optional schema metadata:

```sh
node --experimental-strip-types src/cli.ts data.jsonl --schema <schema-url> --out CARD.md
```

## Flags

| Flag | Default | Purpose |
| --- | --- | --- |
| `--out <path>` | `CARD.md` | Markdown destination. |
| `--label <field>` | auto-detect | Override label field detection. |
| `--schema <url>` | none | Fetch JSON Schema title and description. |
| `-h`, `--help` | none | Print usage. |

Label detection checks `label`, `labels`, `class`, `category`, and `target`.

## Input

Each non-empty line must be a JSON object:

```json
{"text":"short review","label":"positive"}
{"text":"slow response","label":"negative"}
{"text":"works as expected","label":"positive"}
```

## Output

The card contains summary counts, a field profile table, label counts, and a method note. Example field row:

```markdown
| Field | Present | Missing | Types | Distinct | Examples |
| --- | ---: | ---: | --- | ---: | --- |
| label | 3 | 0 | string (3) | 2 | "positive"<br>"negative" |
```

Absent keys count as missing; explicit `null` values are typed as `null`.

## Exit codes

- `0`: card written.
- `2`: invalid arguments, unreadable input, or failed schema request.

## Tests

```sh
npm test
```

The suite uses Node's built-in test runner and covers JSONL parsing, missing-field statistics, label counts, and card rendering.
