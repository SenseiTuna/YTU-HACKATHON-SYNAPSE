import { findCaseScene, findFocusedScene, readScenePreset, scenePresets } from '../src/v2/scenePresets.ts';
import { declinesScene } from '../src/v2/caseMatching.ts';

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

function asksForScene(text: string) {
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
  const question = latest?.content.toLocaleLowerCase('tr') ?? '';
  const presets = latest?.role === 'user' && !declinesScene(question)
    ? caseIds.flatMap(id => {
      const scene = namedCase || asksForScene(question) ? findCaseScene(id, question) : findFocusedScene(id, question);
      return scene ? [scene.id] : [];
    }) : [];
  const tool = {
    ...sceneTool, parameters: { ...sceneTool.parameters, properties: { preset: { type: 'string', enum: presets } } },
  };
  const defaultScene = presets.length === 1 ? presets[0] : undefined;
  const groundedMessages: Message[] = defaultScene ? [{ role: 'system', content: messages[0].content +
    '\nArayüzde açılan anatomik odak: ' + (scenePresets[defaultScene].focus ?? scenePresets[defaultScene].title) +
    '. Açıklamayı kullanıcının sorusuna ve bu odakta görülen anatomik değişime bağla.' }, ...messages.slice(1)] : messages;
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
