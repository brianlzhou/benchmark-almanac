// MLLM-as-a-Judge (arXiv:2402.04788, ICML 2024 Oral): evaluating MLLMs as judges against human preferences
// across 14 vision-language datasets. Reads the complete 10-model evaluation table (Table 4) on mllm-judge.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const PAGE = 'https://mllm-judge.github.io/';

const pct = (s: string | undefined) => {
  const n = Number(s?.trim());
  return Number.isFinite(n) ? Math.round(n * 1000) / 10 : undefined;
};
const num = (s: string | undefined) => {
  const n = Number(s?.trim());
  return Number.isFinite(n) ? n : undefined;
};

const board: Leaderboard = {
  benchmark: 'mllm-as-a-judge',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (Table 4 full 10-model evaluation)`,
  terms: 'Official MLLM-as-a-Judge project website publishes the full ICML 2024 paper evaluation tables.',
  headline: 'Average Pair Comparison accuracy without ties across 14 datasets (%). Pair with Ties, Scoring Evaluation Pearson correlation and Batch Ranking edit distance are stored alongside.',
  aliases: {
    'GPT-4V': 'gpt-4v',
    'Gemini-Pro': 'gemini-1-0-pro-vision',
    'Qwen-vl-max': 'qwen-vl-max',
    'Qwen-vl-plus': 'qwen-vl-plus',
    'Qwen-vl-chat': 'qwen-vl-chat',
    'LLaVA-1.6-34b': 'llava-v1-6-34b',
    'LLaVA-1.6-13b': 'llava-v1-6-vicuna-13b',
    'LLaVA-1.5-13b': 'llava-v1-5-13b',
  },
  stats: {
    reportedModelSize: { name: 'Model size in the source table', unit: 'billions', note: 'The catalog reports 33B for the entry named LLaVA-1.6-7b.' },
    pairWithTie: { name: 'Pair Comparison (with ties)', unit: '%', better: 'higher' },
    scorePearson: { name: 'Scoring Evaluation (Pearson)', unit: 'score', better: 'higher' },
    batchEditDist: { name: 'Batch Ranking (edit distance)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tbls = tables(html);
    // Find the full 10-model table (45 rows, has Score, Pair w. Tie, Pair w.o. Tie, Batch and Qwen-vl-chat)
    const full = tbls.find((t) => t.length >= 40 && t.some((r) => r.some((c) => c.text.includes('Qwen-vl-chat'))));
    if (!full) throw new Error('MLLM-as-a-Judge full evaluation table not found');

    const catalog = tbls.find(t => t[0]?.[1]?.text === 'Model Size');
    const sizes = new Map<string, number>();
    for (const row of catalog?.slice(1) ?? []) {
      const size = row[1]?.text.match(/^(\d+(?:\.\d+)?)b$/i);
      const key = row[0]?.text.toLowerCase();
      if (!key || !size) continue;
      if (sizes.has(key)) throw new Error('Duplicate MLLM size label');
      sizes.set(key, Number(size[1]));
    }
    type Acc = { pairWoTie?: number; pairWTie?: number; scorePearson?: number; batchEditDist?: number; setting?: string };
    const byModel = new Map<string, Acc>();
    let section = '';

    for (const r of full.slice(2)) {
      const cells = r.map((c) => c.text.trim());
      let offset = 0;
      if (/^(Score|Pair w\. Tie|Pair w\.o\. Tie|Batch)\b/i.test(cells[0] ?? '')) {
        section = cells[0];
        offset = 1;
      }
      const rawModel = cells[offset];
      const avgCell = cells[cells.length - 1];
      if (!rawModel || !section) continue;

      const isLatest = rawModel.endsWith('*');
      const model = rawModel.replace(/\*$/, '').trim();
      const key = `${model}|${isLatest ? 'v1.0-latest' : ''}`;
      const acc = byModel.get(key) ?? (isLatest ? { setting: 'v1.0-latest' } : {});

      if (/^Pair w\.o\. Tie/i.test(section)) acc.pairWoTie = pct(avgCell);
      else if (/^Pair w\. Tie/i.test(section)) acc.pairWTie = pct(avgCell);
      else if (/^Score/i.test(section)) acc.scorePearson = num(avgCell);
      else if (/^Batch/i.test(section)) acc.batchEditDist = num(avgCell);

      byModel.set(key, acc);
    }

    const rows: LeaderboardRow[] = [];
    for (const [k, acc] of byModel) {
      if (acc.pairWoTie === undefined) continue;
      const model = k.split('|')[0];
      const metrics: Record<string, number> = {};
      const size = sizes.get(model.toLowerCase());
      if (size !== undefined) metrics.reportedModelSize = size;
      if (acc.pairWTie !== undefined) metrics.pairWithTie = acc.pairWTie;
      if (acc.scorePearson !== undefined) metrics.scorePearson = acc.scorePearson;
      if (acc.batchEditDist !== undefined) metrics.batchEditDist = acc.batchEditDist;
      rows.push({
        model,
        ...(acc.setting ? { setting: acc.setting } : {}),
        score: acc.pairWoTie,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`MLLM-as-a-Judge parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
