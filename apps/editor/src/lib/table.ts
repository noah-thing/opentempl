// Reads what people paste from a spreadsheet, or a CSV file: tabs, semicolons or commas,
// with quoted cells that may hold the separator, a quote or a line break.
export function parseTable(text: string): string[][] {
  const src = text.replace(/\r\n?/g, '\n');
  const firstLine = src.trimStart().split('\n', 1)[0];
  const sep = src.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"' && !cell.trim()) {
      cell = '';
      quoted = true;
    } else if (ch === sep) endCell();
    else if (ch === '\n') endRow();
    else cell += ch;
  }
  endRow();
  return rows;
}

// "1,200", "1 200", "3,5", "1.200,50", "$12" and "45%" all mean what the person typed.
// Null when it is not a number yet, such as a lone minus sign.
export function parseNumber(input: string): number | null {
  let s = input.replace(/[\s\u00a0'’%$€£]/g, '').replace(/\u2212/g, '-');
  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (/^-?[1-9]\d{0,2}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
