import test from 'node:test';
import assert from 'node:assert/strict';

import { parseCsv, parseTable } from '../src/csv.ts';
import { computeStats, formatReport } from '../src/stats.ts';
import { parseArgs, usage } from '../src/cli.ts';

test('parseCsv handles quoted fields', () => {
  const text = ['name,note', 'Ada,"hello, world"', 'Ben,"said ""hi"""', ''].join('\n');
  const rows = parseCsv(text);
  assert.deepEqual(rows, [
    ['name', 'note'],
    ['Ada', 'hello, world'],
    ['Ben', 'said "hi"'],
  ]);
});

test('parseCsv accepts crlf line endings', () => {
  const rows = parseCsv('a,b\r\n1,2\r\n');
  assert.deepEqual(rows, [['a', 'b'], ['1', '2']]);
});

test('parseTable pads short rows and skips blank lines', () => {
  const table = parseTable(['name,score,team', 'Ada,91', '', 'Ben,78,red', ''].join('\n'));
  assert.deepEqual(table.header, ['name', 'score', 'team']);
  assert.deepEqual(table.rows, [['Ada', '91', ''], ['Ben', '78', 'red']]);
});

test('empty input produces zero rows and columns', () => {
  const stats = computeStats(parseTable(''));
  assert.equal(stats.rowCount, 0);
  assert.equal(stats.columnCount, 0);
  assert.deepEqual(stats.columns, []);
});

test('computeStats reports numeric ranges and null counts', () => {
  const table = parseTable(['name,score,team', 'Ada,91,red', 'Ben,,blue', 'Cy,78,red', ''].join('\n'));
  const stats = computeStats(table);
  assert.equal(stats.rowCount, 3);
  assert.equal(stats.columnCount, 3);
  const score = stats.columns.find((column) => column.name === 'score');
  assert.ok(score);
  assert.equal(score.numeric, true);
  assert.equal(score.nullCount, 1);
  assert.equal(score.min, 78);
  assert.equal(score.max, 91);
});

test('computeStats falls back to text ranges', () => {
  const table = parseTable(['team', 'red', 'blue', 'red', ''].join('\n'));
  const stats = computeStats(table);
  assert.equal(stats.columns[0].numeric, false);
  assert.equal(stats.columns[0].min, 'blue');
  assert.equal(stats.columns[0].max, 'red');
});

test('formatReport prints a table', () => {
  const stats = computeStats(parseTable(['name,score', 'Ada,91', ''].join('\n')));
  const report = formatReport(stats);
  assert.match(report, /rows: 1/);
  assert.match(report, /columns: 2/);
  assert.match(report, /score\tnumber\t0\t91\t91/);
});

test('parseArgs reads flags', () => {
  const options = parseArgs(['--url', 'https://host.test/data.csv', '--delimiter', ';', '--json']);
  assert.equal(options.url, 'https://host.test/data.csv');
  assert.equal(options.delimiter, ';');
  assert.equal(options.json, true);
});

test('parseArgs rejects unknown options', () => {
  assert.throws(() => parseArgs(['--wat']), /unknown option/);
});

test('usage mentions file and url input', () => {
  assert.match(usage(), /<file>/);
  assert.match(usage(), /--url/);
});
