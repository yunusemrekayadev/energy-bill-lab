import type { CsvIssue } from '../domain/csv.ts';
import type { Band, Zone } from '../domain/usage.ts';
import type { TariffId } from '../domain/tariffs.ts';

export type Language = 'tr' | 'en';

type Words = {
  locale: string;
  overview: string; tariffLink: string; navigation: string; language: string; skip: string;
  title: string; lead: string; demoRates: string; upload: string; importing: string; download: string;
  source: string; sample: string; period: string; zone: string; recorded: string;
  energy: string; lowest: string; spread: string; spreadNote: string; periodTotal: string;
  usageTitle: string; usageHelp: string; chartLabel: string; otherHours: string; dataTable: string; date: string;
  totalColumn: string; peakColumn: string; recordedColumn: string; noReadings: string;
  comparison: string; comparisonHelp: string; minimum: string; energyCost: string; fixedCharge: string;
  exploreRates: string; rateIntro: string; partial: string; noEstimates: string;
  staleStorage: string; savedStorage: string; uploadReady: string; fileFailure: string;
  invalidLine: string; example: string; privacy: string; forget: string; forgetPrompt: string; tariffNames: Record<TariffId, string>;
  tariffTypes: Record<TariffId, string>; bandNames: Record<Band, string>;
  zones: Record<Zone, string>; errors: Record<CsvIssue, string>;
  tierThreshold: string; tierAbove: string; flatUnit: string; localClock: string;
  themeToDark: string; themeToLight: string;
};

