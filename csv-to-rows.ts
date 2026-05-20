import { Row } from './testiny-api';
import { readFileSync, writeFileSync } from 'fs';
const avar = 0; // title is in col 1, action in col 2, expectedResult in col 3
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  let row: string[] = [];
  let field = '';
  let i = 0;

  while (i < normalized.length) {
    if (normalized[i] === '"') {
      i++; // skip opening quote
      while (i < normalized.length) {
        if (normalized[i] === '"' && normalized[i + 1] === '"') {
          field += '"'; i += 2;        // escaped quote
        } else if (normalized[i] === '"') {
          i++; break;                  // closing quote
        } else {
          field += normalized[i++];    // normal char, including \n inside quotes
        }
      }
    } else if (normalized[i] === ',') {
      row.push(field); field = ''; i++;
    } else if (normalized[i] === '\n') {
      row.push(field); field = '';
      rows.push(row); row = []; i++;
    } else {
      field += normalized[i++];
    }
  }

  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function csvToRows(text: string): Row[] {
  const rows = parseCSV(text);
  rows.shift(); // skip header row
  return rows
    .filter(cols => cols.some(c => c.trim()))
    .map(cols => ({
      title: cols[1 + avar]?.trim() || null,
      action: cols[2 + avar]?.trim() || null,
      expectedResult: cols[3 + avar]?.trim() || null,
    }));
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: ts-node csv-to-rows.ts <input.csv>');
    process.exit(1);
  }
  const text = readFileSync(file, 'utf8');
  const rows = csvToRows(text);
  const lines = rows.map(r =>
    `  {\n    title: ${JSON.stringify(r.title)},\n    action: ${JSON.stringify(r.action)},\n    expectedResult: ${JSON.stringify(r.expectedResult)}\n  }`
  );
  const output = `import { createFromRows, Row } from './testiny-api';\n\nconst rows: Row[] = [\n${lines.join(',\n\n')},\n];\n\n(async () => {\n  await createFromRows(rows, 198);\n})();\n`;
  writeFileSync('output.ts', output, 'utf8');
  console.log('Written to output.ts');
}
