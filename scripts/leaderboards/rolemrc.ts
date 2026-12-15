// RoleMRC (arXiv:2502.11387, Tables 9 and 3): multi-turn role-playing and instruction-following
// benchmark reporting mean LLM-as-a-judge accuracy (%) across five dimensions (Table 9), with
// BLEU, ROUGE-L, METEOR, and BERTScore F1 from Table 3 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2502.11387';
const r2 = (v: number) => Math.round(v * 100) / 100;

function normModel(raw: string): string {
  return raw
    .trim()
    .replace(/^LlaMA/i, 'LLaMA')
    .replace(/^Humanish-Llama3\.1-8B$/i, 'Humanish-Llama-3.1-8B');
}

const board: Leaderboard = {
  benchmark: 'rolemrc',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.11387',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean LLM-as-a-judge pass rate (%) across five RoleMRC evaluation dimensions from Table 9, with Table 3 automatic metrics in stats.',
  parts: {
    knowledgeBoundary: 'Knowledge Boundary',
    roleStyle: 'Role Style',
    multiTurn: 'Multi-turn Instructions',
    nested: 'Nested Instructions',
    prioritized: 'Prioritized Instructions',
  },
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    bertScoreF1: { name: 'BERTScore F1', unit: 'score', better: 'higher' },
  },
  aliases: {
    'LLaMA3.1-8B-Instruct': 'llama-3-1-8b',
    'LLaMA3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html);
    const tJudge = tables.find(
      (t) => t.length >= 13 && t[0]?.[0] === 'Model' && /Knowledge Boundary/i.test(t[0]?.[1] ?? '') && /Prioritized/i.test(t[0]?.[5] ?? ''),
    );
    const tRef = tables.find(
      (t) => t.length >= 13 && t[0]?.[0] === 'Models' && /BERTScore/i.test(t[0]?.[7] ?? ''),
    );
    if (!tJudge) throw new Error('RoleMRC Table 9 not found');

    const refMap = new Map<string, { bleu?: number; rougeL?: number; meteor?: number; bertScoreF1?: number }>();
    if (tRef) {
      for (const r of tRef.slice(1)) {
        const key = normModel(r[0] ?? '').toLowerCase();
        if (!key) continue;
        refMap.set(key, {
          bleu: num(r[1]),
          rougeL: num(r[4]),
          meteor: num(r[6]),
          bertScoreF1: num(r[7]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tJudge.slice(1)) {
      const model = normModel(r[0] ?? '');
      const vals = [1, 2, 3, 4, 5].map((i) => num(r[i]));
      if (!model || vals.some((v) => v === undefined)) continue;
      const [kb, rs, mt, ns, pr] = vals as number[];
      const metrics: Record<string, number> = {
        knowledgeBoundary: kb,
        roleStyle: rs,
        multiTurn: mt,
        nested: ns,
        prioritized: pr,
      };
      const ref = refMap.get(model.toLowerCase());
      if (ref?.bleu !== undefined) metrics.bleu = ref.bleu;
      if (ref?.rougeL !== undefined) metrics.rougeL = ref.rougeL;
      if (ref?.meteor !== undefined) metrics.meteor = ref.meteor;
      if (ref?.bertScoreF1 !== undefined) metrics.bertScoreF1 = ref.bertScoreF1;
      rows.push({
        model,
        score: r2((kb + rs + mt + ns + pr) / 5),
        metrics,
      });
    }
    return checked(rows, 13);
  },
};

export default board;
