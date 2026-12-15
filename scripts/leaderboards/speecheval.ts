// The source reports no overall score. The headline is the plain mean of the 3 parts, computed by this importer.
// SpeechEval evaluates speech models on Quality Assessment, Quality Comparison, and Improvement Suggestion.
// Table 4 reports LLM-judge score (LScore), SBERT, and FENSE similarity across all three tasks for eight models.
// The headline is the plain mean of LScore across the three tasks, with task LScores in parts and mean SBERT and FENSE in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.349.pdf';

const mean3 = (a: number, b: number, c: number) => Number(((a + b + c) / 3).toFixed(3));

const board: Leaderboard = {
  benchmark: 'speecheval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.349/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.349/.',
  headline: 'The paper reports no overall score, so this is the plain mean of LScore across Quality Assessment, Quality Comparison, and Improvement Suggestion in Table 4.',
  aliases: {
    'Qwen2-Audio-7B': 'qwen2-audio-7b-instruct',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
  },
  parts: {
    assessment: { name: 'Quality Assessment LScore', unit: 'score', better: 'higher' },
    comparison: { name: 'Quality Comparison LScore', unit: 'score', better: 'higher' },
    improvement: { name: 'Improvement Suggestion LScore', unit: 'score', better: 'higher' },
  },
  stats: {
    sbert: { name: 'Mean SBERT similarity', unit: 'score', better: 'higher' },
    fense: { name: 'Mean FENSE similarity', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 4: Performance of different models')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Quality Assessment') || !section.includes('SQ-LLM')) {
      throw new Error('Missing Table 4 in SpeechEval paper');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-+ ()]+?)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/);
      if (!m) continue;
      let model = m[1].trim();
      let setting: string | undefined;
      if (model === 'FT Qwen2-Audio-7B') {
        model = 'Qwen2-Audio-7B';
        setting = 'Fine-tuned';
      } else if (model === 'SQ-LLM (OURS)') {
        model = 'SQ-LLM';
      }
      const [aL, aS, aF, cL, cS, cF, iL, iS, iF] = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: mean3(aL, cL, iL),
        metrics: {
          assessment: aL,
          comparison: cL,
          improvement: iL,
          sbert: mean3(aS, cS, iS),
          fense: mean3(aF, cF, iF),
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
