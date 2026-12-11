import { hourMs, type Reading } from '../domain/usage.ts';

const monthStart = Date.parse('2026-06-01T00:00:00+03:00');

export function sampleReadings(): Reading[] {
  return Array.from({ length: 30 * 24 }, (_, index) => {
    const day = Math.floor(index / 24);
    const hour = index % 24;
    const weekend = day % 7 >= 5;
    const base = hour < 6 || hour >= 23 ? 135 : hour >= 17 && hour < 21 ? 610 : hour >= 7 && hour <= 9 ? 390 : 253;
    const variation = 1 + .20 * Math.sin(day * .87) + .18 * Math.cos(day * 1.6 + .43);
    const noise = (index * 43 % 59) - 29;
    return { start: monthStart + index * hourMs, wattHours: Math.round(base * variation * (weekend ? 1.16 : 1) + noise) };
  });
}
