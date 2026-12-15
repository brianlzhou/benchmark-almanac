// DanmakuTPPBench evaluates LLMs and MLLMs on temporal point process reasoning over timestamped video comments.
// Table 3 reports eight closed-ended tasks mixing accuracy (T-1, T-7, T-8 in %, higher is better) and RMSE
// (T-2 through T-6, lower is better). Because metrics differ across tasks, the headline is Task 1 accuracy,
// the first column of Table 3, and all remaining tasks are kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/272564c77318dae969b58090e3df5520-Paper-Datasets_and_Benchmarks_Track.pdf';

const board: Leaderboard = {
  benchmark: 'danmakutppbench',
  static: 'paper',
  url: 'https://github.com/FRENKIE-CHIANG/DanmakuTPPBench',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/ and the authors publish code at https://github.com/FRENKIE-CHIANG/DanmakuTPPBench.',
  aliases: {
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  headline: 'The paper reports no overall score across mixed accuracy and RMSE tasks, so this is Task 1 accuracy, the first column of Table 3.',
  parts: {
    t2: { name: 'T-2: Next Danmaku timestamp (RMSE)', unit: 'score', better: 'lower' },
    t3: { name: 'T-3: Next burst peak timestamp (RMSE)', unit: 'score', better: 'lower' },
    t4: { name: 'T-4: Average sentiment polarity (RMSE)', unit: 'score', better: 'lower' },
    t5: { name: 'T-5: Next Danmaku sentiment (RMSE)', unit: 'score', better: 'lower' },
    t6: { name: 'T-6: Next burst peak sentiment (RMSE)', unit: 'score', better: 'lower' },
    t7: { name: 'T-7: Next Danmaku event type', unit: '%' },
    t8: { name: 'T-8: Next burst peak event type', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Comparative evaluation of LLMs and MLLMs')[1]?.split('Finetuning. The finetuned')[0];
    if (!section?.includes('T-1') || !section.includes('T-8')) {
      throw new Error('Missing DanmakuTPPBench Table 3');
    }
    let finetuned = false;
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      if (/^\s*Finetuned\s*$/.test(line)) { finetuned = true; continue; }
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = m[1].trim();
      const [score, t2, t3, t4, t5, t6, t7, t8] = m.slice(2).map(Number);
      rows.push({
        model,
        setting: finetuned ? 'Finetuned' : undefined,
        score,
        metrics: { t2, t3, t4, t5, t6, t7, t8 },
      });
    }
    return checked(rows, 13);
  },
};

export default board;
