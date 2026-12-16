import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// arXiv nests Table 2 inside Table 1. The parser gives both grids the
// enclosing anchor. Their digests distinguish them. Both use all 50 tasks.
const panel = { anchor: 'S5.SS2.SSS0.Px1.tab1', figureDigest: 'e221f80b9e401867a55f' };

export default publishedArxiv({
  benchmark: 'video2reportbench',
  paper: '2612.21700',
  terms: PAPER_TERMS,
  headline:
    'Tables 1 and 2 count the share of 50 study requests that produced a report. The authors sampled 50 of 240 collections. EVA uses one model for memory and writing. The three adapted baselines use Qwen3.8-27B and retrieve transcripts only. Separate tables assess report quality.',
  harnesses: 'system',
  aliases: {
    'Mistral-Small-4-119B': 'mistral-small-4',
  },
  blocks: [
    {
      ...panel,
      digest: '04610537db429827ef21',
      model: 0,
      score: 1,
      rows: [3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      setting: 'Videos and transcripts',
      harness: 'Educational Video Agent (EVA)',
    },
    {
      ...panel,
      digest: '918f7b2d9363d2a6f30c',
      model: 0,
      score: 1,
      rows: [2, 3, 4],
      names: { 2: 'Qwen3.8-27B', 3: 'Qwen3.8-27B', 4: 'Qwen3.8-27B' },
      setting: 'Transcripts only',
      harnessNames: {
        2: 'Video2ReportBench STORM',
        3: 'Video2ReportBench AutoSurvey',
        4: 'Video2ReportBench WebWeaver',
      },
    },
  ],
});
