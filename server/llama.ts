import { readScenePreset, scenePresets } from '../src/v2/scenePresets.ts';

export const llamaModel = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export type Message = { role: 'user' | 'assistant' | 'system'; content: string };
export type WorkersAI = {
  run(model: typeof llamaModel, input: {
    messages: Message[];
    max_tokens: number;
    temperature: number;
    tools?: typeof sceneTool[];
  }): Promise<unknown>;
};

const sceneTool = {
  name: 'show_scene',
  description: 'Offer a model view only if the user asks to see a 3D model for a matching atlas case.',
  parameters: {
    type: 'object',
    properties: { preset: { type: 'string', enum: Object.keys(scenePresets) } },
    required: ['preset'],
  },
};

function requestedPreset(result: object) {
  if (!('tool_calls' in result) || !Array.isArray(result.tool_calls)) return;
  for (const call of result.tool_calls) {
    if (call?.name === sceneTool.name) return readScenePreset(call.arguments?.preset);
  }
}

function asksForScene(question: string) {
  const text = question.toLocaleLowerCase('tr');
  return /göster|\bshow\b|\bvisuali[sz]e\b/.test(text) ||
    (/(?:model|görünüm|sahne|3b|3d|kapak kesiti)/.test(text) && /\baç|\bopen\b/.test(text));
}

export async function generateWithLlama(ai: WorkersAI, messages: Message[], maxTokens: number, caseIds: string[]) {
  const latest = messages.at(-1);
  const presets = latest?.role === 'user' && asksForScene(latest.content)
    ? Object.entries(scenePresets).filter(([, scene]) => caseIds.includes(scene.model)).map(([id]) => id)
    : [];
  const tool = {
    ...sceneTool, parameters: { ...sceneTool.parameters, properties: { preset: { type: 'string', enum: presets } } },
  };
  const input = { messages, max_tokens: maxTokens, temperature: .2 };
  let result = await ai.run(llamaModel, { ...input, ...(presets.length ? { tools: [tool] } : {}) });
  const suggested = result && typeof result === 'object' ? requestedPreset(result) : undefined;
  const scene = suggested && presets.includes(suggested) ? suggested : undefined;
  if (scene) {
    result = await ai.run(llamaModel, {
      ...input,
      messages: [{ role: 'system', content: messages[0].content +
        '\nArayüz şu 3B görünüme giden bir düğme gösterecek: ' + scenePresets[scene].title +
        '. Son paragrafta görünümde kullanıcının hangi anatomik yapı veya değişime bakacağını bir cümleyle açıkla.' }, ...messages.slice(1)],
    });
  }
  if (!result || typeof result !== 'object' || !('response' in result) ||
    typeof result.response !== 'string' || !result.response.trim()) throw new Error('Llama did not return text');
  return { text: result.response.trim(), scene };
}
