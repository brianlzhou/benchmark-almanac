import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function mapSciImpactModel(raw: string): string {
  const s = raw.trim();
  if (/^SFT-LLaMA-3\.2-3B$/i.test(s)) return 'SciImpact-SFT-Llama-3.2-3B';
  if (/^SFT-Qwen3-4B$/i.test(s)) return 'SciImpact-SFT-Qwen3-4B';
  if (/^Ministral-3-3B$/i.test(s)) return 'Ministral 3 3B Instruct';
  if (/^Nemotron-3-Nano-30B$/i.test(s)) return 'Nemotron 3 Nano 30B-A3B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'sciimpact',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.17141',
  feed: 'https://arxiv.org/html/2604.17141',
  terms: 'Table 4 from the SciImpact paper (arXiv:2604.17141, CC BY 4.0).',
  headline: 'Average pairwise scientific impact prediction accuracy (scaled to %) across seven impact dimensions.',
  parts: {
    citation: 'Citation',
    award: 'Award',
    patent: 'Patent',
    media: 'Media',
    code: 'Code',
    dataset: 'Dataset',
    modelDim: 'Model',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.17141');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Pairwise prediction accuracy of different models across 7 impact dimensions/i.test(x.caption));
    if (!t) throw new Error('SciImpact Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /(?:Closed-Source|Open-Source|Fine-Tuned)\s+Models/i.test(name) || isRefRow(name)) continue;
      const citation = firstNum(r[1]);
      const award = firstNum(r[2]);
      const patent = firstNum(r[3]);
      const media = firstNum(r[4]);
      const code = firstNum(r[5]);
      const dataset = firstNum(r[6]);
      const modelDim = firstNum(r[7]);
      const avg = firstNum(r[8]);
      if (avg === undefined) continue;
      rows.push({
        model: mapSciImpactModel(name),
        score: round(avg * 100, 1),
        metrics: {
          ...(citation !== undefined ? { citation: round(citation * 100, 1) } : {}),
          ...(award !== undefined ? { award: round(award * 100, 1) } : {}),
          ...(patent !== undefined ? { patent: round(patent * 100, 1) } : {}),
          ...(media !== undefined ? { media: round(media * 100, 1) } : {}),
          ...(code !== undefined ? { code: round(code * 100, 1) } : {}),
          ...(dataset !== undefined ? { dataset: round(dataset * 100, 1) } : {}),
          ...(modelDim !== undefined ? { modelDim: round(modelDim * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
