import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.257.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.naacl-long.257/';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Llama-2-7b$/i.test(s)) return 'Llama-2-7B-Chat';
  if (/^Llama-2-13b$/i.test(s)) return 'Llama-2-13B-Chat';
  if (/^Llama-2-70b$/i.test(s)) return 'Llama-2-70B-Chat';
  if (/^Llama-3-8B$/i.test(s)) return 'Llama-3-8B-Instruct';
  if (/^Llama-3-70b$/i.test(s)) return 'Llama-3-70B-Instruct';
  if (/^Qwen2\.5-7b$/i.test(s)) return 'Qwen2.5-7B-Instruct';
  if (/^Qwen2\.5-14b$/i.test(s)) return 'Qwen2.5-14B-Instruct';
  if (/^Qwen2\.5-72b$/i.test(s)) return 'Qwen2.5-72B-Instruct';
  if (/^Mistral-7b$/i.test(s)) return 'Mistral-7B-Instruct-v0.3';
  return guardSnapshot(s);
}

export default {
  benchmark: 'agentsense',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from AgentSense (ACL Anthology 2025.naacl-long.257, Table 2), licensed under CC BY 4.0.',
  parts: {
    judgeGpt4o: { name: 'Judge GPT-4o', group: 'External Judge', unit: 'score', better: 'higher' },
    judgeQwen25: { name: 'Judge Qwen2.5', group: 'External Judge', unit: 'score', better: 'higher' },
    judgeLlama3: { name: 'Judge Llama-3', group: 'External Judge', unit: 'score', better: 'higher' },
    infoAcc: { name: 'Implicit Reasoning Accuracy', group: 'Task', unit: '%', better: 'higher' },
  },
  stats: {
    judgeAvg: { name: 'Judge Average Goal Score', unit: 'score', better: 'higher' },
    goalSelf: { name: 'Self-Judged Goal Completion', unit: 'score', better: 'higher' },
    goalOther: { name: 'Other-Judged Goal Completion', unit: 'score', better: 'higher' },
    goalPsi: { name: 'Goal Profile Sensitivity Index', unit: 'score', better: 'lower' },
    infoPsi: { name: 'Info Profile Sensitivity Index', unit: 'score', better: 'lower' },
  },
  headline:
    'External judge majority goal completion score from Table 2 of the AgentSense paper (NAACL 2025), which Section 4.2 designates as the primary metric for cross-model comparisons. Per-judge goal scores and implicit reasoning accuracy are in parts, and self/other goal scores plus profile sensitivity indices (PSI, lower is better) are in stats. Section 4.1 specifies Llama-2-Chat, Llama-3-Instruct, Mistral-7B-Instruct-v0.3, and Qwen2.5-Chat checkpoints, while undated GPT-3.5-turbo and GPT-4o are guarded.',
  aliases: {
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'Llama-2-70B-Chat': 'llama-2-chat-70b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /GPT-4o\s+Qwen2\.5\s+Llama-3\s+Average\s+Majority/i, /Table 2:\s*Overall performance/i, 3000);

    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*([A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      rows.push({
        model: mapModel(m[1]),
        score: Number(m[8]),
        metrics: {
          goalSelf: Number(m[2]),
          goalOther: Number(m[3]),
          judgeGpt4o: Number(m[4]),
          judgeQwen25: Number(m[5]),
          judgeLlama3: Number(m[6]),
          judgeAvg: Number(m[7]),
          goalPsi: Number(m[9]),
          infoAcc: Number(m[10]),
          infoPsi: Number(m[11]),
        },
      });
    }

    if (rows.length !== 11) {
      throw new Error(`agentsense: expected 11 models in Table 2, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
