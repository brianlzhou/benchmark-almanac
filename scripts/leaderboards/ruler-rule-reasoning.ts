import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://ojs.aaai.org/index.php/AAAI/article/download/40714/44675';

const MODELS = ['InternLM2.5-7B', 'Qwen3-8B', 'GLM-Z1-9B', 'Qwen3-14B', 'GPT-4o (snapshot unspecified)'];

const board: Leaderboard = {
  benchmark: 'ruler-rule-reasoning',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/40714',
  feed: FEED,
  terms: 'Table 1 from the RuLER AAAI 2026 paper (AAAI Press, open access).',
  headline: 'Average composite score (1 to 10) under RAG + Few-Shot prompting across rule memorization, application, and complex reasoning (Table 1), with Vanilla and RAG averages in stats.',
  parts: {
    memorization: { name: 'Rule Memorization Comp', unit: 'score' },
    application: { name: 'Single-Rule Application Comp', unit: 'score' },
    complexReasoning: { name: 'Multi-Rule Complex Reasoning Comp', unit: 'score' },
  },
  stats: {
    vanillaAvg: { name: 'Vanilla Prompting Average', unit: 'score' },
    ragAvg: { name: 'RAG Prompting Average', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Memorization\s+Application\s+Complex Reasoning/, /Table 1:\s*Main results/, 6000);
    const byMethod: Record<string, number[][]> = { Vanilla: [], RAG: [], 'RAG + Few-Shot': [] };
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:[A-Za-z0-9.\-]+\s+)?(RAG \+ Few-Shot|Vanilla|RAG)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/);
      if (!m) continue;
      byMethod[m[1]].push(m[2].trim().split(/\s+/).map(Number));
    }
    if (byMethod['RAG + Few-Shot'].length !== 5 || byMethod.Vanilla.length !== 5 || byMethod.RAG.length !== 5) {
      throw new Error('RuLER Table 1 parse incomplete: ' + byMethod['RAG + Few-Shot'].length);
    }
    return MODELS.map((name, i) => {
      const rf = byMethod['RAG + Few-Shot'][i];
      const van = byMethod.Vanilla[i];
      const rag = byMethod.RAG[i];
      return {
        model: guardSnapshot(name),
        score: rf[11],
        metrics: {
          memorization: rf[2],
          application: rf[5],
          complexReasoning: rf[8],
          vanillaAvg: van[11],
          ragAvg: rag[11],
        },
      };
    });
  },
};

export default board;
