import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.3.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2504.00939';

export default {
  benchmark: 'wikivideo',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from WikiVideo (ACL 2026 Findings, Table 2), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougel: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    arg: { name: 'Argument F1', unit: 'score', better: 'higher' },
    as_score: { name: 'Answerability Score', unit: 'score', better: 'higher' },
  },
  headline:
    'BERTScore F1 (0 to 100 scale) for vision-only multi-video article generation in Table 2 of the WikiVideo paper (ACL 2026 Findings), comparing CONCAT and Collaborative Article Generation (CAG) pipelines across three VideoLLMs. Higher is better. CAG pipelines combine the VideoLLM with DeepSeek-R1-Distill-Qwen-32B for reprompting per Section 4.2.',
  aliases: {
    'LLaVA-Video-72B': 'llava-video-72b-qwen2',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Method\s+VideoLLM\s+R1\s+R2\s+RL\s+BS/i, /Table 2:/i, 3500);
    const modelMap: Record<string, string> = {
      'LLaVA-Video': 'LLaVA-Video-72B',
      'InternVideo2.5': 'InternVideo2.5-8B',
      QwenVL2: 'Qwen2.5-VL-72B-Instruct',
      'QwenVL2.5': 'Qwen2.5-VL-72B-Instruct',
    };
    const methods = ['CONCAT-0', 'CONCAT-R', 'CAG-0', 'CAG-R'] as const;
    const rawRows: { vlm: string; nums: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const cleaned = line.replace(/\bC\s*ONCAT-[0R]\b|\bCAG-[0R]\b/g, ' ');
      const parsed = parsePdfRows(cleaned, { minNums: 6, maxNums: 6 });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      if (!(r.label in modelMap)) continue;
      rawRows.push({ vlm: modelMap[r.label], nums: r.nums });
    }
    if (rawRows.length !== 12) throw new Error(`wikivideo: expected 12 rows, got ${rawRows.length}`);
    const rows: LeaderboardRow[] = rawRows.map((rr, idx) => {
      const harness = methods[Math.floor(idx / 3)];
      const [r1, r2, rl, bs, arg, asScore] = rr.nums;
      const isCag = harness.startsWith('CAG');
      return {
        model: isCag ? `${rr.vlm} + DeepSeek-R1-Distill-Qwen-32B` : rr.vlm,
        ...(isCag ? { models: [rr.vlm, 'DeepSeek-R1-Distill-Qwen-32B'] } : {}),
        harness,
        score: bs,
        metrics: { rouge1: r1, rouge2: r2, rougel: rl, arg, as_score: asScore },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
