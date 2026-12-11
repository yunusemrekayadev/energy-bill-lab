import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { exportCsv, importCsv, type CsvIssue } from '../domain/csv.ts';
import { calculate } from '../domain/tariffs.ts';
import { availableMonths, isZone, maxFileSize, zones } from '../domain/usage.ts';
import { oppositeTheme, readTheme, resolveTheme, themeKey, type Theme } from '../domain/theme.ts';
import { sampleReadings } from '../data/sample.ts';
import { initialWorkspace, workspaceStore, type Workspace } from '../data/workspace.ts';
import { formats, readLanguage, text, type Language } from './copy.ts';
import { Icon, type IconName } from './Icon.tsx';
import { RateAssumptions, TariffComparison } from './Tariffs.tsx';
import { UsageChart } from './UsageChart.tsx';

const sample = sampleReadings();
const store = workspaceStore();
const languageKey = 'energy-bill-lab.language';

function initialLanguage() {
  let stored: string | null = null;
  try { stored = localStorage.getItem(languageKey); } catch {}
  return readLanguage(location.search, stored);
}

function saveLanguage(language: Language) {
  document.documentElement.lang = language;
  try { localStorage.setItem(languageKey, language); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang', language);
  history.replaceState(null, '', url);
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function storedTheme() {
  try { return readTheme(localStorage.getItem(themeKey)); } catch { return null; }
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => resolveTheme(storedTheme(), systemDark.matches));
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0c0d1c' : '#f5f6fb');
  }, [theme]);
  useEffect(() => {
    const follow = (event: MediaQueryListEvent) => { if (!storedTheme()) setTheme(event.matches ? 'dark' : 'light'); };
    const sync = (event: StorageEvent) => {
      if (event.key === themeKey || event.key === null) setTheme(resolveTheme(storedTheme(), systemDark.matches));
    };
    systemDark.addEventListener('change', follow);
    window.addEventListener('storage', sync);
    return () => { systemDark.removeEventListener('change', follow); window.removeEventListener('storage', sync); };
  }, []);
  const toggle = () => setTheme((current) => {
    const next = oppositeTheme(current);
    try { localStorage.setItem(themeKey, next); } catch {}
    return next;
  });
  return [theme, toggle] as const;
}

