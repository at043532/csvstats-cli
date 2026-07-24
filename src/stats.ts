import type { CsvTable } from './csv.ts';

export type ColumnValue = number | string | null;

export interface ColumnStats {
  name: string;
  nullCount: number;
  numeric: boolean;
  min: ColumnValue;
  max: ColumnValue;
}

export interface TableStats {
  rowCount: number;
  columnCount: number;
  columns: ColumnStats[];
}

const NULL_TOKENS = new Set(['', 'null', 'na', 'n/a', 'none']);

export function isNullValue(value: string): boolean {
  return NULL_TOKENS.has(value.trim().toLowerCase());
}

function toNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function computeStats(table: CsvTable): TableStats {
  const columns = table.header.map((name, index) => {
    const raw = table.rows.map((row) => row[index] ?? '');
    const present = raw.filter((value) => !isNullValue(value));
    const numbers = present.map(toNumber);
    const numeric = present.length > 0 && numbers.every((value) => value !== null);
    let min: ColumnValue = null;
    let max: ColumnValue = null;

    if (numeric) {
      const values = numbers.filter((value): value is number => value !== null);
      min = values.length > 0 ? Math.min(...values) : null;
      max = values.length > 0 ? Math.max(...values) : null;
    } else {
      const values = present.map((value) => value.trim()).sort((a, b) => a.localeCompare(b));
      min = values[0] ?? null;
      max = values[values.length - 1] ?? null;
    }

    return {
      name,
      nullCount: raw.length - present.length,
      numeric,
      min,
      max,
    };
  });

  return {
    rowCount: table.rows.length,
    columnCount: table.header.length,
    columns,
  };
}

export function formatValue(value: ColumnValue): string {
  if (value === null) {
    return '-';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }
  return value;
}

export function formatReport(stats: TableStats): string {
  const lines: string[] = [];
  lines.push(`rows: ${stats.rowCount}`);
  lines.push(`columns: ${stats.columnCount}`);
  lines.push('');
  lines.push('column\ttype\tnulls\tmin\tmax');
  for (const column of stats.columns) {
    lines.push(
      `${column.name}\t${column.numeric ? 'number' : 'text'}\t${column.nullCount}\t${formatValue(column.min)}\t${formatValue(column.max)}`,
    );
  }
  return lines.join('\n');
}
