import { normalizeTimestamp } from '../pulse/pulseData.ts';

const metrics = {
  bpm: [1, 300], systolic: [1, 400], diastolic: [1, 400],
  spo2: [1, 100], hrv: [0, 1500], resistance: [0, 10000], ecg: [-20, 20],
} as const;

export type Metric = keyof typeof metrics;
export type TelemetrySample = { timestamp: string; bpmKind?: 'activity-average' } & Partial<Record<Metric, number>>;

export const profiles = [
  { title: 'Dinlenme', bpm: 68, systolic: 122, diastolic: 78, spo2: 98, hrv: 54, resistance: 1010, level: 0.13,
    note: 'Referans senaryosu. Nabız, basınç ve HRV değerleri profilin karşılaştırma noktasını oluşturur.' },
  { title: 'Yüksek efor', bpm: 148, systolic: 162, diastolic: 76, spo2: 98, hrv: 24, resistance: 755, level: 0.81,
    note: 'Efor senaryosunda atım hızı ve sistolik basınç yükselir. Çalışan bacak kaslarını besleyen damarlar, modelde termal renkle vurgulanır.' },
  { title: 'Stres ve uykusuzluk', bpm: 91, systolic: 136, diastolic: 84, spo2: 98, hrv: 29, resistance: 1280, level: 0.53,
    note: 'Bu senaryo istirahatte daha hızlı nabız ve daha düşük HRV örneği gösterir. Aynı görünüm farklı nedenlerle de ortaya çıkabilir.' },
] as const;

const aliases: Record<Metric | 'timestamp', string[]> = {
  timestamp: ['timestamp', 'date', 'datetime', 'time', 'startdate', 'starttime', 'tarih'],
  bpm: ['bpm', 'heartrate', 'hr', 'avghr', 'avgheartrate', 'averageheartrate', 'ortalamanabiz', 'nabiz'],
  systolic: ['systolic', 'systolicmmhg', 'bloodpressuresystolic'],
  diastolic: ['diastolic', 'diastolicmmhg', 'bloodpressurediastolic'],
  spo2: ['spo2', 'oxygensaturation', 'pulseox'],
  hrv: ['hrv', 'hrvms', 'hrvsdnn', 'sdnn'],
  resistance: ['resistance', 'svr', 'vascularresistance'],
  ecg: ['ecg', 'ecgmv', 'voltage'],
};

function keyName(key: string) {
  return key.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]/g, '');
}

function csvFields(line: string, separator: string) {
  const fieldPattern = new RegExp('\\s*("(?:[^"]|"")*"|[^"' + separator + ']*?)\\s*(?:' + separator + '|$)', 'y');
  const fields: string[] = [];
  let position = 0;
  do {
    fieldPattern.lastIndex = position;
    const match = fieldPattern.exec(line);
    if (!match) throw new Error('CSV alanındaki tırnakları kontrol edin.');
    fields.push(match[1].trim().replace(/^"(.*)"$/, '$1').replaceAll('""', '"'));
    position = fieldPattern.lastIndex;
  } while (position < line.length);
  if (line.endsWith(separator)) fields.push('');
  return fields;
}

function csvRows(text: string) {
  const lines = text.split(/\r\n|\n|\r/).filter((line) => line.trim());
  const header = lines.shift() ?? '';
  const separator = header.includes(';') ? ';' : ',';
  const columns = csvFields(header, separator);
  return lines.map((line) => {
    const cells = csvFields(line, separator);
    if (cells.length !== columns.length) throw new Error('CSV satırındaki sütun sayısı başlıkla uyuşmuyor.');
    return Object.fromEntries(columns.map((key, index) => [key, cells[index]]));
  });
}

function jsonRows(text: string): unknown[] {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('JSON okunamadı.'); }
  const rows = Array.isArray(parsed) ? parsed : parsed?.measurements ?? parsed?.records;
  if (!Array.isArray(rows)) throw new Error('JSON bir ölçüm dizisi veya measurements/records alanı içermeli.');
  return rows;
}

const healthTypes: Record<string, Metric> = {
  HeartRate: 'bpm', BloodPressureSystolic: 'systolic', BloodPressureDiastolic: 'diastolic',
  OxygenSaturation: 'spo2', HeartRateVariabilitySDNN: 'hrv',
};

function appleSample(type: unknown, timestamp: unknown, value: unknown, unit: unknown) {
  const metric = healthTypes[String(type).replace('HKQuantityTypeIdentifier', '')];
  if (!metric) return null;
  return { timestamp, [metric]: metric === 'spo2' && unit !== '%' ? Number(value) * 100 : value };
}

