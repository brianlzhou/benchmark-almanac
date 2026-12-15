import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.560.pdf';

// Table 7 (p. 17) gives exact Hugging Face and API checkpoints for all 17 models.
const MODEL_MAP: Record<string, string> = {
  'GPT-4.1-Mini': 'GPT-4.1-mini',
  'Claude-3.5-Sonnet': guardSnapshot('Claude-3.5-Sonnet'),
  'Gemini-2.5-Flash-Lite': 'Gemini 2.5 Flash-Lite (Jun 2025)',
  'Qwen2.5-Coder-7B-it': 'Qwen2.5-Coder-7B-Instruct',
  'DeepSeek-Coder-V2-it': 'DeepSeek-Coder-V2-Lite-Instruct',
  'WizardCoder-15B': 'WizardCoder-15B-V1.0',
  'Llama-3.1-8B-it': 'Llama-3.1-8B-Instruct',
  'Phi-3.5-mini-it': 'Phi-3.5-mini-instruct',
  'Qwen2.5-7B-it': 'Qwen2.5-7B-Instruct',
  'Codegemma-7B-it': 'CodeGemma-7B-it',
  'CodeLlama-13B-it': 'CodeLlama-13B-Instruct',
  'Llama-3.2-3B-it': 'Llama-3.2-3B-Instruct',
  'Starcoder2-7B': 'StarCoder2-7B',
  'CodeLlama-7b-it': 'CodeLlama-7B-Instruct',
  'Vicuna-7B-it': 'Vicuna-7B-v1.5',
  'DeepSeek-Distill-L': 'DeepSeek-R1-Distill-Llama-8B',
  'DeepSeek-Distill-Q': 'DeepSeek-R1-Distill-Qwen-7B',
};

function normKey(s: string): string {
  return s.toLowerCase().replace(/distill?/g, 'distill').replace(/[^a-z0-9]/g, '');
}

const board: Leaderboard = {
  benchmark: 'exitbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.560/',
  feed: FEED,
  terms: 'Tables 1 and 8 from the ExITBench Findings of ACL 2026 paper (2026.findings-acl.560, ACL Anthology, CC BY 4.0).',
  headline: 'Overall pass@1 (%) averaged across 126 IT automation tasks, TELeR prompt levels 1 to 3, and sampling temperatures from Table 1, with pass@3, pass@5, pass@10, latency, and throughput in stats.',
  aliases: {
    'Gemini 2.5 Flash-Lite (Jun 2025)': 'gemini-2-5-flash-lite-jun-2025',
    'Phi-3.5-mini-instruct': 'phi-3-5-mini',
  },
  stats: {
    passAt3: { name: 'pass@3', unit: '%', better: 'higher' },
    passAt5: { name: 'pass@5', unit: '%', better: 'higher' },
    passAt10: { name: 'pass@10', unit: '%', better: 'higher' },
    latency: { name: 'Average Latency', unit: 'seconds', better: 'lower' },
    throughput: { name: 'Average Throughput', unit: 'tokens/s', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1Sec = sliceBetween(text, /Model\s+@1\s+@3\s+@5\s+@10/, /Table 1:\s*pass@k for selected LLMs on ExITBench/i, 4000);
    const t8Sec = sliceBetween(text, /Avg Latency \(s\)\s+Avg Throughput \(tok\/s\)/, /Table 8:\s*LLM Latency and Throughput Comparison/i, 4000);

    const perf = new Map<string, { lat: number; thr: number }>();
    for (const line of t8Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      perf.set(normKey(m[1]), { lat: Number(m[2]), thr: Number(m[3]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t1Sec.split(/\r?\n/)) {
      // Table 1 sits in the right column of page 5 alongside prose on the left.
      const m = line.match(/\b(GPT-4\.1-Mini|Claude-3\.5-Sonnet|Gemini-2\.5-Flash-Lite|Qwen2\.5-Coder-7B-it|DeepSeek-Coder-V2-it|WizardCoder-15B|Llama-3\.1-8B-it|Phi-3\.5-mini-it|Qwen2\.5-7B-it|Codegemma-7B-it|CodeLlama-13B-it|Llama-3\.2-3B-it|Starcoder2-7B|CodeLlama-7b-it|Vicuna-7B-it|DeepSeek-Distill-L|DeepSeek-Distill-Q)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1];
      const [p1, p3, p5, p10] = m.slice(2, 6).map(Number);
      const metrics: Record<string, number> = {
        passAt3: round(p3, 1),
        passAt5: round(p5, 1),
        passAt10: round(p10, 1),
      };
      const lt = perf.get(normKey(raw));
      if (lt) {
        metrics.latency = round(lt.lat, 2);
        metrics.throughput = round(lt.thr, 2);
      }
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(p1, 1),
        metrics,
      });
    }
    if (rows.length !== 17) throw new Error(`exitbench: expected 17 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
