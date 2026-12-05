export const glimmerModel = 'meta/muse-glimmer-30b';
export const glimmerCompletionUrl = 'https://integrate.api.nvidia.com/v1/chat/completions';
const aorticImageUrl = 'https://pilot-assets.local/aortic-comparison.jpg';

export type GlimmerPilotEnv = {
  GLIMMER_PILOT?: string;
  NVIDIA_API_KEY?: string;
  PILOT_ASSETS?: { fetch(input: string): Promise<Response> };
};

export async function compareAorticValves(key: string, assets: NonNullable<GlimmerPilotEnv['PILOT_ASSETS']>, english: boolean) {
  const image = await assets.fetch(aorticImageUrl);
  if (!image.ok || !image.headers.get('content-type')?.startsWith('image/jpeg')) throw new Error('Pilot image unavailable');
  const bytes = new Uint8Array(await image.arrayBuffer());
  if (bytes.length < 4 || bytes.length > 128_000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Invalid pilot image');
  }
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const imageData = 'data:image/jpeg;base64,' + btoa(binary);
  const headers = { Authorization: 'Bearer ' + key, Accept: 'application/json' };
  const options = { headers, signal: AbortSignal.timeout(32_000), redirect: 'error' as const };
  let response = await fetch(glimmerCompletionUrl, {
    ...options,
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: glimmerModel,
      stream: false,
      tool_choice: 'none',
      max_tokens: 1024,
      temperature: .95,
      top_p: 1,
      reasoning_effort: 'low',
      messages: [{
        role: 'system',
        content: 'Describe only visible findings in this synthetic 3D teaching scene. Both panels show the same point in the cardiac cycle. Compare the visibly open space between the aortic valve leaflets on the left and right. If it is unclear, say so. Do not infer clinical severity, blood pressure, or patient data. Do not claim to control the application. Write one short paragraph in plain text without links.',
      }, {
        role: 'user',
        content: [
          { type: 'text', text: english
            ? 'Compare the healthy valve on the left and the narrowed valve on the right in English.'
            : 'Soldaki sağlıklı kapakla sağdaki daralmış kapağı görsele dayanarak Türkçe karşılaştır.' },
          { type: 'image_url', image_url: { url: imageData } },
        ],
      }],
    }),
  });
  if (response.status === 202) {
    const invocation = response.headers.get('NVCF-REQID');
    if (!invocation || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(invocation)) {
      throw new Error('Glimmer did not return a request ID');
    }
    const statusUrl = new URL('/v1/status/' + invocation, glimmerCompletionUrl);
    for (let attempt = 0; attempt < 4 && response.status === 202; attempt++) {
      await response.body?.cancel();
      await new Promise(resolve => setTimeout(resolve, 750));
      response = await fetch(statusUrl, options);
    }
  }
  if (response.status !== 200) throw new Error('Glimmer request failed');
  const result = await response.json() as { choices?: { message?: { content?: unknown } }[] };
  const content = result.choices?.[0]?.message?.content;
  const text = typeof content === 'string' ? content.trim() : '';
  if (!text || text.length > 1800) throw new Error('Glimmer did not return a usable answer');
  return { text, sources: [], model: glimmerModel };
}
