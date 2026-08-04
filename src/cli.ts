import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { parseTable } from './csv.ts';
import { computeStats, formatReport, type TableStats } from './stats.ts';

export interface CliOptions {
  input: string | null;
  url: string | null;
  delimiter: string;
  json: boolean;
  help: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    input: null,
    url: null,
    delimiter: ',',
    json: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--delimiter' || arg === '-d') {
      const value = argv[index + 1];
      if (!value || value.length !== 1) {
        throw new Error('--delimiter requires one character');
      }
      options.delimiter = value;
      index += 1;
    } else if (arg === '--url') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--url requires a value');
      }
      options.url = value;
      index += 1;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (options.input) {
      throw new Error('only one input file is supported');
    } else {
      options.input = arg;
    }
  }

  return options;
}

export function usage(): string {
  return [
    'usage: csvstats <file> [--delimiter <char>] [--json]',
    '       csvstats --url <https-url> [--delimiter <char>] [--json]',
    '',
    'Print row/column counts, null counts, and min/max values for a CSV file.',
  ].join('\n');
}

async function loadText(options: CliOptions): Promise<string> {
  if (options.url) {
    const response = await fetch(options.url);
    if (!response.ok) {
      throw new Error(`request failed with ${response.status}`);
    }
    return response.text();
  }
  if (!options.input) {
    throw new Error('missing input file');
  }
  return readFileSync(options.input, 'utf8');
}

function printJson(stats: TableStats): void {
  process.stdout.write(`${JSON.stringify(stats, null, 2)}\n`);
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n\n${usage()}\n`);
    return 2;
  }

  if (options.help) {
    process.stdout.write(`${usage()}\n`);
    return 0;
  }

  if (Boolean(options.input) === Boolean(options.url)) {
    process.stderr.write(`provide exactly one file or --url\n\n${usage()}\n`);
    return 2;
  }

  try {
    const text = await loadText(options);
    const stats = computeStats(parseTable(text, options.delimiter));
    if (options.json) {
      printJson(stats);
    } else {
      process.stdout.write(`${formatReport(stats)}\n`);
    }
    return 0;
  } catch (error) {
    process.stderr.write(`csvstats: ${(error as Error).message}\n`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
