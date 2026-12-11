import { useId } from 'react';
import { assumptions, tariffIds, type Report, type TariffId } from '../domain/tariffs.ts';
import { bands } from '../domain/usage.ts';
import { Icon, type IconName } from './Icon.tsx';
import type { Format, Labels } from './copy.ts';

const icons: Record<TariffId, IconName> = { flat: 'equal', time: 'clock', tiered: 'layers' };

export function TariffComparison({ report, l, f }: { report: Report; l: Labels; f: Format }) {
  const id = useId();
  return <section className="panel comparison" aria-labelledby={id}>
    <div className="panel-heading"><div><h2 id={id}>{l.comparison}</h2><p>{l.comparisonHelp}</p></div></div>
    {report.costs.length ? <ol className="tariff-list">
      {report.costs.map((cost) => <li key={cost.id} className={cost.totalCents === report.costs[0].totalCents ? 'best' : undefined}>
        <div className="cost-name">
          <span className="cost-icon"><Icon name={icons[cost.id]} /></span>
          <div><strong>{l.tariffNames[cost.id]}</strong><p>{l.tariffTypes[cost.id]}</p></div>
          {cost.totalCents === report.costs[0].totalCents && <span className="best-label">{l.minimum}</span>}
        </div>
        <div className="cost-breakdown">
          <strong>{f.money(cost.totalCents)}</strong>
          <span>{l.energyCost} {f.money(cost.energyCents)} · {l.fixedCharge} {f.money(cost.fixedCents)}</span>
        </div>
      </li>)}
    </ol> : <p>{l.noEstimates}</p>}
    <a className="rates-link" href="#tariffs">{l.exploreRates} <Icon name="arrow" /></a>
  </section>;
}

export function RateAssumptions({ l, f }: { l: Labels; f: Format }) {
  const { flat, time, tiered } = assumptions;
  const windows = { offPeak: '22:00–06:00', standard: '06:00–17:00, 21:00–22:00', peak: '17:00–21:00' };
  const rates: Record<TariffId, [string, number][]> = {
    flat: [[l.flatUnit, flat.rate]],
    time: bands.map((band) => [l.bandNames[band] + ' · ' + windows[band], time.rates[band]]),
    tiered: [[l.tierThreshold, tiered.firstRate], [l.tierAbove, tiered.nextRate]],
  };
  return <section id="tariffs" className="assumptions" aria-labelledby="tariffs-title">
    <div className="panel-heading"><div><h2 id="tariffs-title">{l.exploreRates}</h2><p>{l.rateIntro}</p></div></div>
    <div className="rate-grid">
      {tariffIds.map((id) => <article key={id} className="rate-card">
        <h3><Icon name={icons[id]} />{l.tariffNames[id]}</h3>
        <dl>
          {rates[id].map(([label, rate]) => <div key={label}><dt>{label}</dt><dd>{f.money(rate)} / kWh</dd></div>)}
          <div><dt>{l.fixedCharge}</dt><dd>{f.money(assumptions[id].fixed)}</dd></div>
        </dl>
      </article>)}
    </div>
    <p className="local-clock"><Icon name="clock" />{l.localClock}</p>
  </section>;
}
