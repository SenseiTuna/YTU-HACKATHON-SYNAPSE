import type { TelemetrySample } from './telemetry';
import { telemetryChannels, type TelemetryChannel } from './telemetryChannels';
import { appLanguage } from './locale';
import type { ExplanationLevel } from './explanationLevel';
import type { AssistantSource } from './assistantSources';

const endpoint = import.meta.env.VITE_ASSISTANT_URL?.trim() || (import.meta.env.DEV ? '/api/assistant' : '');
export const assistantEnabled = Boolean(endpoint);
export const glimmerPilotEnabled = assistantEnabled && import.meta.env.VITE_GLIMMER_PILOT === '1';

const channels = Object.keys(telemetryChannels) as TelemetryChannel[];
export function summarizeTelemetry(samples: TelemetrySample[]) {
  const metrics = channels.flatMap(channel => {
    let count = 0;
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    for (const sample of samples) {
      if (channel === 'bpm' && sample.bpmKind === 'activity-average') continue;
      const value = channel === 'activityBpm'
        ? sample.bpmKind === 'activity-average' ? sample.bpm : undefined
        : sample[channel];
      if (value === undefined) continue;
      count++;
      min = Math.min(min, value);
      max = Math.max(max, value);
      sum += value;
    }
    return count ? [{ channel, count, min, max, mean: Math.round(sum / count * 10) / 10 }] : [];
  });
  return { sampleCount: samples.length, metrics };
}

export type TelemetrySummary = ReturnType<typeof summarizeTelemetry>;
export type AssistantAnswer = { text: string; sources: AssistantSource[]; furtherReading?: AssistantSource[]; scene?: string; model?: string };
export type AssistantMessage = { role: 'user' | 'assistant'; content: string };
type AssistantRequest = { kind: 'chat'; caseId?: string; messages: AssistantMessage[]; explanationLevel: ExplanationLevel; telemetry?: TelemetrySummary }
  | { kind: 'review'; telemetry: TelemetrySummary }
  | { kind: 'glimmer-pilot' };

export async function askAssistant(body: AssistantRequest, signal: AbortSignal): Promise<AssistantAnswer> {
  if (!endpoint) throw new Error('Asistan bağlantısı henüz yapılandırılmadı.');
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, locale: appLanguage }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(45_000)]),
  });
  if (!response.ok) {
    if (body.kind === 'glimmer-pilot' && response.status === 503) {
      throw new Error('Muse Glimmer bağlantısı henüz yapılandırılmadı.');
    }
    if (body.kind === 'glimmer-pilot' && response.status !== 429) {
      throw new Error('Muse Glimmer görsel karşılaştırmayı tamamlayamadı.');
    }
    if (response.status === 429) throw new Error('İstek sınırına ulaşıldı. Bir dakika sonra tekrar dene.');
    throw new Error('Asistandan yanıt alınamadı. Biraz sonra tekrar dene.');
  }
  return response.json() as Promise<AssistantAnswer>;
}
