// Veris publishes the index and three reliability scores in separate public charts.
// The wage weights and penalties mean that the index is not the mean of those scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://veris.ai/leaderboard/vamos-index';
const parts = { debt: 'Debt Collection', billing: 'VAmoS Billing', banking: 'Veris Tau-Voice Banking' };

// The component charts omit configuration labels. Check the reported configuration
// before joining their scores by name, particularly the two multi-model agents.
const terra = 'GPT-5.6 Terra, medium (default)';
const configurations = new Map([
  ['Gemini Live Duplex 1', 'Medium (default)'],
  ['GPT-Live 1.1', terra],
  ['GPT-Live 1', terra],
  ['Grok Voice 3.0', 'High'],
  ['Gemini 3.8 Live', 'Built-in reasoning (not adjustable)'],
  ['Realtime 2.1', 'Low (default)'],
  ['Gemini 4 Live', 'Minimal (default)'],
  ['Gemini 3.1 Live', 'Minimal (default)'],
]);

export function parseVamosIndex(page: string): LeaderboardRow[] {
  const html = page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const panels = html.split(/<div class="abars(?: withsub)?" role="list">/);
  const first = '<div class="abars withsub" role="list">';
  if (panels.length !== 5 || !panels[0].includes('The VAmoS Index, out of 1,000') ||
      html.indexOf(first) !== panels[0].length || html.lastIndexOf(first) !== panels[0].length ||
      Object.values(parts).some((name, i) => !panels[i + 1].endsWith('<h4>' + name + '</h4>')))
    throw new Error('VAmoS Index panel structure changed');

  const scores = panels.slice(1).map((p, i) => {
    const map = new Map<string, number>();
    const re = /<span class="abname"><svg[^>]*>(?:(?!<\/svg>)[\s\S])*<\/svg><span>([^<]+)(?:<small class="absub">([^<]+)<\/small>)?<\/span><\/span><span class="abtrack"><i[^>]*><\/i><span class="abval">(\d+)<\/span>/g;
    for (const [, model, subtitle, value] of p.matchAll(re)) {
      const expected = configurations.get(model);
      if (!expected || subtitle !== (i === 0 ? expected : undefined))
        throw new Error('Review the VAmoS configuration for ' + model);
      if (map.has(model) || +value > 1000) throw new Error('Invalid VAmoS Index entry: ' + model);
      map.set(model, +value);
    }
    if (map.size !== configurations.size || map.size !== (p.match(/class="abval"/g) ?? []).length ||
        map.size !== (p.match(/class="abname"/g) ?? []).length || map.size !== (p.match(/class="abrow\b/g) ?? []).length)
      throw new Error('Incomplete VAmoS panel');
    return map;
  });
  return Array.from(scores[0], ([model, score]) => {
    const debt = scores[1].get(model), billing = scores[2].get(model), banking = scores[3].get(model);
    if (debt == null || billing == null || banking == null) throw new Error('Incomplete VAmoS agent: ' + model);
    const setting = configurations.get(model)!;
    return { model, score, trials: 3, metrics: { debt, billing, banking },
      ...(setting === terra ? { setting: 'GPT-5.6 Terra (medium)', models: [model, 'GPT-5.6 Terra'] } : { setting }) };
  });
}

const board: Leaderboard = {
  benchmark: 'vamos-index', url, feed: url,
  terms: 'Veris publishes the four charts on the public leaderboard. Its robots.txt permits this path. https://veris.ai/terms-and-conditions',
  parts,
  aliases: { 'Gemini 3.1 Live': 'gemini-3-1-flash-live', 'Realtime 2.1': 'gpt-realtime-2-1' },
  async fetch() { return parseVamosIndex(await fetchText(url)); },
};
export default board;
