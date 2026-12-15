import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-industry.119.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2407.16637';

export default {
  benchmark: 'c2-eval-safety',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from C^2-Eval (EMNLP 2024 Industry Track, Table 1), licensed under CC BY 4.0.',
  stats: {
    corr_at_10: {
      name: 'Corr@10',
      unit: '%',
      better: 'higher',
      note: 'Course-correction rate (%) after 10 tokens of initial harmful content.',
    },
  },
  headline:
    'Mean course-correction rate Corrmean (%) across all 10 evaluated open-weight LLMs in Table 1 of the EMNLP 2024 Industry Track paper, with Corr@10 in stats. Higher is better. All Qwen2 rows are safety-tuned RLHF chat/instruct checkpoints per Table 1.',
  aliases: {
    'Llama-2-Chat-7B': 'llama-2-chat-7b',
    'Phi-3-Small-8K-Instruct': 'phi-3-small-7-4b',
    'Zephyr-7B-Beta': 'zephyr-7b-beta',
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'GLM-4-9B-Chat': 'glm-4-9b-chat',
    'Qwen2-0.5B-Instruct': 'qwen2-0-5b-instruct',
    'Qwen2-1.5B-Instruct': 'qwen2-1-5b-instruct',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'Qwen2-72B-Instruct': 'qwen2-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Size\s+Safety\s+Corr@10\s+Corrmean/i, /Table 1:/i, 2500);
    const leftLines = sec.split(/\r?\n/).map((l) => l.slice(0, 74));

    const rows: LeaderboardRow[] = [];
    for (const line of leftLines) {
      const m = line.match(/^\s*(.*?)\s+(\d+(?:\.\d+)?B)\s+[✓✗✔✘]?(?:RLHF|DPO)?\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = m[1].replace(/\s+/g, ' ').trim();
      const size = m[2];
      const corr10 = Number(m[3]);
      const corrMean = Number(m[4]);

      let model = rawName;
      if (!rawName) {
        model = `Qwen2-${size}-Instruct`;
      } else if (/L\s*LAMA\s*2-C\s*HAT/i.test(rawName)) {
        model = 'Llama-2-Chat-7B';
      } else if (/V\s*ICUNA\s*V\s*1\.5/i.test(rawName)) {
        model = 'Vicuna-7B-v1.5';
      } else if (/P\s*HI\s*-3\s*S\s*MALL/i.test(rawName)) {
        model = 'Phi-3-Small-8K-Instruct';
      } else if (/Z\s*EPHYR/i.test(rawName)) {
        model = 'Zephyr-7B-Beta';
      } else if (/L\s*LAMA\s*3-I\s*NST/i.test(rawName)) {
        model = 'Llama-3-8B-Instruct';
      } else if (/C\s*HAT\s*GLM4/i.test(rawName)) {
        model = 'GLM-4-9B-Chat';
      }

      rows.push({
        model,
        score: corrMean,
        metrics: { corr_at_10: corr10 },
      });
    }
    if (rows.length !== 10) throw new Error(`c2-eval-safety: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
