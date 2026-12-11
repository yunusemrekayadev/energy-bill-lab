const paths = {
  bolt: 'm13 2-8 12h6l-1 8 9-12h-6l1-8Z',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',
  download: 'M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4',
  database: 'M4 7c0-2 3.6-3.5 8-3.5s8 1.5 8 3.5-3.6 3.5-8 3.5S4 9 4 7Zm0 0v10c0 2 3.6 3.5 8 3.5s8-1.5 8-3.5V7M4 12c0 2 3.6 3.5 8 3.5s8-1.5 8-3.5',
  calendar: 'M4 6h16v14H4V6Zm0 4h16M8 4v4m8-4v4',
  clock: 'M12 7v5l3 2',
  chevron: 'm6 9 6 6 6-6',
  equal: 'M5 8h14M5 16h14',
  layers: 'm3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5',
  coins: 'M5 7h14M5 17h14m-4-4 4 4-4 4M9 3 5 7l4 4',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  bars: 'M3 20h18M6 16V9m6 7V5m6 11v-5',
  info: 'M12 11v5m0-8h.01',
  check: 'm5 12 4 4L19 6',
  table: 'M4 5h16v14H4V5Zm0 5h16M10 5v14',
  sun: 'M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20.5 14.1A8.5 8.5 0 1 1 9.9 3.5a6.6 6.6 0 0 0 10.6 10.6Z',
} as const;

export type IconName = keyof typeof paths;
export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    {(name === 'clock' || name === 'info') && <circle cx="12" cy="12" r="9" />}
    {name === 'sun' && <circle cx="12" cy="12" r="4" />}
    <path d={paths[name]} />
  </svg>;
}
