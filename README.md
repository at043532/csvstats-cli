# csvstats-cli

`csvstats` reads a CSV file and prints row and column counts plus per-column null counts and min/max values. Numeric columns are detected when every non-null value parses as a finite number.

## Quick start

```sh
node --experimental-strip-types src/cli.ts table.csv
```

Read a remote CSV by passing a URL:

```sh
node --experimental-strip-types src/cli.ts --url "$CSV_URL"
```

## Flags

| Flag | Default | Description |
| --- | --- | --- |
| `--delimiter`, `-d` | `,` | Single-character field delimiter. |
| `--url` | unset | Read CSV from an HTTP(S) URL instead of a file. |
| `--json` | off | Print machine-readable JSON. |
| `--help`, `-h` | off | Show usage and exit. |

Pass either a file path or `--url`, not both. Empty cells and the tokens `null`, `na`, `n/a`, and `none` count as nulls. The parser handles quoted fields and CRLF input.

## Sample

Input:

```csv
job,minutes,status
backup,12,ok
cleanup,,ok
report,7,failed
```

Output:

```text
rows: 3
columns: 3

column   type    nulls   min      max
job      text    0       backup   report
minutes  number  1       7        12
status   text    0       failed   ok
```

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success. |
| `1` | File, fetch, or parse error. |
| `2` | Usage error. |

## Tests

```sh
npm test
```

The suite uses Node's built-in test runner and covers quoted fields, CRLF input, null counting, numeric ranges, and CLI flag parsing.
