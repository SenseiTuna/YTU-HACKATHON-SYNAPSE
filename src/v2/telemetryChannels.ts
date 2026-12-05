const pulse = { title: 'MedlinePlus · Nabız', url: 'https://medlineplus.gov/ency/article/003399.htm' };
const pressure = { title: 'American Heart Association · Tansiyon değerleri',
  url: 'https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings' };

export const telemetryChannels = {
  bpm: { label: 'Nabız', unit: 'atım/dk', organ: 'heart', terms: /nab[ıi]z|nabz|bpm|heart rate/i, source: pulse },
  activityBpm: { label: 'Etkinlik ortalaması', unit: 'atım/dk', organ: 'heart',
    terms: /etkinlik|antrenman|aktivite|egzersiz|workout/i, source: pulse },
  systolic: { label: 'Sistolik tansiyon', unit: 'mmHg', organ: 'heart', terms: /sistol|büyük tansiyon|tansiyon|kan basıncı/i, source: pressure },
  diastolic: { label: 'Diyastolik tansiyon', unit: 'mmHg', organ: 'heart', terms: /diyastol|küçük tansiyon|tansiyon|kan basıncı/i, source: pressure },
  spo2: { label: 'Oksijen satürasyonu (SpO₂)', unit: '%', organ: 'lungs', terms: /oksijen|sp[o0][2₂]|satürasyon|saturasyon/i,
    source: { title: 'FDA · Oksijen ölçümünün sınırları', url: 'https://www.fda.gov/medical-devices/products-and-medical-procedures/pulse-oximeters' } },
  hrv: { label: 'Kalp hızı değişkenliği (HRV)', unit: 'ms', organ: 'heart', terms: /hrv|değişkenli|degiskenli|atımlar? arası/i,
    source: { title: 'ABD Gaziler Bakanlığı · HRV', url: 'https://www.va.gov/WHOLEHEALTHLIBRARY/docs/Heart-Rate-Variability-and-Arrhythmias.pdf' } },
} as const;

export type TelemetryChannel = keyof typeof telemetryChannels;
export type TelemetryOrgan = (typeof telemetryChannels)[TelemetryChannel]['organ'];

export const telemetryOrgans = {
  heart: { name: 'Kalp', detail: 'Temsili kalp ve dolaşım görünümü' },
  lungs: { name: 'Akciğerler', detail: 'Temsili akciğer ve oksijenlenme görünümü' },
} as const;

export function isTelemetryChannel(value: unknown): value is TelemetryChannel {
  return typeof value === 'string' && Object.hasOwn(telemetryChannels, value);
}

export function getTelemetryOrgan(metrics: ReadonlyArray<{ channel: TelemetryChannel }>, question = '') {
  const metric = metrics.find(({ channel }) => telemetryChannels[channel].terms.test(question)) ?? metrics[0];
  return metric && telemetryChannels[metric.channel].organ;
}
