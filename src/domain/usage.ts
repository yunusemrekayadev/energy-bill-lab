export type Reading = { start: number; wattHours: number };
export const hourMs = 3_600_000;
export const maxRows = 8_784;
export const maxFileSize = 2 * 1024 * 1024;
export const maxWh = 250_000;
export const zones = ['Europe/Istanbul', 'UTC', 'Europe/London', 'America/New_York'] as const;
export type Zone = typeof zones[number];
export const defaultZone: Zone = 'Europe/Istanbul';
export const bands = ['offPeak', 'standard', 'peak'] as const;
export type Band = typeof bands[number];

const formatters = Object.fromEntries(zones.map((zone) => [zone, new Intl.DateTimeFormat('en-US', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
})])) as Record<Zone, Intl.DateTimeFormat>;

export function isZone(value: unknown): value is Zone {
  return zones.some((zone) => zone === value);
}

export function localTime(start: number, zone: Zone) {
  const fields = Object.fromEntries(formatters[zone].formatToParts(start).map(({ type, value }) => [type, value]));
  return { month: fields.year + '-' + fields.month, day: Number(fields.day), hour: Number(fields.hour) };
}

export function monthRange(month: string, zone: Zone) {
  const [year, number] = month.split('-').map(Number);
  if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(month) || year < 1999 || year > 2101) throw new Error('Invalid month');
  function startOfMonth(index: number) {
    const midnight = Date.UTC(year, index - 1, 1);
    const target = new Date(midnight).toISOString().slice(0, 7);
    for (let offset = -24; offset <= 24; offset += 1) {
      const candidate = midnight + offset * hourMs;
      if (localTime(candidate, zone).month === target) return candidate;
    }
    throw new Error('Could not resolve month');
  }
  const first = startOfMonth(number);
  const last = startOfMonth(number + 1);
  return { first, last, hours: (last - first) / hourMs, days: new Date(Date.UTC(year, number, 0)).getUTCDate() };
}

export function availableMonths(readings: readonly Reading[], zone: Zone) {
  return [...new Set(readings.map(({ start }) => localTime(start, zone).month))].sort().reverse();
}

export function bandAt(hour: number): Band {
  if (hour >= 22 || hour < 6) return 'offPeak';
  return hour >= 17 && hour < 21 ? 'peak' : 'standard';
}

export function isReading(value: unknown): value is Reading {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Partial<Reading>;
  return typeof row.start === 'number' && Number.isInteger(row.start) && row.start % hourMs === 0 &&
    row.start >= Date.UTC(1999, 11, 31) && row.start < Date.UTC(2101, 0, 2) &&
    typeof row.wattHours === 'number' && Number.isInteger(row.wattHours) && row.wattHours >= 0 && row.wattHours <= maxWh;
}
