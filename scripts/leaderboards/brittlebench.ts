import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2603.13285';

// Table 2 uses shortened labels for Qwen3 and Llama 3.x models that the paper names explicitly in Section 3/5.
const MODELS: Record<string, string> = {
  'Claude Opus 4.5': 'Claude Opus 4.5',
  'GPT-5': 'GPT-5',
  'Qwen-32b': 'Qwen3-32B',
  'Qwen-8b': 'Qwen3-8B',
  'Qwen-4b': 'Qwen3-4B',
  'Llama3.3-70b': 'Llama-3.3-70B',
  'Llama3.1-70b': 'Llama-3.1-70B',
  'Llama3.1-8b': 'Llama-3.1-8B',
};

function check(ok: unknown, msg = 'Brittlebench paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^-?\d+(?:\.\d+)?$/.test(t), `Brittlebench unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'brittlebench',
  static: 'paper',
  url: `${feed}#S5.T2`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Mean accuracy drop (Delta Drop) in percentage points averaged across four perturbation categories and six multiple-choice benchmarks in the 0-shot setting (Table 2). Lower is better.',
  parts: {
    wordDrop: { name: 'Word-level perturbations', unit: '%', better: 'lower' },
    paddingDrop: { name: 'Prompt padding', unit: '%', better: 'lower' },
    augmentationDrop: { name: 'Prompt augmentation', unit: '%', better: 'lower' },
    paraphrasingDrop: { name: 'Paraphrasing', unit: '%', better: 'lower' },
  },
  stats: {
    range: { name: 'Average perturbation range', unit: '%', better: 'lower', note: 'Mean best-minus-worst perturbation spread across the four groups.' },
    wordRange: { name: 'Word-level range', unit: '%', better: 'lower' },
    paddingRange: { name: 'Prompt padding range', unit: '%', better: 'lower' },
    augmentationRange: { name: 'Prompt augmentation range', unit: '%', better: 'lower' },
    paraphrasingRange: { name: 'Paraphrasing range', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('Brittlebench') && html.includes('Qwen3-32B'));
    const fig = /<figure\b[^>]*\bid="S5\.T2"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'Brittlebench Table 2 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 12 && g[0].length === 11, `Brittlebench Table 2 shape ${g.length}x${g[0]?.length}`);
    check(g[0][0] === 'Model' && g[0][1].startsWith('Word-level') && g[0][9] === 'Average');
    check(g[2][0] === 'Commercial Frontier Models' && g[5][0] === 'Open-Weight Models');

    const rows: LeaderboardRow[] = [];
    for (let i = 3; i < g.length; i++) {
      if (i === 5) continue;
      const rawName = g[i][0].trim();
      const model = MODELS[rawName];
      check(model, `Brittlebench unexpected model row: ${rawName}`);
      const open = i > 5;
      const [wordDrop, wordRange, paddingDrop, paddingRange, augmentationDrop, augmentationRange, paraphrasingDrop, paraphrasingRange, score, range] = g[i].slice(1).map(num);
      const meanDrop = (wordDrop + paddingDrop + augmentationDrop + paraphrasingDrop) / 4;
      const meanRange = (wordRange + paddingRange + augmentationRange + paraphrasingRange) / 4;
      check(Math.abs(score - meanDrop) <= 0.015, `Brittlebench drop mean mismatch for ${model}`);
      check(Math.abs(range - meanRange) <= 0.015, `Brittlebench range mean mismatch for ${model}`);
      rows.push({
        model,
        setting: '0-shot',
        open,
        score,
        metrics: {
          wordDrop,
          paddingDrop,
          augmentationDrop,
          paraphrasingDrop,
          range,
          wordRange,
          paddingRange,
          augmentationRange,
          paraphrasingRange,
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
