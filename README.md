# Energy Bill Lab

Energy Bill Lab is a React and TypeScript dashboard for comparing three illustrative electricity tariffs against the same hourly readings. Import your own CSV or explore the sample household. The interface is available in Turkish and English.

[Turkish dashboard](https://yunusemrekayadev.github.io/energy-bill-lab/?lang=tr) · [English dashboard](https://yunusemrekayadev.github.io/energy-bill-lab/?lang=en) · [GitHub Actions](https://github.com/yunusemrekayadev/energy-bill-lab/actions/workflows/ci.yml)

## Screenshots

![English dashboard with daily energy usage and a three-tariff comparison](docs/screenshots/dashboard-en.png)

| Turkish mobile dashboard | Daily values in the Turkish data table |
| --- | --- |
| <img src="docs/screenshots/dashboard-tr-mobile.png" alt="Responsive Energy Bill Lab dashboard in Turkish" width="300"> | <img src="docs/screenshots/daily-data-tr.png" alt="Daily consumption and peak consumption values in the Turkish table" width="340"> |

Dark theme:

![English dashboard in the dark theme](docs/screenshots/dashboard-en-dark.png)

<img src="docs/screenshots/dashboard-tr-mobile-dark.png" alt="Turkish mobile dashboard in the dark theme" width="300">

## Features

- Compare flat, time-of-use, and tiered rates. See the estimated energy and fixed portions of each tariff.
- Change the billing month and time zone. Coverage uses the number of real hours in the selected local month, including daylight-saving changes.
- Explore the daily usage chart or open its keyboard-accessible data table.
- Import CSV locally, switch back to the sample household, and reopen or remove the last import.
- Switch the interface between Turkish and English. Both editions display prices in Turkish lira.
- Switch between light and dark themes with the header toggle, labeled in both languages. Without a saved choice, the app follows the system color scheme.

## Design and theming

The dashboard uses a sticky translucent header with pill-shaped navigation and language switches, a gradient intro card, rounded stat and panel cards with soft shadows, and a deep indigo tariff comparison panel that highlights the lowest estimate. Headings use Manrope and body text uses DM Sans.

Every color, including the chart's bars, grid lines, and axis labels, is a CSS custom property at the top of `src/styles.css`. The light palette is the default and `:root[data-theme="dark"]` overrides it.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--primary` | `#4C42D2` | `#A49BFF` | Import button, active language, links |
| `--night` | `#222149` | `#1A1840` | Tariff comparison panel |
| `--chart-peak` / `--chart-other` | `#755EE4` / `#C9BFF9` | `#A493FF` / `#4B4396` | Peak and other-hour bars |
| `--bg` / `--surface` | `#F5F6FB` / `#FFFFFF` | `#0C0D1C` / `#15172B` | Page and cards |
| `--rose` on `--warning-bg` | `#803B20` on `#FFF4EB` | `#FFB59A` on `#2E1A12` | Import errors and partial-month warnings |

An inline script in `index.html` sets `data-theme` before React renders, using the saved choice (`energy-bill-lab.theme` in localStorage) or `prefers-color-scheme`. The `useTheme` hook in `src/ui/App.tsx` keeps it in sync with the toggle, system changes, and other tabs. `src/domain/theme.ts` holds the pure theme rules and has unit tests. The toggle labels live in `src/ui/copy.ts` with the other Turkish and English strings.

## CSV format

The file must begin with the `timestamp,kwh` header. Each row represents one elapsed hour of usage beginning on a whole UTC hour. Timestamps use ISO 8601 with `Z` or an explicit offset. Usage accepts zero through 250 kWh and up to three decimal places. A semicolon-separated file can use decimal commas.

~~~csv
timestamp,kwh
2026-06-01T17:00:00+03:00,0.850
2026-06-01T18:00:00+03:00,1.225
2026-06-01T19:00:00+03:00,0.590
~~~

The importer accepts up to 8,784 rows and 2 MB. It sorts readings by instant, rejects duplicate instants, and reports invalid row numbers. The **Download sample** button supplies a reimportable file with 720 hourly readings.

## Tariff assumptions

All rates are fictional and denominated in TRY. Estimates include a fixed monthly charge and an energy charge. Taxes and other bill charges are outside the model.

| Tariff | Energy charge | Fixed monthly charge |
| --- | --- | --- |
| Flat | TRY 3.15 per kWh | TRY 54.00 |
| Time of use | TRY 1.82 per kWh from 22:00 to 06:00, TRY 4.79 from 17:00 to 21:00, and TRY 2.95 at other times | TRY 56.00 |
| Tiered | TRY 2.65 per kWh on the first 200 kWh each month and TRY 4.15 on additional usage | TRY 46.00 |

The engine uses integer watt-hours and kuruş-based unit rates, then rounds the energy charge once per tariff and month. Time windows use the selected billing time zone. In a partial month, variable charges use measured hours and the full fixed charge still applies.

## Technology and architecture

| Technology | Purpose |
| --- | --- |
| React and TypeScript | Render a responsive bilingual dashboard and share typed contracts with the calculation engine. |
| Vite | Build a static bundle for GitHub Pages. |
| IndexedDB | Keep the last import and billing settings in a versioned browser record. [IndexedDB reference](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) |
| Native SVG and HTML table | Show daily patterns and provide the underlying values in an accessible format. |
| Node test runner, Playwright, axe-core | Check tariff calculations, storage, import handling, language switching, and accessibility. |

~~~mermaid
flowchart LR
  CSV["Imported CSV"] --> PARSER["Validate dates and hourly values"]
  SAMPLE["Generated sample data"] --> UI["React dashboard"]
  PARSER --> UI
  UI <--> STORAGE["IndexedDB workspace"]
  UI --> ENGINE["Time zone, billing month and tariff engine"]
  ENGINE --> RESULTS["Usage chart, data table and cost comparison"]
~~~

### Storage schema

~~~mermaid
erDiagram
  WORKSPACE o|--o| DATASET : retains
  DATASET ||--|{ READING : contains
  WORKSPACE {
    string key PK
    number version
    string active
    string zone
    string month
  }
  DATASET {
    string name
  }
  READING {
    number start
    number wattHours
  }
~~~

The browser database `energy-bill-lab.v1` stores a single `current` record in the `workspaces` object store. Readings use UTC epoch milliseconds and integer watt-hours. The database, data imports, and calculations run on the device. The language preference lives in the URL and localStorage.

### Project layout

~~~text
energy-bill-lab/
├── .github/workflows/ci.yml
├── docs/screenshots/
├── public/icon.svg
├── src/
│   ├── data/            Sample data and IndexedDB
│   ├── domain/          CSV, time zones, tariff calculations, and theme rules
│   ├── ui/              React components and bilingual strings
│   ├── main.tsx
│   └── styles.css
├── tests/
│   ├── browser/lab.spec.ts
│   ├── csv.test.ts
│   ├── theme.test.ts
│   ├── usage.test.ts
│   └── workspace.test.ts
├── tools/screenshots.mjs
├── index.html
├── playwright.config.ts
└── vite.config.ts
~~~

## Run locally

Use Node.js 24 or newer and npm.

~~~sh
npm ci
npm run dev
~~~

## Tests and GitHub environments

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

The unit suite enforces at least 85% line coverage on the domain modules and IndexedDB adapter. Browser tests exercise both languages, regional CSV import, errors, monthly regrouping, persistence, deletion, the chart table, keyboard navigation, the theme toggle, and automated accessibility in the light and dark themes.

CI runs on `main`, `dev`, and `test`. The `main` environment deploys to GitHub Pages after verification. The `dev` and `test` environments retain downloadable static builds. To publish a fork, select **GitHub Actions** as its Pages source. Commits follow Conventional Commits.

To capture screenshots after building, start `npm run preview -- --host 127.0.0.1 --port 4185` and run `npm run screenshots` in another terminal.

## Future work

- Allow locally saved custom tariff assumptions.
- Add a period-over-period comparison and a printable report.
- Support meter exports with configurable interval lengths.

## License

MIT. See [LICENSE](LICENSE).