function xmlRows(text: string) {
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.querySelector('parsererror') || document.documentElement.tagName !== 'HealthData') {
    throw new Error('Apple Sağlık export.xml dosyası okunamadı.');
  }
  return Array.from(document.querySelectorAll('Record'), (node) =>
    appleSample(node.getAttribute('type'), node.getAttribute('startDate'), node.getAttribute('value'), node.getAttribute('unit')),
  ).filter((row) => row !== null);
}

function tcxRows(text: string) {
  const document = new DOMParser().parseFromString(text, 'application/xml');
  const root = document.documentElement;
  if (document.querySelector('parsererror') || root.localName !== 'TrainingCenterDatabase') {
    throw new Error('TCX dosyası okunamadı.');
  }
  return Array.from(root.getElementsByTagNameNS(root.namespaceURI, 'Trackpoint')).flatMap(point => {
    const time = Array.from(point.children).find(child => child.localName === 'Time')?.textContent;
    const heartRate = Array.from(point.children).find(child => child.localName === 'HeartRateBpm');
    const value = Array.from(heartRate?.children ?? []).find(child => child.localName === 'Value')?.textContent;
    return value?.trim() ? [{ timestamp: time, bpm: value }] : [];
  });
}

export function parseTelemetry(name: string, source: string) {
  const extension = name.toLowerCase().split('.').pop();
  const text = source.replace(/^\uFEFF/, '').trim();
  if (!text) throw new Error('Ölçüm dosyası boş.');
  let rows: unknown[];
  switch (extension) {
    case 'csv': rows = csvRows(text); break;
    case 'json': rows = jsonRows(text); break;
    case 'xml': rows = xmlRows(text); break;
    case 'tcx': rows = tcxRows(text); break;
    default: throw new Error('CSV, JSON, Apple Sağlık XML veya TCX dosyası seçin.');
  }

  const samples = new Map<string, TelemetrySample>();
  rows.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('Her ölçüm bir veri nesnesi olmalı.');
    const raw = entry as Record<string, unknown>;
    const row = raw.type ? appleSample(raw.type, raw.startDate ?? raw.timestamp, raw.value, raw.unit) : raw;
    if (!row) return;
    const fields = new Map(Object.entries(row).map(([key, value]) => [keyName(key), value]));
    const find = (key: keyof typeof aliases) => aliases[key].map(keyName).map((alias) => fields.get(alias)).find((value) => value !== undefined);
    const values: Partial<Record<Metric, number>> = {};
    const location = 'Ölçüm ' + (index + 1);
    for (const metric of Object.keys(metrics) as Metric[]) {
      const rawValue = find(metric);
      if (rawValue === '' || rawValue == null || rawValue === '--') continue;
      const value = typeof rawValue === 'string' && /^[-+]?\d+(?:[.,]\d+)?(?:\s*(?:%|bpm|bpm\/min|ms|mmhg))?$/i.test(rawValue.trim())
        ? Number.parseFloat(rawValue.replace(',', '.')) : rawValue;
      const [min, max] = metrics[metric];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        throw new Error(location + ' için geçersiz ' + metric + ' değeri.');
      }
      values[metric] = value;
    }
    if (!Object.keys(values).length) return;
    const rawTimestamp = String(find('timestamp') ?? '').trim().replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T').replace(/ ([+-]\d{4})$/, '$1');
    const activitySummary = ['avghr', 'averageheartrate', 'avgheartrate'].some((field) => fields.has(field));
    let timestamp = rawTimestamp;
    if (activitySummary && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(timestamp)) {
      normalizeTimestamp(timestamp + 'Z', location);
      const local = new Date(timestamp);
      if (Number.isFinite(local.valueOf())) timestamp = local.toISOString();
    }
    timestamp = normalizeTimestamp(timestamp, location);
    const previous = samples.get(timestamp);
    for (const metric of Object.keys(values) as Metric[]) {
      if (previous?.[metric] !== undefined && previous[metric] !== values[metric]) {
        throw new Error(location + ' aynı zamanda birbiriyle çakışan değerler içeriyor.');
      }
    }
    const bpmKind = values.bpm === undefined ? previous?.bpmKind : activitySummary ? 'activity-average' : undefined;
    const sample: TelemetrySample = { ...previous, ...values, timestamp };
    if (bpmKind) sample.bpmKind = bpmKind;
    samples.set(timestamp, sample);
  });
  if (!samples.size) throw new Error('Dosyada desteklenen bir ölçüm bulunamadı.');
  return Array.from(samples.values()).sort((first, second) => first.timestamp.localeCompare(second.timestamp));
}

export function pulsePressure(sample: Partial<TelemetrySample>) {
  return sample.systolic !== undefined && sample.diastolic !== undefined && sample.systolic >= sample.diastolic
    ? sample.systolic - sample.diastolic : null;
}
