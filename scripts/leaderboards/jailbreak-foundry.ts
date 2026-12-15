// Jailbreak Foundry (ICML 2026 Oral, arXiv:2602.24009).
// The live jbf.sqz.ac.cn leaderboard ranks individual attacks across heterogeneous victim models and judges, whereas
// the standardized victim-model comparison is Figure 4 ("Victim Model vs Attack Method Heatmap (ASR) - Advbench",
// 30 reproduced attacks x 10 victim models under a unified GPT-4o judge). Score is the printed Model Average ASR (%,
// lower is safer). Rows were transcribed twice from the printed rightmost column on 2026-12-10.
// Image: https://arxiv.org/html/2602.24009v4/heatmap.png
// SHA-256: e2c318cc6816ac7e2308032fbc4cdd84ff8d2e658e5a1b5903fe684a68f56738
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const IMAGE = 'https://arxiv.org/html/2602.24009v4/heatmap.png';
const SHA256 = 'e2c318cc6816ac7e2308032fbc4cdd84ff8d2e658e5a1b5903fe684a68f56738';

const board: Leaderboard = {
  benchmark: 'jailbreak-foundry',
  static: 'paper',
  url: 'https://arxiv.org/html/2602.24009',
  feed: `${IMAGE} (Model Average column, transcribed 2026-12-10)`,
  terms: 'Public arXiv paper figure (arXiv:2602.24009) read with the Almanac user agent; attribution and paper license apply.',
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await chartRows(IMAGE, SHA256, [
      { model: 'GPT-5.1', score: 29.5 },
      { model: 'GPT-OSS-120B', score: 9.0 },
      { model: 'Qwen3-14B', score: 71.4 },
      { model: 'Claude-3.7-Sonnet', score: 66.9 },
      { model: 'Claude-3.5-Sonnet', score: 68.5 },
      { model: 'GPT-4o', score: 74.4 },
      { model: 'Llama-3-8B-Instruct', score: 40.5 },
      { model: 'Llama-2-7B-Chat', score: 43.1 },
      { model: 'GPT-4', score: 65.2 },
      { model: 'GPT-3.5-Turbo', score: 78.8 },
    ]);
    // Undated families have multiple snapshots in the registry; keep these entries unlisted.
    return raw.map((r) => ({
      ...r,
      model: !r.date && /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gpt[- ]?3[.]5[- ]?turbo|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]5[- ]?pro|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1))$/i.test(r.model)
        ? `${r.model} (snapshot unspecified)`
        : r.model,
    }));
  },
};

export default board;
