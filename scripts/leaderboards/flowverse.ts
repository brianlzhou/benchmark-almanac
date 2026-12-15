import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.43.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini-Pro': 'Gemini-Pro (version unspecified)',
  'Gemini-2.5-pro': 'Gemini 2.5 Pro',
};

const board: Leaderboard = {
  benchmark: 'flowverse',
  static: 'paper',
  url: 'https://arxiv.org/abs/2503.16549',
  feed: FEED,
  terms: 'Table 13 (full results table) from the FlowVerse ACL 2026 paper (2026.acl-long.43, ACL Anthology, CC BY 4.0).',
  headline: 'Overall final-answer accuracy (All Acc, %) across all six problem versions on FlowVerse from Table 13, with per-version Acc in parts and FlowVerse-CoT-E overall score in stats.',
  harnesses: 'system',
  parts: {
    textCentric: { name: 'Text Centric', group: 'Problem Version', unit: '%' },
    textLimited: { name: 'Text Limited', group: 'Problem Version', unit: '%' },
    textPlus: { name: 'Text Plus', group: 'Problem Version', unit: '%' },
    visionDense: { name: 'Vision Dense', group: 'Problem Version', unit: '%' },
    visionCentric: { name: 'Vision Centric', group: 'Problem Version', unit: '%' },
    visionPrimary: { name: 'Vision Primary', group: 'Problem Version', unit: '%' },
  },
  stats: {
    allCotE: { name: 'Overall CoT-E Score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 13:\s*Mathematical Evaluation on Six Problem Versions in FlowVerse/,
      /Table 14:\s*Full Ablation Analysis/i,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-⋆†]+)\s+((?:(?:\d+\.\d+|[–-])\s+){13}(?:\d+\.\d+|[–-]))\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].replace(/[†‡]+$/g, '').trim();
      if (isRefRow(rawName)) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 14) continue;
      const numAt = (i: number) => (/^[–-]$/.test(toks[i]) ? undefined : Number(toks[i]));
      const allCotE = numAt(0);
      const allAcc = numAt(1);
      if (allAcc === undefined) continue;

      let harness: string | undefined;
      let modelRaw = rawName;
      if (rawName.startsWith('MathFlow⋆')) {
        harness = 'MathFlow';
        modelRaw = rawName.slice('MathFlow⋆'.length).trim();
      }
      const mapped = MODEL_MAP[modelRaw] ?? modelRaw;
      const metrics: Record<string, number> = {};
      if (allCotE !== undefined) metrics.allCotE = allCotE;
      const partPairs: [string, number][] = [
        ['textCentric', 3],
        ['textLimited', 5],
        ['textPlus', 7],
        ['visionDense', 9],
        ['visionCentric', 11],
        ['visionPrimary', 13],
      ];
      for (const [k, idx] of partPairs) {
        const v = numAt(idx);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: guardSnapshot(mapped),
        harness,
        score: allAcc,
        metrics,
      });
    }
    if (rows.length !== 20) throw new Error(`flowverse: expected 20 rows from Table 13, got ${rows.length}`);
    return rows;
  },
};

export default board;
