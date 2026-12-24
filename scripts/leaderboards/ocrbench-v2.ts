// The authors moved all five original v2 rounds to their archive when they
// released v2.2. The September English average remains the v2 headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const PAGE = 'https://99franklin.github.io/ocrbench_v2/legacy_v2.html';

const board: Leaderboard = {
  benchmark: 'ocrbench-v2',
  parts: {
    Recognition: { name: 'Recognition', group: 'Task type' },
    Referring: { name: 'Referring', group: 'Task type' },
    Spotting: { name: 'Spotting', group: 'Task type' },
    Extraction: { name: 'Extraction', group: 'Task type' },
    Parsing: { name: 'Parsing', group: 'Task type' },
    Calculation: { name: 'Calculation', group: 'Task type' },
    Understanding: { name: 'Understanding', group: 'Task type' },
    Reasoning: { name: 'Reasoning', group: 'Task type' },
    chinese: { name: 'Chinese', group: 'Language' },
    'chinese:Recognition': { name: 'Recognition', group: 'Chinese task type' },
    'chinese:Extraction': { name: 'Extraction', group: 'Chinese task type' },
    'chinese:Parsing': { name: 'Parsing', group: 'Chinese task type' },
    'chinese:Understanding': { name: 'Understanding', group: 'Chinese task type' },
    'chinese:Reasoning': { name: 'Reasoning', group: 'Chinese task type' },
  },
  url: PAGE,
  feed: PAGE,
  headline: 'September 2026 private English average. Chinese scores for the same systems appear by task. The archive also lists earlier rounds.',
  terms: 'Static GitHub Pages site that states no terms; the MultimodalOCR repository is MIT.',
  aliases: {
    'Gemini1.5-Pro': 'gemini-1-5-pro-sept-2024',
    'NVIDIA Nemotron 3.5 Super VL': 'nemotron-3-5-super-vl',
    'NVIDIA Nemotron 3 Nano Omni 30B A3B': 'nemotron-3-nano-omni-30b-a3b',
    'Qwen3-Omni-30B-A3B-Instruct': 'qwen3-omni-30b-a3b',
  },
  async fetch() {
    return originalOcrRows(await fetchText(PAGE));
  },
};

export function originalOcrRows(html: string): LeaderboardRow[] {
  const rounds = [...html.matchAll(/<div\b[^>]*\bid="leaderboard-(\d{4}-\d{2})"[^>]*>/g)];
  if (!html.includes('Archived Legacy OCRBench v2') ||
      rounds.map(m => m[1]).join() !== '2026-09,2026-06,2026-03,2025-09,2025-06')
    throw new Error('Review the original OCRBench v2 archive');
  const pair = tables(html.slice(rounds[0].index, rounds[1].index));
  if (pair.length !== 2) throw new Error('Missing OCRBench v2 language');
  const rows = new Map<string, LeaderboardRow>();
  const english = ['Recognition', 'Referring', 'Spotting', 'Extraction', 'Parsing', 'Calculation', 'Understanding', 'Reasoning'];
  const chinese = ['Recognition', 'Extraction', 'Parsing', 'Understanding', 'Reasoning'];
  for (const [language, [head, ...body]] of pair.entries()) {
    const columns = language ? chinese : english;
    const expected = ['Rank', 'Method', 'Venue', 'Open-source', 'LLM Size', 'Average', ...columns];
    if (head?.map(c => c.text).join('|') !== expected.join('|') || body.length !== (language ? 24 : 26))
      throw new Error('Review OCRBench v2 columns or coverage');
    const names = new Set<string>();
    for (const r of body) {
      const model = r[1]?.text.replace(/[🥇🥈🥉]/gu, '').trim();
      if (!model || names.has(model) || r.length !== expected.length) throw new Error('Invalid OCRBench v2 entry');
      names.add(model);
      const [score, ...values] = r.slice(5).map(c => {
        const v = num(c.text);
        if (!/^\d+(?:\.\d+)?$/.test(c.text) || v === undefined || v < 0 || v > 100) throw new Error('Invalid OCRBench v2 score');
        return v;
      });
      // Both the average and the component values are rounded to one decimal.
      if (Math.abs(score - values.reduce((a, b) => a + b, 0) / columns.length) > 0.100001)
        throw new Error('Review OCRBench v2 average');
      const metrics = Object.fromEntries(columns.map((name, i) => [(language ? 'chinese:' : '') + name, values[i]]));
      if (language) {
        const row = rows.get(model);
        // The three Chinese-only entries have their own table. None has an English score.
        if (row) row.metrics = { ...row.metrics, chinese: score, ...metrics };
        else if (!['MiniCPM-o-4.5', 'Claude Opus 4.6', 'MiniCPM-V-4.5-8B'].includes(model))
          throw new Error('Review Chinese-only OCRBench v2 models');
      } else {
        const size = r[4].text.match(/^(\d+(?:\.\d+)?)\s*B$/i);
        rows.set(model, { model, score, params: size ? Number(size[1]) : undefined,
          open: r[3].text === 'Yes' ? true : r[3].text === 'No' ? false : undefined, metrics, date: '2026-09-28' });
      }
    }
  }
  if ([...rows.values()].filter(r => r.metrics?.chinese !== undefined).length !== 21)
    throw new Error('OCRBench v2 language overlap changed');
  return [...rows.values()];
}

// An evaluation date does not establish a model snapshot. Preserve ambiguous names as unlisted entries.
const snapshotFetch = board.fetch;
board.fetch = async () => (await snapshotFetch()).map(r => {
  const name = r.model.replace(/^[\w.-]+\//, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (name === "kimik2thinking") return r;
  return /^(?:gpt4|gpt4o|gpt4turbo|gpt4v|chatgpt4o(?:latest)?|gpt35(?:turbo)?|gemini15(?:pro|flash)|gemini25(?:pro|flash|flashlite)|gemini20flash|claude35sonnet|deepseekr1|deepseekv3|kimik2(?:instruct)?)(?:preview|latest|thinking|thinkingmode|nonthinking)?$/.test(name) ? {...r, model: `${r.model} (snapshot unspecified)`} : r;
});
export default board;
