// MMToM-QA (arXiv:2401.08743, ACL 2024 Outstanding Paper): Multimodal Theory of Mind Question Answering.
// Reads the primary Multimodal leaderboard table (600 questions: 300 Belief, 300 Goal) from the authors'
// official leaderboard page at chuanyangjin.com/mmtom-qa-leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';

const PAGE = 'https://chuanyangjin.com/mmtom-qa-leaderboard';

const board: Leaderboard = {
  benchmark: 'mmtom-qa',
  url: PAGE,
  feed: `${PAGE} (#multimodal table)`,
  terms: 'Official MMToM-QA project leaderboard page (CC BY-SA 4.0) published by the benchmark authors.',
  harnesses: 'system',
  notModels: /^Human$/i,
  aliases: {
    'LLaMA 2': 'llama-2-7b',
  },
  parts: {
    belief: { name: 'Belief inference', unit: '%', better: 'higher' },
    goal: { name: 'Goal inference', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const panel = html.match(/<div[^>]*id="multimodal"[\s\S]*?<\/table>/i)?.[0];
    if (!panel) throw new Error('MMToM-QA #multimodal table not found');
    const [tbl] = tables(panel);
    if (!tbl || tbl.length < 5) throw new Error('MMToM-QA multimodal table is empty');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      if (r.length < 5) continue;
      const cleanHtml = r[1].html
        .replace(/<span[^>]*class="(?:badge|cite)"[^>]*>[\s\S]*?<\/span>/gi, ' ');
      const rawMethod = text(cleanHtml);
      const belief = num(r[2].text);
      const goal = num(r[3].text);
      const all = num(r[4].text);
      if (!rawMethod || all === undefined) continue;

      const wrapped = rawMethod.match(/^(.+?)\s*\(w\/\s*(.+?)\)$/);
      const harness = wrapped ? wrapped[1].trim() : undefined;
      const model = wrapped ? wrapped[2].trim() : rawMethod;

      const metrics: Record<string, number> = {};
      if (belief !== undefined) metrics.belief = belief;
      if (goal !== undefined) metrics.goal = goal;

      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score: all,
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`MMToM-QA parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
