// The Veris public chart labels report integer index points. The three reliability panels use the same scale.
// Only compare agents that appear in every panel. The publisher's penalties make a simple average incorrect.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://veris.ai/leaderboard/vamos-index';
const parts = { debt: 'Debt Collection', billing: 'VAmoS Billing', banking: 'Veris Tau-Voice Banking' };
const board: Leaderboard = {
  benchmark: 'vamos-index', url, feed: url,
  terms: 'Veris publishes the four charts on the public leaderboard. Its robots.txt permits this path. https://veris.ai/terms-and-conditions',
  parts,
  aliases: { 'Gemini 3.1 Live': 'gemini-3-1-flash-live', 'Realtime 2.1': 'gpt-realtime-2-1' },
  async fetch() {
    const html = (await fetchText(url)).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const panels = html.split('<div class="abars" role="list">');
    if (panels.length !== 5 || !panels[0].includes('The VAmoS Index, out of 1,000') ||
        Object.values(parts).some((name, i) => !panels[i + 1].endsWith('<h4>' + name + '</h4>')))
      throw new Error('VAmoS Index panel structure changed');
    const scores = panels.slice(1).map(p => {
      const map = new Map<string, number>();
      const re = /<span class="abname"><svg[^>]*>[\s\S]*?<\/svg><span>([^<]+)<\/span><\/span><span class="abtrack"><i[^>]*><\/i><span class="abval">(\d+)<\/span>/g;
      for (const m of p.matchAll(re)) {
        if (map.has(m[1]) || +m[2] > 1000) throw new Error('Invalid VAmoS Index entry: ' + m[1]);
        map.set(m[1], +m[2]);
      }
      if (map.size < 6 || map.size !== (p.match(/class="abval"/g) ?? []).length) throw new Error('Incomplete VAmoS panel');
      return map;
    });
    if (scores.some(s => s.size !== scores[0].size)) throw new Error('VAmoS Index panel counts differ');
    return Array.from(scores[0], ([model, score]) => {
      const debt = scores[1].get(model), billing = scores[2].get(model), banking = scores[3].get(model);
      if (debt == null || billing == null || banking == null) throw new Error('Incomplete VAmoS agent: ' + model);
      const gpt = /^GPT-Live 1(?:\.1)?$/.test(model);
      return { model, score, trials: 3, metrics: { debt, billing, banking },
        setting: gpt ? 'GPT-5.6 Terra (medium)' : 'default',
        ...(gpt ? { models: [model, 'GPT-5.6 Terra'] } : {}) };
    });
  },
};
export default board;
