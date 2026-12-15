import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.284.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.284/';

export default {
  benchmark: 'dialogtool',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from DialogTool (ACL 2025 Findings, Table 3), licensed under CC BY 4.0.`,
  parts: {
    tool_creation: { name: 'Tool Creation', unit: '%', better: 'higher' },
    tool_awareness: { name: 'Tool Awareness', unit: '%', better: 'higher' },
    tool_selection: { name: 'Tool Selection', unit: '%', better: 'higher' },
    tool_execution: { name: 'Tool Execution', unit: '%', better: 'higher' },
    bleu: { name: 'Response BLEU', unit: 'score', better: 'higher' },
    rouge_l: { name: 'Response ROUGE-L', unit: 'score', better: 'higher' },
    role_consistency: { name: 'Role Consistency', unit: 'score', better: 'higher' },
    human_eval: { name: 'Human Evaluation', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Tool Utilization accuracy (%) across Tool Awareness, Tool Selection, and Tool Execution from Table 3 of the DialogTool paper (ACL 2025 Findings), alongside Tool Creation pass rate and response generation metrics. Section 4.3 specifies chatglm3-6b, Qwen1.5-7B/14B/72B-Chat, Mistral-7B-Instruct-v0.2, Llama-2-7b/13b/70b-chat-hf, and Meta-Llama-3-8B/70B-Instruct. Undated GPT-3.5 and GPT-4o checkpoints are guarded.',
  aliases: {
    'ChatGLM3-6B': 'chatglm3-6b',
    'LLaMA2-7B': 'llama-2-chat-7b',
    'LLaMA2-13B': 'llama-2-chat-13b',
    'LLaMA2-70B': 'llama-2-chat-70b',
    'QWen1.5-7B': 'qwen1-5-7b-chat',
    'QWen1.5-14B': 'qwen1-5-14b-chat',
    'QWen1.5-72B': 'qwen1-5-72b',
    'Mistral-7B': 'mistral-7b-instruct-v0-2',
    'LLaMA3-8B': 'llama-3-8b',
    'LLaMA3-70B': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Tool Utilization\s+Role-consistent Responses/i,
      /Table 3:\s*The main results of DialogTool/i,
      4000,
    );
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 8, skipRe: /^(?:Models|Awareness)/i });
    const rows = parsed.map((r) => {
      const [create, aware, sel, exec, bleu, rl, role, hum] = r.nums;
      const metrics: Record<string, number> = {
        tool_awareness: aware,
        tool_selection: sel,
        tool_execution: exec,
        bleu,
        rouge_l: rl,
        role_consistency: role,
        human_eval: hum,
      };
      if (Number.isFinite(create)) metrics.tool_creation = create;
      return {
        model: guardSnapshot(r.label),
        score: round((aware + sel + exec) / 3, 2),
        metrics,
      };
    });
    if (rows.length < 12) throw new Error(`dialogtool: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
