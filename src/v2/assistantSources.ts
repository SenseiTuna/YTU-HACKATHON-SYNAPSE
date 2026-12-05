export type AssistantSource = { title: string; url: string; end?: number };

function readSources(value: unknown): AssistantSource[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((source: Partial<AssistantSource> | null) => {
    if (!source || typeof source.title !== 'string' || typeof source.url !== 'string' || !/^https:\/\//i.test(source.url)) return [];
    return [{ title: source.title, url: source.url, end: Number.isInteger(source.end) ? source.end : undefined }];
  });
}

export function groupAssistantSources(text: string, sources: unknown, furtherReading: unknown) {
  const length = Array.from(text).length;
  const inline = readSources(sources)
    .filter((source): source is AssistantSource & { end: number } => source.end !== undefined && source.end > 0 && source.end <= length)
    .sort((first, second) => first.end - second.end);
  const cited = new Map<string, AssistantSource & { number: number }>();
  const positions = inline.map(source => {
    const existing = cited.get(source.url);
    const number = existing?.number ?? cited.size + 1;
    if (!existing) cited.set(source.url, { title: source.title, url: source.url, number });
    return { ...source, number };
  });
  const reading = new Map<string, AssistantSource>();
  for (const { title, url } of [...readSources(furtherReading), ...readSources(sources)]) {
    // Older stored answers include supplemental links in the same array.
    if (!cited.has(url) && !reading.has(url)) reading.set(url, { title, url });
  }
  return { positions, cited: [...cited.values()], furtherReading: [...reading.values()] };
}
