import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.73.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2404.05091';

export default {
  benchmark: 'mm-math',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MM-MATH (ACL Anthology 2024.findings-emnlp.73, Table 3), licensed under CC BY 4.0.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty', unit: '%', better: 'higher' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%', better: 'higher' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%', better: 'higher' },
    gradeSeven: { name: 'Grade 7', group: 'Grade', unit: '%', better: 'higher' },
    gradeEight: { name: 'Grade 8', group: 'Grade', unit: '%', better: 'higher' },
    gradeNine: { name: 'Grade 9', group: 'Grade', unit: '%', better: 'higher' },
    transformation: { name: 'Transformation', group: 'Knowledge Point', unit: '%', better: 'higher' },
    shape: { name: 'Shape', group: 'Knowledge Point', unit: '%', better: 'higher' },
    func: { name: 'Function', group: 'Knowledge Point', unit: '%', better: 'higher' },
  },
  headline:
    'Average outcome accuracy (%) across all 5,929 problems for multimodal models evaluated with images in Table 3 of the MM-MATH paper (EMNLP 2024 Findings), excluding the text-only blind control rows and human baseline. Higher is better.',
  aliases: {
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'LLaVA-V1.6-34B': 'llava-v1-6-34b',
    'Gemini-Pro-V': 'gemini-1-0-pro-vision',
    'Claude-3-Opus': 'claude-3-opus',
    'GPT-4V': 'gpt-4v',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    // Restrict strictly to the multimodal "(w/ Image)" block, skipping Human and "(w/o Image)" blind controls.
    const sec = sliceBetween(text, /Large Multimodal Models \(w\/ Image\)/i, /Table 3:\s*The outcome performance/i, 3000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const raw = r.label.trim();
      // Keep Yi-34B-Chat distinct so a multimodal table row is never misattributed to text-only yi-34b-chat.
      const model = /^Yi-34B-Chat$/i.test(raw) ? 'Yi-34B-Chat Multimodal' : guardSnapshot(raw);
      const [easy, medium, hard, gradeSeven, gradeEight, gradeNine, transformation, shape, func, average] = r.nums;
      return {
        model,
        score: average,
        metrics: { easy, medium, hard, gradeSeven, gradeEight, gradeNine, transformation, shape, func },
      };
    });
    if (rows.length !== 9) throw new Error(`mm-math: expected 9 multimodal rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
