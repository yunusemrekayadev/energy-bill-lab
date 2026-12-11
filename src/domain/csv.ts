import { hourMs, maxFileSize, maxRows, maxWh, type Reading } from './usage.ts';

export type CsvIssue = 'file-size' | 'header' | 'column-count' | 'timestamp' | 'energy' | 'duplicate' | 'row-limit' | 'empty';
export type CsvResult = { ok: true; readings: Reading[] } | { ok: false; issue: CsvIssue; row?: number };

function cells(line: string, separator: string): string[] | null {
  const values: string[] = [];
  let value = '';
  let quote = false;
  let closed = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (quote) {
      if (character === '"') {
        if (line[index + 1] === '"') { value += '"'; index += 1; }
        else { quote = false; closed = true; }
      } else value += character;
    } else if (character === separator) {
      values.push(value.trim());
      value = '';
      closed = false;
    } else if (character === '"') {
      if (value.trim() || closed) return null;
      value = '';
      quote = true;
    } else {
      if (closed && character.trim()) return null;
      value += character;
    }
  }
  if (quote) return null;
  values.push(value.trim());
  return values;
}

function timestamp(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):00(?::00)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const date = new Date(Date.UTC(year, Number(match[2]) - 1, Number(match[3])));
  if (year < 2000 || year > 2100 || date.toISOString().slice(0, 10) !== value.slice(0, 10) || Number(match[4]) > 23) return null;
  if (match[5] !== 'Z') {
    const hours = Number(match[5].slice(1, 3));
    const minutes = Number(match[5].slice(4));
    if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return null;
  }
  const start = Date.parse(value);
  return Number.isFinite(start) && start % hourMs === 0 ? start : null;
}

export function importCsv(raw: string): CsvResult {
  if (raw.length > maxFileSize) return { ok: false, issue: 'file-size' };
  const lines = raw.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const headerRow = lines.findIndex((line) => line.trim() !== '');
  if (headerRow < 0) return { ok: false, issue: 'empty' };
  const header = lines[headerRow];
  const separator = header.includes(';') ? ';' : ',';
  const names = cells(header, separator)?.map((name) => name.toLowerCase());
  if (names?.length !== 2 || names[0] !== 'timestamp' || names[1] !== 'kwh') {
    return { ok: false, issue: 'header', row: headerRow + 1 };
  }

  const readings: Reading[] = [];
  const seen = new Set<number>();
  for (let index = headerRow + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;
    const row = index + 1;
    if (readings.length >= maxRows) return { ok: false, issue: 'row-limit', row };
    const columns = cells(line, separator);
    if (columns?.length !== 2) return { ok: false, issue: 'column-count', row };
    const start = timestamp(columns[0]);
    if (start === null) return { ok: false, issue: 'timestamp', row };
    if (seen.has(start)) return { ok: false, issue: 'duplicate', row };
    const amount = separator === ';' ? columns[1].replace(',', '.') : columns[1];
    const wattHours = /^\d+(?:\.\d{1,3})?$/.test(amount) ? Math.round(Number(amount) * 1000) : NaN;
    if (!Number.isFinite(wattHours) || wattHours > maxWh) return { ok: false, issue: 'energy', row };
    seen.add(start);
    readings.push({ start, wattHours });
  }
  return readings.length ? { ok: true, readings: readings.sort((a, b) => a.start - b.start) } :
    { ok: false, issue: 'empty' };
}

export function exportCsv(readings: readonly Reading[]) {
  return 'timestamp,kwh\r\n' + readings.map(({ start, wattHours }) =>
    new Date(start).toISOString().replace('.000Z', 'Z') + ',' + (wattHours / 1000).toFixed(3)).join('\r\n') + '\r\n';
}
