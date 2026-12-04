import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTelemetry, pulsePressure } from '../src/v2/telemetry.ts';
import { pathologies, pathologyCount } from '../src/v2/pathologies.ts';

test('CSV preserves empty channels and sorts measured values by timestamp', () => {
  const rows = parseTelemetry('record.csv', 'timestamp,bpm,systolic,diastolic,spo2,hrv\n2026-12-04T12:01:00Z,"148",,,98,\n2026-12-04T12:00:00Z,68,122,78,,54');
  assert.equal(rows[0].bpm, 68);
  assert.equal(rows[0].spo2, undefined);
  assert.equal(pulsePressure(rows[0]), 44);
  assert.equal(rows[1].systolic, undefined);
  assert.equal(pulsePressure(rows[1]), null);
});

test('Garmin summary CSV retains the average flag and respects quoted fields', () => {
  const [row] = parseTelemetry('Activities.csv', 'Activity Type,Date,Title,Avg HR\nRunning,2026-12-04 18:02:04,"Koşu, ikinci tur",145');
  assert.equal(row.bpm, 145);
  assert.equal(row.bpmKind, 'activity-average');
  assert.throws(() => parseTelemetry('Activities.csv', 'Date,Avg HR\n2026-02-31 18:02:04,145'), /zaman damgası/);
});

test('Apple-converted JSON normalizes saturation and merges different channels at the same instant', () => {
  const timestamp = '2026-12-04 12:00:00 +0300';
  const data = [
    { type: 'HKQuantityTypeIdentifierHeartRate', startDate: timestamp, value: 68 },
    { type: 'HKQuantityTypeIdentifierOxygenSaturation', startDate: timestamp, value: .98, unit: 'fraction' },
    { type: 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN', startDate: timestamp, value: 52, unit: 'ms' },
  ];
  assert.deepEqual(parseTelemetry('apple.json', JSON.stringify({ records: data })),
    [{ timestamp: '2026-12-04T09:00:00.000Z', bpm: 68, spo2: 98, hrv: 52 }]);
});

test('invalid data and duplicate timestamps with conflicting measurements are rejected', () => {
  const timestamp = '2026-12-04T09:00:00Z';
  assert.throws(() => parseTelemetry('bad.json', JSON.stringify([{ timestamp, spo2: 102 }])), /geçersiz/);
  assert.throws(() => parseTelemetry('bad.json', JSON.stringify([{ timestamp, bpm: 68 }, { timestamp, bpm: 91 }])), /çakışan/);
  assert.throws(() => parseTelemetry('bad.csv', 'timestamp,bpm\n' + timestamp + ',"68'), /tırnak/);
  assert.throws(() => parseTelemetry('empty.json', '[]'), /ölçüm bulunamadı/);
});

test('the catalog contains all categories and both valve variants', () => {
  assert.equal(pathologyCount, 14);
  assert.equal(new Set(pathologies.map(({ id }) => id)).size, 15);
  assert.deepEqual([0, 1, 2].map((category) => pathologies.filter((item) => item.category === category).length), [7, 4, 4]);
});
