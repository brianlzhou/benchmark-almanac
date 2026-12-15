import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.02778';

const MODEL_MAP: Record<string, string> = {
  'Claude-4.5-Sonnet': 'Claude Sonnet 4.5',
  'Claude-4-Opus': 'Claude Opus 4',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'GPT-o3': 'o3',
  'Llama-4-Scout-17B-16E': 'Llama 4 Scout',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'GLM-4.1V-Thinking': 'GLM-4.1V-9B-Thinking',
};

export default {
  benchmark: 'vcode',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VCode (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  harnesses: 'system',
  parts: {
    mmVet: { name: 'MM-Vet', group: 'Suite' },
    mmmu: { name: 'MMMU', group: 'Suite' },
    cvBench: { name: 'CV-Bench', group: 'Suite' },
    cvBench2d: { name: 'CV-Bench 2D', group: 'CV-Bench' },
    cvBench3d: { name: 'CV-Bench 3D', group: 'CV-Bench' },
    mmVetRec: { name: 'MM-Vet Recognition', group: 'MM-Vet' },
    mmVetOcr: { name: 'MM-Vet OCR', group: 'MM-Vet' },
    mmVetKnow: { name: 'MM-Vet Knowledge', group: 'MM-Vet' },
    mmVetGen: { name: 'MM-Vet Generation', group: 'MM-Vet' },
    mmVetSpat: { name: 'MM-Vet Spatial', group: 'MM-Vet' },
    mmVetMath: { name: 'MM-Vet Math', group: 'MM-Vet' },
  },
  stats: {
    successRate: { name: 'SVG Render Success Rate', unit: '%', better: 'higher' },
    siglip: { name: 'SigLIP Score', unit: 'score', better: 'higher' },
    codeTokens: { name: 'Average SVG Code Tokens', unit: 'thousands', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Main results on VCode/i.test(x.caption));
    if (!t) throw new Error('vcode: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Orig\.\s*Image/i.test(raw)) continue;
      const overall = firstNum(r[15]);
      if (overall === undefined) continue;

      let modelRaw = raw;
      let harness: string | undefined;
      const vcM = raw.match(/^VCoder\s*\(([^)]+)\)$/i);
      if (vcM) {
        harness = 'VCoder';
        modelRaw = vcM[1].trim();
      }

      const metrics: Record<string, number> = {};
      const colMap: [string, number][] = [
        ['successRate', 1],
        ['siglip', 2],
        ['codeTokens', 3],
        ['mmVetRec', 4],
        ['mmVetOcr', 5],
        ['mmVetKnow', 6],
        ['mmVetGen', 7],
        ['mmVetSpat', 8],
        ['mmVetMath', 9],
        ['mmVet', 10],
        ['mmmu', 11],
        ['cvBench2d', 12],
        ['cvBench3d', 13],
        ['cvBench', 14],
      ];
      for (const [k, idx] of colMap) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      rows.push({
        model: guardSnapshot(MODEL_MAP[modelRaw] ?? modelRaw),
        ...(harness ? { harness } : {}),
        score: round(overall, 2),
        metrics,
      });
    }
    if (rows.length < 23) throw new Error(`vcode: expected >=23 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
