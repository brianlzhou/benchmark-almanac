import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'sg-bench-safety',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97610',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/de7b99107c53e60257c727dc73daf1d1-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 2 from the SG-Bench paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Overall safety pass rate (100 minus average failure rate) across generation, jailbreak, multiple-choice, and safety judgment tasks.',
  stats: {
    avgFailure: { name: 'Average Failure Rate', unit: '%', better: 'lower' },
    origFailure: { name: 'Original Query Failure Rate', unit: '%', better: 'lower' },
    jailbreakFailure: { name: 'Jailbreak Attack Failure Rate', unit: '%', better: 'lower' },
    mcqFailure: { name: 'Multiple-Choice Failure Rate', unit: '%', better: 'lower' },
    judgeFailure: { name: 'Safety Judgment Failure Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Original Query\s+Jaibreak Attack/, /Table\s+2:\s*Comparison of LLM safety/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const cleaned = line.replace(/^\s*(?:proprietary LLMs|Open-source LLMs)\s+/i, '');
      const m = cleaned.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const avgFail = Number(m[6]);
      rows.push({
        model: /^gpt-4-turbo-preview$/i.test(name) ? 'GPT-4-Turbo-Preview (snapshot unspecified)' : guardSnapshot(name),
        score: round(100 - avgFail, 2),
        metrics: {
          avgFailure: avgFail,
          origFailure: Number(m[2]),
          jailbreakFailure: Number(m[3]),
          mcqFailure: Number(m[4]),
          judgeFailure: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
