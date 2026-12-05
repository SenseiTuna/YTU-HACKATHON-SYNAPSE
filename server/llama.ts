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
  if (/\b(gösterme(?:den)?|açma(?:dan)?|do not (?:show|open)|don['’]t (?:show|open))\b/.test(text)) return false;
  return /model|görünüm|sahne|3b|3d|kesit|atlas|hologram/.test(text) &&
    /göster|\bshow\b|\bvisuali[sz]e\b|\baç|\bopen\b/.test(text);
}

function readText(result: unknown) {
  if (result && typeof result === 'object' && 'response' in result && typeof result.response === 'string') {
    return result.response.trim();
  }
  return '';
}

export async function generateWithLlama(ai: WorkersAI, messages: Message[], maxTokens: number, caseIds: string[], namedCase: boolean) {
  const latest = messages.at(-1);
  const presets = latest?.role === 'user' && (namedCase || asksForScene(latest.content))
    ? Object.entries(scenePresets).filter(([, scene]) => caseIds.includes(scene.model)).map(([id]) => id)
    : [];
  const tool = {
    ...sceneTool, parameters: { ...sceneTool.parameters, properties: { preset: { type: 'string', enum: presets } } },
  };
  const defaultScene = presets.length === 1 ? presets[0] : undefined;
  const groundedMessages: Message[] = defaultScene ? [{ role: 'system', content: messages[0].content +
    '\nArayüz şu 3B görünümü açabilir: ' + scenePresets[defaultScene].title +
    '. Görünümde kullanıcının hangi anatomik yapı veya değişime bakacağını kısaca açıkla.' }, ...messages.slice(1)] : messages;
  const input = { messages: groundedMessages, max_tokens: maxTokens, temperature: .2 };
  let result = await ai.run(llamaModel, { ...input, ...(presets.length ? { tools: [tool] } : {}) });
  const suggested = result && typeof result === 'object' ? requestedPreset(result) : undefined;
  const validSuggestion = suggested && presets.includes(suggested) ? suggested : undefined;
  const scene = validSuggestion ?? defaultScene;
  if (scene && (validSuggestion || !readText(result))) {
    result = await ai.run(llamaModel, input);
  }
  const text = readText(result);
  if (!text) throw new Error('Llama did not return text');
  return { text, scene };
}
