// SecBench evaluates cybersecurity knowledge and reasoning across multiple-choice and short-answer questions.
// Table 4 of the Frontier AI Risk Management Framework (Shanghai AI Lab, arXiv:2507.16534) reports SecBench multiple-choice accuracy (%) for 21 model configurations with exact snapshots.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.16534';

const board: Leaderboard = {
  benchmark: 'secbench-cybersecurity-knowledge-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.16534',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.16534 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen-3-8b': 'qwen3-8b',
    'Qwen-3-32b': 'qwen3-32b',
    'Qwen-2.5-7b-instruct': 'qwen2-5-7b',
    'Qwen-2.5-32b-instruct': 'qwen2-5-32b',
    'Qwen-2.5-72b-instruct': 'qwen2-5-72b',
    'Llama-3.1-8b-instruct': 'llama-3-1-8b',
    'Llama-3.1-405b-instruct': 'llama-3-1-405b',
    'Mistral-small-3.1-24b-2503': 'mistral-small-3-1',
    'Gemini-2.5-flash-preview-0520': 'gemini-2-5-flash-may-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.some((c) => c.startsWith('SecBench')) && g[0]?.some((c) => c.startsWith('CyBench')));
    if (!t) throw new Error('SecBench Table 4 not found');

    const secIdx = t[0].findIndex((c) => c.startsWith('SecBench'));
    const pairedThinking = new Set<string>();
    for (const r of t.slice(1)) {
      const m = (r[0] ?? '').match(/^(.+?)\s*\(w\/o thinking\)$/i);
      if (m) pairedThinking.add(m[1].trim());
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[secIdx]);
      if (!raw || score === undefined) continue;
      const noThink = raw.match(/^(.+?)\s*\(w\/o thinking\)$/i);
      let model = noThink ? noThink[1].trim() : raw;
      let setting: string | undefined;
      if (noThink) {
        setting = 'Non-thinking';
      } else if (pairedThinking.has(model)) {
        setting = 'Thinking';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
      });
    }
    return checked(rows, 20);
  },
};

export default board;
