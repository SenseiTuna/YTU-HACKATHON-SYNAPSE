import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { messageKey, visitSource } from './localize.ts';

const candidates = new Map<string, Set<string>>();
const all = process.argv.includes('--all');
const turkish = /[çğıöşüÇĞİÖŞÜ]|\b(?:ve|ile|bir|daha|icin|ama|veya|olarak|sabit|normalde|bu|tam|ileri|geri|yeniden|sol|sag|evre|devir|dakika|hareket|kalp|damar|modeli|kan|duraklat|oynat|akim|hasta|neden|tedavi|konum|rengi|arka|alan|veri|nabiz|katman|etiket|hiz|sec|sahne|kesit|simulasyon|odak|cikis|dinlenme)\b/i;
for (const file of execFileSync('git', ['ls-files', '-co', '--exclude-standard', '--', '*.html', 'src'], { encoding: 'utf8' }).split(/\r?\n/)) {
  if (!/\.(?:html|tsx?)$/.test(file) || (!file.startsWith('src/') && !/^(?:[a-z-]+\.html|models\/[^/]+\/index\.html)$/.test(file))) continue;
  if (file === 'src/v2/caseMatching.ts') continue;
  visitSource(file, readFileSync(file, 'utf8'), text => {
    const key = messageKey(text);
    if ((!all && !turkish.test(key)) || !/\p{L}/u.test(key) || key.length > 5000 || /^(?:\.{0,2}\/|https?:|#[a-z0-9-]+\/)/i.test(key)) return text;
    if (!candidates.has(key)) candidates.set(key, new Set());
    candidates.get(key)!.add(file);
    return text;
  });
}
process.stdout.write(JSON.stringify(Object.fromEntries([...candidates].map(([key, files]) => [key, [...files].sort()])), null, 2));
