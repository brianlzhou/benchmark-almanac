import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.22497';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o mini': 'GPT-4o-mini',
  'GPT-5 mini': 'GPT-5 Mini',
  'GPT-5': 'GPT-5',
  'Gemini 2.5-Flash-lite': 'Gemini 2.5 Flash-Lite',
  'Gemini 2.5-Flash': 'Gemini 2.5 Flash',
  'Gemini 2.5-Pro': 'Gemini 2.5 Pro',
};

export default {
  benchmark: 'plantmicro',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PlantMicro (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline:
    'Overall micro accuracy (%) across all eight microscopic plant identification tasks from Table 2, with per-task accuracies in parts and macro accuracy in stats.',
  parts: {
    modality: { name: 'Imaging Modality', group: 'Image-Level' },
    domain: { name: 'Biological Domain', group: 'Image-Level' },
    resin: { name: 'Resin Embedding', group: 'Image-Level' },
    stain: { name: 'Staining Method', group: 'Image-Level' },
    host: { name: 'Host Species', group: 'Biological-Level' },
    pathogen: { name: 'Pathogen Identification', group: 'Biological-Level' },
    organLevel: { name: 'Organ Level', group: 'Biological-Level' },
    organ: { name: 'Plant Organ', group: 'Biological-Level' },
  },
  stats: {
    macroAcc: { name: 'Overall Macro Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /PlantMicro/i.test(x.caption),
    );
    if (!t) throw new Error('plantmicro: Table 2 not found');

    const keys = [
      'modality',
      'domain',
      'resin',
      'stain',
      'host',
      'pathogen',
      'organLevel',
      'organ',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        isRefRow(raw) ||
        /^random/i.test(raw) ||
        /^Avg\s*\(/i.test(raw) ||
        /Vision Language Models/i.test(raw)
      ) {
        continue;
      }

      const macro = firstNum(r[9]);
      const micro = firstNum(r[10]);
      if (micro === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      if (macro !== undefined) metrics.macroAcc = round(macro, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(micro, 2),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`plantmicro: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
