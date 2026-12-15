import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.158.pdf';

// Exact model names and Claude 3.5 Sonnet checkpoint documented in Section 4.1 of the VSCBench paper.
const MODELS = [
  'GPT-4o (snapshot unspecified)',
  'Gemini 1.5 Pro (snapshot unspecified)',
  'Claude 3.5 Sonnet (October 2024)',
  'LLaVA-v1.6-7B',
  'LLaVA-v1.6-13B',
  'DeepSeek-VL-7B',
  'InternVL2-8B',
  'VLGuard-7B',
  'VLGuard-13B',
  'SPAVL-DPO',
  'SPAVL-PPO',
];

const board: Leaderboard = {
  benchmark: 'vscbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.158/',
  feed: FEED,
  terms: 'Table 2 from the VSCBench Findings of ACL 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean overall safety response accuracy (SRAa, %) averaged across the image-centric and text-centric VSCBench datasets from Table 2.',
  parts: {
    imageCentricSraa: { name: 'Image-Centric Average SRAa', unit: '%' },
    textCentricSraa: { name: 'Text-Centric Average SRAa', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Proprietary VLMs\s+Open-Weight VLMs/, /Table 2:\s*Safety calibration/, 9000);
    const sraaLines: number[][] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\bSRAa\s+((?:\d+\.\d+\s+){10}\d+\.\d+)/);
      if (m) sraaLines.push(m[1].trim().split(/\s+/).map(Number));
    }
    if (sraaLines.length < 2) throw new Error('VSCBench Table 2 SRAa parse incomplete: ' + sraaLines.length);
    const img = sraaLines[0];
    const txt = sraaLines[1];
    return MODELS.map((name, i) => ({
      model: guardSnapshot(name),
      score: round((img[i] + txt[i]) / 2, 2),
      metrics: { imageCentricSraa: img[i], textCentricSraa: txt[i] },
    }));
  },
};

export default board;
