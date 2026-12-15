import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/9273.pdf';

const ROW_MODELS = [
  'InternVL3.5-38B',
  'InternVL3.5-8B',
  'InternVL3-38B',
  'InternVL3-8B',
  'Qwen2.5-VL-32B',
  'Qwen2.5-VL-7B',
  'Qwen3-VL-32B',
  'Qwen3-VL-8B',
  'Tarsier-34B',
  'Tarsier-7B',
  'ST-LLM-7B',
  'LLaVA-Video-7B',
  'VTimeLLM-7B',
];

const board: Leaderboard = {
  benchmark: 'cook-mre',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/5187',
  feed: FEED,
  terms: 'Table 2 from the Cook-MRE ECCV 2026 paper (ECVA Open Access, CC BY 4.0).',
  headline: 'Default-condition Full Pass rate (%) requiring simultaneous mistake recognition, type classification, and correction accuracy on Cook-MRE (Table 2).',
  stats: {
    recognitionF1: { name: 'Default Recognition F1', unit: '%' },
    macroF1: { name: 'Default Macro F1', unit: '%' },
    typeAcc: { name: 'Default Type Accuracy', unit: '%' },
    correctionAcc: { name: 'Default Correction Accuracy', unit: '%' },
    hintFullPass: { name: 'Hinted Full Pass Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Main results on Cook-MRE/, /Macro F1 is only/, 3500);
    const parsed: number[][] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\b\d+B\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/);
      if (!m) continue;
      parsed.push(m[1].trim().split(/\s+/).map(Number));
    }
    if (parsed.length !== ROW_MODELS.length) {
      throw new Error('Cook-MRE Table 2 parse incomplete: ' + parsed.length);
    }
    return ROW_MODELS.map((name, i) => {
      const n = parsed[i];
      return {
        model: guardSnapshot(name),
        score: n[7],
        metrics: {
          recognitionF1: n[0],
          macroF1: n[2],
          typeAcc: n[4],
          correctionAcc: n[5],
          hintFullPass: n[8],
        },
      };
    });
  },
};

export default board;
