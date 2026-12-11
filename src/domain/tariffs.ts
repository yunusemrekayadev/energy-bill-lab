import { bandAt, bands, localTime, monthRange, type Band, type Reading, type Zone } from './usage.ts';

export const tariffIds = ['flat', 'time', 'tiered'] as const;
export type TariffId = typeof tariffIds[number];
export const assumptions = {
  flat: { fixed: 5400, rate: 315 },
  time: { fixed: 5600, rates: { offPeak: 182, standard: 295, peak: 479 } },
  tiered: { fixed: 4600, firstRate: 265, nextRate: 415, thresholdWh: 200_000 },
} as const;

export type Daily = { day: number; wattHours: number; peakWh: number; recordedHours: number };
export type Cost = { id: TariffId; totalCents: number; energyCents: number; fixedCents: number };
export type Report = {
  days: Daily[];
  wattHours: number;
  usageByBand: Record<Band, number>;
  recordedHours: number;
  expectedHours: number;
  costs: Cost[];
  spreadCents: number;
};

function cents(milliCents: number, fixed: number, id: TariffId): Cost {
  const energyCents = Math.round(milliCents / 1000);
  return { id, energyCents, fixedCents: fixed, totalCents: energyCents + fixed };
}

export function calculate(readings: readonly Reading[], period: string, zone: Zone): Report {
  const month = monthRange(period, zone);
  const usageByBand = { offPeak: 0, standard: 0, peak: 0 };
  const days: Daily[] = Array.from({ length: month.days }, (_, index) => ({
    day: index + 1, wattHours: 0, peakWh: 0, recordedHours: 0,
  }));
  let wattHours = 0;
  let recordedHours = 0;
  for (const reading of readings) {
    if (reading.start < month.first || reading.start >= month.last) continue;
    const { day, hour } = localTime(reading.start, zone);
    const band = bandAt(hour);
    const daily = days[day - 1];
    daily.wattHours += reading.wattHours;
    if (band === 'peak') daily.peakWh += reading.wattHours;
    daily.recordedHours += 1;
    usageByBand[band] += reading.wattHours;
    wattHours += reading.wattHours;
    recordedHours += 1;
  }
  const { flat, time, tiered } = assumptions;
  const tieredCost = Math.min(tiered.thresholdWh, wattHours) * tiered.firstRate +
    Math.max(0, wattHours - tiered.thresholdWh) * tiered.nextRate;
  const timeCost = bands.reduce((total, band) => total + usageByBand[band] * time.rates[band], 0);
  const costs = recordedHours ? [
    cents(flat.rate * wattHours, flat.fixed, 'flat'),
    cents(timeCost, time.fixed, 'time'),
    cents(tieredCost, tiered.fixed, 'tiered'),
  ].sort((a, b) => a.totalCents - b.totalCents) : [];
  return {
    days, wattHours, usageByBand, recordedHours, expectedHours: month.hours, costs,
    spreadCents: costs.length ? costs[costs.length - 1].totalCents - costs[0].totalCents : 0,
  };
}
