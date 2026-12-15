// SciVQA evaluates scientific visual question answering over scholarly figures and plots (ACL SDP 2025 shared task).
// Reads Table 1 (shared-task standings and GPT-4.1-mini baseline) from the official ACL Anthology overview paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://aclanthology.org/2025.sdp-1.18/';
const FEED = 'https://aclanthology.org/2025.sdp-1.18.pdf';

const board: Leaderboard = {
  benchmark: 'scivqa',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'The SciVQA organizers publish the ACL SDP 2025 overview paper under CC BY 4.0 on the ACL Anthology.',
  headline: 'Average F1 (%) across ROUGE-1, ROUGE-L, and BERTScore from Table 1 of the ACL SDP 2025 overview paper.',
  stats: {
    rouge1F1: { name: 'ROUGE-1 F1', unit: '%', better: 'higher' },
    rougeLF1: { name: 'ROUGE-L F1', unit: '%', better: 'higher' },
    bertScoreF1: { name: 'BERTScore F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const captionIdx = text.indexOf('Table 1: Evaluation results of the systems submitted to the SciVQA shared task');
    if (captionIdx < 0) throw new Error('Missing SciVQA Table 1 caption');
    const startIdx = text.lastIndexOf('Human', captionIdx);
    if (startIdx < 0) throw new Error('Missing SciVQA Table 1 rows');
    const block = text.slice(startIdx, captionIdx);

    const rows: LeaderboardRow[] = [];
    for (const rawLine of block.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      const m = line.match(
        /^(.+?)\s+(?:–|-|\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (/^Human$/i.test(rawName)) continue;
      const isBaseline = /^Baseline$/i.test(rawName);
      // Section 3.2 identifies the baseline as closed-source GPT-4.1-mini in a few-shot setting.
      const model = isBaseline ? 'GPT-4.1-mini' : rawName;
      const nums = m.slice(2, 12).map(Number);
      if (nums.some((v) => !Number.isFinite(v))) throw new Error(`Invalid SciVQA scores for ${rawName}`);
      rows.push({
        model,
        submitter: isBaseline ? 'SciVQA organizers' : rawName,
        setting: isBaseline ? 'Few-shot baseline' : 'ACL SDP 2025 shared task',
        score: Number((nums[9] * 100).toFixed(2)),
        metrics: {
          rouge1F1: Number((nums[0] * 100).toFixed(2)),
          rougeLF1: Number((nums[3] * 100).toFixed(2)),
          bertScoreF1: Number((nums[6] * 100).toFixed(2)),
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