function downloadSample() {
  const url = URL.createObjectURL(new Blob([exportCsv(sample)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'energy-bill-lab-sample.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function Stat({ icon, title, value, note, suffix, highlighted, name }: {
  icon: IconName; title: string; value: string; note?: string; suffix?: string; highlighted?: boolean; name: string;
}) {
  return <div className={'stat' + (highlighted ? ' stat-featured' : '')}>
    <dt><span className="stat-icon"><Icon name={icon} /></span>{title}</dt>
    <dd><strong data-testid={name}>{value}</strong>{suffix && <span className="unit">{suffix}</span>}
      {note && <span className="stat-note">{note}</span>}</dd>
  </div>;
}

export function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const [theme, toggleTheme] = useTheme();
  const [workspace, setWorkspace] = useState<Workspace>(initialWorkspace);
  const [loaded, setLoaded] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<'imported' | null>(null);
  const [failure, setFailure] = useState<{ issue: CsvIssue | 'read'; row?: number } | null>(null);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const fileReadPending = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const l = text[language];
  const f = useMemo(() => formats(language), [language]);

  useEffect(() => {
    let active = true;
    void store.load().then((previous) => {
      if (active) setWorkspace(previous);
    }).catch(() => {
      if (active) setStorageFailed(true);
    }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = 'Energy Bill Lab · ' + l.title;
  }, [language, l.title]);
  useEffect(() => {
    if (!loaded) return;
    let active = true;
    const value = workspace;
    const task = writes.current.catch(() => {}).then(() => store.save(value));
    writes.current = task;
    void task.then(() => {
      if (active) { setSaved(!!value.imported); setStorageFailed(false); }
    }).catch(() => {
      if (active) { setSaved(false); setStorageFailed(true); }
    });
    return () => { active = false; };
  }, [loaded, workspace]);

  const readings = workspace.active === 'import' && workspace.imported ? workspace.imported.readings : sample;
  const months = useMemo(() => availableMonths(readings, workspace.zone), [readings, workspace.zone]);
  const month = workspace.month && months.includes(workspace.month) ? workspace.month : months[0];
  const report = useMemo(() => calculate(readings, month, workspace.zone), [readings, month, workspace.zone]);
  const cheapest = report.costs[0];
  const partial = report.recordedHours < report.expectedHours;

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || fileReadPending.current) return;
    setFailure(null);
    setNotice(null);
    if (file.size > maxFileSize) { setFailure({ issue: 'file-size' }); return; }
    fileReadPending.current = true;
    setImporting(true);
    try {
      const parsed = importCsv(await file.text());
      if (!parsed.ok) { setFailure(parsed); return; }
      setSaved(false);
      setWorkspace((before) => ({
        ...before, active: 'import', imported: { name: file.name.slice(0, 160) || 'usage.csv', readings: parsed.readings }, month: null,
      }));
      setNotice('imported');
    } catch { setFailure({ issue: 'read' }); }
    finally { fileReadPending.current = false; setImporting(false); }
  }

  function changeLanguage(next: Language) {
    saveLanguage(next);
    setLanguage(next);
  }

  function forgetImport() {
    if (fileReadPending.current || !window.confirm(l.forgetPrompt)) return;
    setNotice(null);
    setFailure(null);
    setWorkspace((before) => ({ ...before, active: 'sample', imported: null, month: null }));
  }

  return <>
    <a className="skip-link" href="#main">{l.skip}</a>
    <header className="site-header">
      <div className="shell header-inner">
        <a className="brand" href="#main"><span><Icon name="bolt" /></span>Energy Bill Lab</a>
        <nav className="main-nav" aria-label={l.navigation}>
          <a href="#overview" aria-current="page">{l.overview}</a>
          <a href="#tariffs">{l.tariffLink}</a>
        </nav>
        <div className="header-tools">
          <div className="language" role="group" aria-label={l.language}>
            <button type="button" lang="tr" aria-label="Türkçe" aria-pressed={language === 'tr'} onClick={() => changeLanguage('tr')}>TR</button>
            <button type="button" lang="en" aria-label="English" aria-pressed={language === 'en'} onClick={() => changeLanguage('en')}>EN</button>
          </div>
          <button type="button" className="theme-toggle" onClick={toggleTheme}
            aria-label={theme === 'dark' ? l.themeToLight : l.themeToDark} title={theme === 'dark' ? l.themeToLight : l.themeToDark}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>

    <main className="shell" id="main" tabIndex={-1}>
      <section className="intro" aria-labelledby="page-title">
        <div>
          <span className="rate-note"><span></span>{l.demoRates}</span>
          <h1 id="page-title">{l.title}</h1>
          <p>{l.lead}</p>
        </div>
        <div className="actions">
          <input ref={fileInput} type="file" id="usage-file" accept=".csv,text/csv,text/plain" onChange={(event) => { void readFile(event); }} hidden />
          <button type="button" className="button secondary" onClick={downloadSample}><Icon name="download" />{l.download}</button>
          <button type="button" className="button primary" disabled={!loaded || importing}
            onClick={() => fileInput.current?.click()}><Icon name="upload" />{importing ? l.importing : l.upload}</button>
        </div>
      </section>

      <section id="overview" className="workspace" aria-label={l.overview}>
        <div className="controls">
          <label className="control">
            <span className="control-icon"><Icon name="database" /></span>
            <span className="control-text"><span>{l.source}</span>
              <select aria-label={l.source} value={workspace.active} disabled={!loaded} onChange={(event) => {
                const active = event.target.value === 'import' ? 'import' : 'sample';
                setWorkspace((before) => ({ ...before, active, month: null }));
                setNotice(null);
              }}>
                <option value="sample">{l.sample}</option>
                {workspace.imported && <option value="import">{workspace.imported.name}</option>}
              </select>
            </span><span className="control-caret"><Icon name="chevron" /></span>
          </label>
          <label className="control">
            <span className="control-icon"><Icon name="calendar" /></span>
            <span className="control-text"><span>{l.period}</span>
              <select aria-label={l.period} value={month} disabled={!loaded}
                onChange={(event) => setWorkspace((before) => ({ ...before, month: event.target.value }))}>
                {months.map((item) => <option value={item} key={item}>{f.month(item)}</option>)}
              </select>
            </span><span className="control-caret"><Icon name="chevron" /></span>
          </label>
          <label className="control">
            <span className="control-icon"><Icon name="clock" /></span>
            <span className="control-text"><span>{l.zone}</span>
              <select aria-label={l.zone} value={workspace.zone} disabled={!loaded}
                onChange={(event) => {
                  const zone = event.target.value;
                  if (isZone(zone)) setWorkspace((before) => ({ ...before, zone }));
                }}>
                {zones.map((zone) => <option key={zone} value={zone}>{l.zones[zone]}</option>)}
              </select>
            </span><span className="control-caret"><Icon name="chevron" /></span>
          </label>
          <div className={'coverage' + (partial ? ' partial' : '')}>
            <span className="control-icon"><Icon name={partial ? 'info' : 'check'} /></span>
            <div><span>{l.recorded}</span><strong data-testid="coverage">{f.number(report.recordedHours)} / {f.number(report.expectedHours)}</strong></div>
          </div>
        </div>

        {failure && <div className="notice warning" role="alert"><Icon name="info" /><p>
          {failure.row ? l.invalidLine + ' ' + f.number(failure.row) + ' · ' : ''}
          {failure.issue === 'read' ? l.fileFailure : l.errors[failure.issue]}
        </p></div>}
        {storageFailed && <div className="notice warning" role="status"><Icon name="info" /><p>{l.staleStorage}</p></div>}
        {notice && <div className="notice" role="status"><Icon name="check" /><p>{l.uploadReady}{saved ? ' ' + l.savedStorage : ''}</p></div>}
        {partial && <div className="notice warning"><Icon name="info" /><p>{l.partial}</p></div>}

        <dl className="stats" aria-label={l.comparison}>
          <Stat icon="bolt" title={l.energy} value={f.number(report.wattHours / 1000)} suffix="kWh" note={l.periodTotal} name="total-energy" />
          <Stat icon="coins" title={l.lowest} value={cheapest ? f.money(cheapest.totalCents) : '—'}
            note={cheapest && l.tariffNames[cheapest.id]} name="lowest-cost" highlighted />
          <Stat icon="bars" title={l.spread} value={cheapest ? f.money(report.spreadCents) : '—'} note={l.spreadNote} name="cost-spread" />
        </dl>
        <div className="analysis-grid">
          <UsageChart report={report} period={month} l={l} f={f} />
          <TariffComparison report={report} l={l} f={f} />
        </div>
      </section>
      <RateAssumptions l={l} f={f} />
      <div className="csv-footer">
        <p className="csv-help"><Icon name="info" />{l.example}</p>
        {workspace.imported && <button type="button" className="forget-button" disabled={importing}
          onClick={forgetImport}>{l.forget}</button>}
      </div>
    </main>
    <footer className="site-footer"><div className="shell footer-inner"><strong>Energy Bill Lab</strong><span>{l.privacy}</span></div></footer>
  </>;
}
