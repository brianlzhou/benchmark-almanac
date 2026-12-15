import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.362.pdf';

const MODEL_MAP: Record<string, string> = {
  'FLUX.1-dev': 'FLUX.1 [dev]',
  'SD3.5-Large': 'Stable Diffusion 3.5 Large',
  'Qwen-Image-2512': 'Qwen-Image (2512)',
  'GPT Image 2': 'GPT-Image-2',
  'Nano Banana': 'Gemini 3.1 Flash Image',
};

const board: Leaderboard = {
  benchmark: 'vistorybench-personality',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.362/',
  feed: FEED,
  terms: 'Table 2 from the ViStoryBench-Personality EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Personality Alignment Score (PAS) across visual storytelling sequences, comparing baseline narrative prompts with the proposed TBV visual grounding pipeline.',
  harnesses: 'system',
  stats: {
    pcs: { name: 'Personality Consistency Score', unit: 'score', better: 'higher' },
    rs: { name: 'Readability Score', unit: 'score', better: 'higher' },
    ccs: { name: 'Character Consistency Score', unit: 'score', better: 'higher' },
    pds: { name: 'Personality Drift Score', unit: 'score', better: 'lower' },
    scs: { name: 'Story Coherence Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model \/ Setting\s+PAS/,
      /Table 2:\s*Personality consistency evaluation/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([+-]?\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      let rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      let harness: string | undefined;
      if (/\+\s*TBV$/i.test(rawModel)) {
        rawModel = rawModel.replace(/\s*\+\s*TBV$/i, '').trim();
        harness = 'TBV';
      }
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score: Number(m[2]),
        metrics: {
          pcs: Number(m[3]),
          rs: Number(m[4]),
          ccs: Number(m[5]),
          pds: Number(m[6]),
          scs: Number(m[7]),
        },
      });
    }
    return rows;
  },
};

export default board;
