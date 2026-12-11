import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportCsv, importCsv } from '../src/domain/csv.ts';
import { hourMs, maxFileSize, maxRows } from '../src/domain/usage.ts';

test('reads quoted fields, UTF-8 BOM, semicolon delimiters and Turkish decimal commas', () => {
  const csv = '\uFEFF"timestamp";"kwh"\r\n"2026-06-01T01:00:00+03:00";"0,125"\r\n\r\n"2026-06-01T00:00Z";"2,5"\r\n';
  const result = importCsv(csv);
  assert.deepEqual(result, { ok: true, readings: [
    { start: Date.parse('2026-05-31T22:00:00Z'), wattHours: 125 },
    { start: Date.parse('2026-06-01T00:00:00Z'), wattHours: 2500 },
  ] });
  if (result.ok) assert.deepEqual(importCsv(exportCsv(result.readings)), result);
});

test('detects duplicates in UTC while retaining both offsets during a DST fall-back', () => {
  const repeated = 'timestamp,kwh\n2026-11-01T01:00:00-04:00,1.25\n2026-11-01T01:00:00-05:00,2.1';
  const result = importCsv(repeated);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.readings[1].start - result.readings[0].start, hourMs);
  assert.deepEqual(importCsv(repeated + '\n2026-11-01T06:00:00Z,0'), { ok: false, issue: 'duplicate', row: 4 });
});

test('returns a precise error for malformed rows, dates, quantities and headers', () => {
  for (const [row, issue] of [
    ['2026-11-01T02:00:00,1', 'timestamp'], ['2026-02-30T02:00:00Z,1', 'timestamp'],
    ['2026-06-01T24:00:00Z,1', 'timestamp'], ['2026-06-01T00:00:00+14:30,1', 'timestamp'],
    ['2026-06-01T00:00:00+00:30,1', 'timestamp'], ['2026-06-01T00:00:00Z,-1', 'energy'],
    ['2026-06-01T00:00:00Z,251', 'energy'], ['2026-06-01T00:00:00Z,0.0001', 'energy'],
    ['2026-06-01T00:00:00Z,"1', 'column-count'], ['2026-06-01T00:00:00Z,"1"x', 'column-count'],
    ['2026-06-01T00:00:00Z,""x"1"', 'column-count'], ['2026-06-01T00:00:00Z,1,2', 'column-count'],
    ['2026-06-01T00:00:00Z,"1""2"', 'energy'],
  ]) assert.deepEqual(importCsv('timestamp,kwh\n\n' + row), { ok: false, issue, row: 3 });
  assert.deepEqual(importCsv('date,kwh\n'), { ok: false, issue: 'header', row: 1 });
  assert.deepEqual(importCsv('  \n'), { ok: false, issue: 'empty' });
  assert.deepEqual(importCsv('timestamp,kwh\n'), { ok: false, issue: 'empty' });
  assert.deepEqual(importCsv('x'.repeat(maxFileSize + 1)), { ok: false, issue: 'file-size' });
});

test('bounds large imports by their hourly record count', () => {
  const first = Date.UTC(2026, 0, 1);
  const readings = Array.from({ length: maxRows + 1 }, (_, index) => ({ start: first + index * hourMs, wattHours: 1 }));
  assert.deepEqual(importCsv(exportCsv(readings)), { ok: false, issue: 'row-limit', row: maxRows + 2 });
});
