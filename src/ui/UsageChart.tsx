import { useEffect, useId, useRef, useState } from 'react';
import type { Report } from '../domain/tariffs.ts';
import type { Format, Labels } from './copy.ts';
import { Icon } from './Icon.tsx';

function ceiling(wattHours: number) {
  const step = Math.max(1, wattHours / 1000) / 4;
  const power = 10 ** Math.floor(Math.log10(step));
  const multiple = [1, 2, 2.5, 3, 4, 5, 8, 10].find((value) => value * power >= step) ?? 10;
  return multiple * power * 4;
}

export function UsageChart({ report, period, l, f }: { report: Report; period: string; l: Labels; f: Format }) {
  const title = useId();
  const chartTitle = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(704);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setViewport(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const dayCount = report.days.length;
  const max = ceiling(Math.max(...report.days.map(({ wattHours }) => wattHours)));
  const left = 37;
  const bottom = 203;
  const height = 183;
  const width = viewport - left - 9;
  const step = width / dayCount;
  const barWidth = Math.min(step * .69, 21);
  const ticks = new Set([1, 5, 10, 15, 20, 25, dayCount]);
  const y = (kwh: number) => bottom - (kwh / max) * height;
  return <section className="panel usage-panel" aria-labelledby={title}>
    <div className="panel-heading">
      <div><h2 id={title}>{l.usageTitle}</h2><p>{l.usageHelp}</p></div>
      <div className="legend"><span><i />{l.otherHours}</span><span><i className="peak-legend" />{l.bandNames.peak}</span></div>
    </div>
    <div className="chart" ref={frame}>
      <svg viewBox={'0 0 ' + viewport + ' 244'} role="img" aria-labelledby={chartTitle}>
        <title id={chartTitle}>{l.chartLabel}</title>
        {[0, 1, 2, 3, 4].map((tick) => {
          const value = max * tick / 4;
          return <g key={tick}>
            <line x1={left} x2={left + width} y1={y(value)} y2={y(value)} className="grid-line" />
            <text x={left - 8} y={y(value) + 4} textAnchor="end" className="axis-label">{f.number(value)}</text>
          </g>;
        })}
        {report.days.map(({ day, wattHours, peakWh, recordedHours }, index) => {
          const middle = left + (index + .5) * step;
          const totalHeight = bottom - y(wattHours / 1000);
          const peakHeight = bottom - y(peakWh / 1000);
          return <g key={day}>
            <title>{f.day(period, day) + ' · ' + (recordedHours ? f.reading(wattHours / 1000) + ' kWh' : l.noReadings)}</title>
            <rect x={middle - barWidth / 2} width={barWidth} y={bottom - Math.max(2, totalHeight)}
              height={Math.max(2, totalHeight)} rx={Math.min(4, totalHeight / 2)} className={recordedHours ? 'day-bar' : 'missing-bar'} />
            {peakHeight > 0 && <rect x={middle - barWidth / 2} width={barWidth} y={bottom - peakHeight}
              height={peakHeight} rx={Math.min(3, peakHeight / 2)} className="peak-bar" />}
            {ticks.has(day) && <text x={middle} y={224} textAnchor="middle" className="axis-label">{day}</text>}
          </g>;
        })}
        <text x={left} y={13} className="axis-label">kWh</text>
      </svg>
    </div>
    <details className="data-details">
      <summary><Icon name="table" />{l.dataTable}<span><Icon name="chevron" /></span></summary>
      <div className="table-wrap">
        <table>
          <caption>{l.usageTitle} · {f.month(period)}</caption>
          <thead><tr><th scope="col">{l.date}</th><th scope="col">{l.totalColumn}</th>
            <th scope="col">{l.peakColumn}</th><th scope="col">{l.recordedColumn}</th></tr></thead>
          <tbody>{report.days.map((day) => <tr key={day.day}>
            <th scope="row">{f.day(period, day.day)}</th>
            <td>{day.recordedHours ? f.reading(day.wattHours / 1000) : '—'}</td>
            <td>{day.recordedHours ? f.reading(day.peakWh / 1000) : '—'}</td>
            <td>{day.recordedHours ? f.number(day.recordedHours) : l.noReadings}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>;
}
