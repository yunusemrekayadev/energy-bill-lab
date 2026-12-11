import assert from 'node:assert/strict';
import { test } from 'node:test';
import { availableMonths, bandAt, isReading, isZone, localTime, monthRange } from '../src/domain/usage.ts';
import { calculate } from '../src/domain/tariffs.ts';
import { sampleReadings } from '../src/data/sample.ts';

const reading = (time: string, wattHours: number) => ({ start: Date.parse(time), wattHours });

test('locates every boundary hour and groups an instant using the selected billing zone', () => {
  assert.deepEqual([0, 5, 6, 16, 17, 20, 21, 22, 23].map(bandAt),
    ['offPeak', 'offPeak', 'standard', 'standard', 'peak', 'peak', 'standard', 'offPeak', 'offPeak']);
  const rows = [reading('2026-05-31T22:00:00Z', 1500), reading('2026-06-01T05:00:00Z', 1200)];
  assert.deepEqual(localTime(rows[0].start, 'Europe/Istanbul'), { month: '2026-06', day: 1, hour: 1 });
  assert.deepEqual(availableMonths(rows, 'Europe/Istanbul'), ['2026-06']);
  assert.deepEqual(availableMonths(rows, 'UTC'), ['2026-06', '2026-05']);
  assert.equal(isZone('Europe/Istanbul'), true);
  assert.equal(isZone('Asia/Kolkata'), false);
});

test('counts daylight-saving coverage and rejects invalid billing periods', () => {
  assert.equal(monthRange('2026-03', 'Europe/London').hours, 743);
  assert.equal(monthRange('2026-10', 'Europe/London').hours, 745);
  assert.equal(monthRange('2026-11', 'America/New_York').hours, 721);
  assert.equal(monthRange('2028-02', 'UTC').hours, 696);
  assert.equal(monthRange('2026-06', 'Europe/Istanbul').first, Date.parse('2026-05-31T21:00:00Z'));
  assert.throws(() => monthRange('2026-13', 'UTC'), /Invalid month/);
});

test('calculates flat, time-of-use, and tiered totals with integer-based rounding', () => {
  const report = calculate([
    reading('2026-06-01T04:00:00Z', 100_000),
    reading('2026-06-01T14:00:00Z', 125_000),
    reading('2026-06-01T19:00:00Z', 500),
    reading('2026-05-31T20:00:00Z', 250_000),
    reading('2026-06-30T21:00:00Z', 250_000),
  ], '2026-06', 'Europe/Istanbul');
  assert.equal(report.wattHours, 225_500);
  assert.deepEqual(report.usageByBand, { offPeak: 500, standard: 100_000, peak: 125_000 });
  assert.deepEqual(report.costs.map(({ id, totalCents }) => [id, totalCents]),
    [['tiered', 68183], ['flat', 76433], ['time', 95066]]);
  assert.equal(report.spreadCents, 26883);
  assert.equal(report.recordedHours, 3);
  assert.equal(report.expectedHours, 720);
  assert.deepEqual(report.days[0], { day: 1, peakWh: 125_000, recordedHours: 3, wattHours: 225_500 });
  assert.equal(report.days[1].recordedHours, 0);
});

test('resets tiers each local month and distinguishes measured zero from missing data', () => {
  const readings = [
    reading('2026-06-30T19:00:00Z', 200_000),
    reading('2026-07-01T00:00:00Z', 100_000),
    reading('2026-08-01T00:00:00Z', 0),
  ];
  assert.equal(calculate(readings, '2026-07', 'UTC').costs.find(({ id }) => id === 'tiered')?.energyCents, 26500);
  assert.equal(calculate(readings, '2026-08', 'UTC').costs.find(({ id }) => id === 'flat')?.totalCents, 5400);
  assert.deepEqual(calculate(readings, '2026-09', 'UTC').costs, []);
  assert.equal(isReading(null), false);
  assert.equal(isReading(reading('2026-01-01T00:30:00Z', 10)), false);
  assert.equal(isReading(reading('2026-01-01T01:00:00Z', -10)), false);
  assert.equal(isReading(readings[0]), true);
});

test('generates a complete default month with stable and reproducible totals', () => {
  const first = sampleReadings();
  const second = sampleReadings();
  assert.deepEqual(first, second);
  assert.equal(first.length, 720);
  const report = calculate(first, '2026-06', 'Europe/Istanbul');
  assert.equal(report.wattHours, 220053);
  assert.equal(report.recordedHours, report.expectedHours);
  assert.equal(report.costs[0].totalCents, 65922);
});
