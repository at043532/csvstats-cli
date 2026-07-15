export type CsvTable = {
  header: string[];
  rows: string[][];
};

export function parseCsv(text: string, delimiter = ','): string[][] {
  if (delimiter.length !== 1) {
    throw new Error('delimiter must be one character');
  }
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new Error('unterminated quoted field');
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function parseTable(text: string, delimiter = ','): CsvTable {
  const rows = parseCsv(text, delimiter);
  if (rows.length === 0) {
    return { header: [], rows: [] };
  }
  const header = rows[0].map((name, index) => name.trim() || `column_${index + 1}`);
  const width = header.length;
  const body = rows
    .slice(1)
    .filter((cells) => cells.some((cell) => cell.trim() !== ''))
    .map((cells) => Array.from({ length: width }, (_, index) => cells[index] ?? ''));
  return { header, rows: body };
}
