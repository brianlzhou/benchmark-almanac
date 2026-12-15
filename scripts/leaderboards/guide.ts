import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.25864';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Gemini-2.5-Flash') return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (s === 'Gemini-2.5-Pro') return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (s === 'GPT-4o') return 'GPT-4o (snapshot unspecified)';
  if (s === 'GPT-4o-mini') return 'GPT-4o-mini';
  if (s === 'Claude-4.5-Sonnet') return 'Claude Sonnet 4.5';
  if (s === 'Qwen3-VL-8B') return 'Qwen3-VL-8B (variant unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'guide',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Zero-shot evaluation across Behavior State Detection, Intent Prediction, Help Need Detection, and Help Content Prediction (Table 2) in GUIDE (arXiv:2603.25864, CC BY 4.0).',
  headline: 'Mean zero-shot accuracy (%) across four collaborative GUI assistance tasks (Behavior State Detection, Intent Prediction, Help Need Detection, and Help Content Prediction), with ground-truth context-augmented mean accuracy in stats.',
  parts: {
    behaviorDetection: { name: 'Behavior Detection', unit: '%', better: 'higher', note: 'Behavior State Detection accuracy (%, Table 2).' },
    intentPrediction: { name: 'Intent Prediction', unit: '%', better: 'higher', note: 'Intent Prediction accuracy (%, Table 2).' },
    helpNeedDetection: { name: 'Help Need Detection', unit: '%', better: 'higher', note: 'Help Need Detection accuracy (%, Table 2).' },
    helpContentPrediction: { name: 'Help Content Prediction', unit: '%', better: 'higher', note: 'Help Content Prediction accuracy (%, Table 2).' },
  },
  stats: {
    contextAugmentedMean: { name: 'Context-Augmented Mean', unit: '%', better: 'higher', note: 'Mean accuracy (%) when provided ground-truth prior behavior state and intent context (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Evaluation results on accuracy across/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 11) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const b0 = num(r[1]), b1 = num(r[2]);
      const i0 = num(r[3]), i1 = num(r[4]);
      const hn0 = num(r[5]), hn2 = num(r[7]);
      const hc0 = num(r[8]), hc2 = num(r[10]);
      if (b0 == null || i0 == null || hn0 == null || hc0 == null) continue;
      const model = normModel(raw);

      const metrics: Record<string, number> = {
        behaviorDetection: b0,
        intentPrediction: i0,
        helpNeedDetection: hn0,
        helpContentPrediction: hc0,
      };
      if (b1 != null && i1 != null && hn2 != null && hc2 != null) {
        metrics.contextAugmentedMean = Math.round(((b1 + i1 + hn2 + hc2) / 4) * 100) / 100;
      }

      entries.push({
        model,
        score: Math.round(((b0 + i0 + hn0 + hc0) / 4) * 100) / 100,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