export const text: Record<Language, Words> = {
  en: {
    locale: 'en-US',
    overview: 'Overview', tariffLink: 'Tariffs', navigation: 'Main navigation', language: 'Language', skip: 'Skip to main content',
    title: 'Electricity bill comparison', lead: 'Use the same consumption data to compare three sample electricity tariffs.',
    demoRates: 'Illustrative rates in TRY', upload: 'Import CSV', importing: 'Reading CSV…', download: 'Download sample',
    source: 'Usage data', sample: 'Sample household', period: 'Billing month', zone: 'Billing time zone',
    recorded: 'Hours recorded',
    energy: 'Total energy', lowest: 'Lowest estimate', spread: 'Cost difference',
    spreadNote: 'Highest versus lowest estimate', periodTotal: 'In the selected month',
    usageTitle: 'Daily energy usage', usageHelp: 'Measured consumption by day and peak window.',
    chartLabel: 'Daily energy chart, with peak usage in violet and other usage in lavender', otherHours: 'Other hours',
    dataTable: 'View daily data table', date: 'Day', totalColumn: 'Total (kWh)', peakColumn: 'Peak (kWh)',
    recordedColumn: 'Hours recorded', noReadings: 'No readings',
    comparison: 'Tariff comparison', comparisonHelp: 'Estimated monthly totals, including fixed charges.',
    minimum: 'Lowest', energyCost: 'Energy', fixedCharge: 'Fixed',
    exploreRates: 'Tariff rates and assumptions', rateIntro: 'All rates are fictional. The calculation excludes taxes and other bill charges.',
    partial: 'This month has missing hours. Energy totals use available readings, and fixed charges are included in full.',
    noEstimates: 'No estimate is available for this period.',
    staleStorage: 'This browser could not save the workspace. Your current analysis is still available.',
    savedStorage: 'CSV data saved in this browser.', uploadReady: 'CSV imported.',
    fileFailure: 'The file could not be read. Try selecting it again.', invalidLine: 'Row',
    example: 'CSV format: timestamp,kwh. Use hourly timestamps with a UTC offset and up to three decimal places.',
    privacy: 'CSV data stays in this browser.',
    forget: 'Remove saved CSV', forgetPrompt: 'Remove the imported readings from this browser?',
    tariffNames: { flat: 'Flat rate', time: 'Time of use', tiered: 'Tiered rate' },
    tariffTypes: { flat: 'One price all day', time: 'Three daily price windows', tiered: 'Two usage tiers' },
    bandNames: { offPeak: 'Off-peak', standard: 'Standard', peak: 'Peak' },
    zones: { 'Europe/Istanbul': 'Istanbul', UTC: 'UTC', 'Europe/London': 'London', 'America/New_York': 'New York' },
    errors: {
      'file-size': 'Choose a CSV file no larger than 2 MB.', header: 'Use the header timestamp,kwh or timestamp;kwh.',
      'column-count': 'Use exactly two columns on each row.', timestamp: 'Enter a valid ISO timestamp for a whole-hour interval, with an offset such as +03:00 or Z.',
      energy: 'Enter 0–250 kWh with up to three decimal places.', duplicate: 'This hour is already in the file.',
      'row-limit': 'Import at most 8,784 hourly readings.', empty: 'The file contains no readings.',
    },
    tierThreshold: 'First 200 kWh per month', tierAbove: 'Each additional kWh',
    flatUnit: 'Every kWh', localClock: 'All hours use the selected billing time zone.',
    themeToDark: 'Switch to dark theme', themeToLight: 'Switch to light theme',
  },
  tr: {
    locale: 'tr-TR',
    overview: 'Genel bakış', tariffLink: 'Tarifeler', navigation: 'Ana gezinme', language: 'Dil', skip: 'Ana içeriğe geç',
    title: 'Elektrik faturası karşılaştırması', lead: 'Aynı tüketim verileriyle üç örnek elektrik tarifesini karşılaştırın.',
    demoRates: 'TL cinsinden örnek fiyatlar', upload: 'CSV yükle', importing: 'CSV okunuyor…', download: 'Örnek dosyayı indir',
    source: 'Tüketim verisi', sample: 'Örnek hane', period: 'Fatura ayı', zone: 'Fatura saat dilimi',
    recorded: 'Kayıtlı saat',
    energy: 'Toplam tüketim', lowest: 'En düşük tahmin', spread: 'Maliyet farkı',
    spreadNote: 'En yüksek ve en düşük tahmin', periodTotal: 'Seçilen aydaki tüketim',
    usageTitle: 'Günlük elektrik tüketimi', usageHelp: 'Günlere göre ölçülen tüketim ve puant saatleri.',
    chartLabel: 'Mor renk puant tüketimini, açık mor diğer saatlerdeki tüketimi gösterir', otherHours: 'Diğer saatler',
    dataTable: 'Günlük veri tablosunu aç', date: 'Gün', totalColumn: 'Toplam (kWh)', peakColumn: 'Puant (kWh)',
    recordedColumn: 'Kayıtlı saat', noReadings: 'Kayıt yok',
    comparison: 'Tarife karşılaştırması', comparisonHelp: 'Sabit ücretler dahil tahmini aylık toplamlar.',
    minimum: 'En düşük', energyCost: 'Enerji', fixedCharge: 'Sabit ücret',
    exploreRates: 'Tarife fiyatları ve varsayımlar', rateIntro: 'Fiyatlar örnek amaçlıdır. Hesaba vergiler ve diğer fatura kalemleri dahil değildir.',
    partial: 'Bu ayda eksik saatler var. Tüketim hesabı mevcut kayıtlara dayanır ve aylık sabit ücretin tamamı eklenir.',
    noEstimates: 'Bu dönem için tahmin bulunmuyor.',
    staleStorage: 'Tarayıcı çalışma alanını kaydedemedi. Mevcut analizi kullanmaya devam edebilirsiniz.',
    savedStorage: 'CSV verileri bu tarayıcıda saklandı.', uploadReady: 'CSV içe aktarıldı.',
    fileFailure: 'Dosya okunamadı. Dosyayı yeniden seçin.', invalidLine: 'Satır',
    example: 'CSV biçimi: timestamp,kwh. Saat başlangıcını UTC farkıyla ve tüketimi en fazla üç ondalık basamakla yazın.',
    privacy: 'CSV verileri bu tarayıcıda kalır.',
    forget: 'Kayıtlı CSV’yi kaldır', forgetPrompt: 'İçe aktarılan kayıtlar bu tarayıcıdan kaldırılsın mı?',
    tariffNames: { flat: 'Sabit birim fiyat', time: 'Saatlik dilim', tiered: 'Kademeli tarife' },
    tariffTypes: { flat: 'Gün boyu tek fiyat', time: 'Günde üç fiyat dilimi', tiered: 'İki tüketim kademesi' },
    bandNames: { offPeak: 'Gece', standard: 'Gündüz', peak: 'Puant' },
    zones: { 'Europe/Istanbul': 'İstanbul', UTC: 'UTC', 'Europe/London': 'Londra', 'America/New_York': 'New York' },
    errors: {
      'file-size': 'En fazla 2 MB boyutunda bir CSV seçin.', header: 'Başlık satırına timestamp,kwh veya timestamp;kwh yazın.',
      'column-count': 'Her satırda iki sütun kullanın.', timestamp: 'Saat başlangıcını +03:00 veya Z gibi UTC farkı içeren geçerli bir ISO biçiminde yazın.',
      energy: 'En fazla üç ondalık basamakla 0–250 kWh arasında bir değer girin.', duplicate: 'Bu saate ait bir kayıt zaten var.',
      'row-limit': 'En fazla 8.784 saatlik kayıt içe aktarılabilir.', empty: 'Dosyada tüketim kaydı bulunamadı.',
    },
    tierThreshold: 'Ayın ilk 200 kWh tüketimi', tierAbove: 'Sonraki her kWh',
    flatUnit: 'Her kWh', localClock: 'Saatler seçilen fatura saat dilimine göredir.',
    themeToDark: 'Koyu temaya geç', themeToLight: 'Açık temaya geç',
  },
};

export function readLanguage(search: string, saved: string | null): Language {
  const requested = new URLSearchParams(search).get('lang');
  if (requested === 'en' || requested === 'tr') return requested;
  return saved === 'en' ? 'en' : 'tr';
}

export function formats(language: Language) {
  const locale = text[language].locale;
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2 });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const reading = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const month = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' });
  const date = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return {
    money: (cents: number) => money.format(cents / 100),
    number: (value: number) => number.format(value),
    reading: (value: number) => reading.format(value),
    month: (value: string) => month.format(new Date(value + '-01T00:00:00Z')),
    day: (period: string, day: number) => date.format(new Date(period + '-' + String(day).padStart(2, '0') + 'T00:00:00Z')),
  };
}

export type Format = ReturnType<typeof formats>;
export type Labels = Words;
