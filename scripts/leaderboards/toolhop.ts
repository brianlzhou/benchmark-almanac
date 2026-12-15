import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.150.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2501.02506';

const VERSION_TO_MODEL: Record<string, string> = {
  'Instruct-8B': 'Llama-3.1-8B-Instruct',
  'Instruct-70B': 'Llama-3.1-70B-Instruct',
  'Instruct-7B': 'Qwen2.5-7B-Instruct',
  'Instruct-14B': 'Qwen2.5-14B-Instruct',
  'Instruct-32B': 'Qwen2.5-32B-Instruct',
  'Instruct-72B': 'Qwen2.5-72B-Instruct',
  'flash-002': 'Gemini-1.5-Flash-002',
  'pro-002': 'Gemini-1.5-Pro-002',
  Haiku: 'Claude-3.5-Haiku',
  Sonnet: guardSnapshot('Claude-3.5-Sonnet'),
  '3.5-Turbo': guardSnapshot('GPT-3.5-Turbo'),
  '4o-mini': guardSnapshot('GPT-4o-mini'),
  '4-Turbo': guardSnapshot('GPT-4-Turbo'),
  '4o': guardSnapshot('GPT-4o'),
};

export default {
  benchmark: 'toolhop',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from ToolHop (ACL 2025, 2025.acl-long.150, Tables 4 and 11), licensed under CC BY 4.0.',
  parts: {
    free: { name: 'Free Choice', group: 'Scenario', unit: '%', better: 'higher' },
    direct: { name: 'Direct Answer (No Tools)', group: 'Scenario', unit: '%', better: 'higher' },
    react: { name: 'ReAct Framework', group: 'Inference Framework', unit: '%', better: 'higher' },
    codeact: { name: 'CodeAct Framework', group: 'Inference Framework', unit: '%', better: 'higher' },
  },
  stats: {
    query_error: { name: 'Query Invocation Error', unit: '%', better: 'lower' },
    instance_error: { name: 'Instance Invocation Error', unit: '%', better: 'lower' },
  },
  headline:
    'Answer correctness (%) in the Mandatory multi-hop tool-use scenario from Table 4 of the ToolHop paper (ACL 2025), paired with Free Choice, Direct Answer, ReAct, and CodeAct accuracies (Tables 4 and 11) in parts and query/instance invocation error rates in stats. Higher is better. Undated Claude 3.5 Sonnet and GPT snapshots are guarded.',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Gemini-1.5-Flash-002': 'gemini-1-5-flash-sep-2024',
    'Gemini-1.5-Pro-002': 'gemini-1-5-pro-sept-2024',
    'Claude-3.5-Haiku': 'claude-3-5-haiku',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec4 = sliceBetween(text, /Answer Correctness \(↑\)\s+Invocation Error \(↓\)/i, /Table 4:/i, 4000);
    const sec11 = sliceBetween(text, /Version\s+FC\s+ReAct\s+CodeAct/i, /Table 11:/i, 3500);

    const fwMap = new Map<string, { react: number; codeact: number }>();
    const re11 =
      /\b(Instruct-8B|Instruct-70B|Instruct-7B|Instruct-14B|Instruct-32B|Instruct-72B|flash-002|pro-002|Haiku|Sonnet|3\.5-Turbo|4o-mini|4-Turbo|4o)\s+\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of sec11.split(/\r?\n/)) {
      const m = line.match(re11);
      if (!m) continue;
      fwMap.set(m[1], { react: Number(m[2]), codeact: Number(m[3]) });
    }

    const re4 =
      /\b(Instruct-8B|Instruct-70B|Instruct-7B|Instruct-14B|Instruct-32B|Instruct-72B|flash-002|pro-002|Haiku|Sonnet|3\.5-Turbo|4o-mini|4-Turbo|4o)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(re4);
      if (!m) continue;
      const ver = m[1];
      const model = VERSION_TO_MODEL[ver];
      if (!model) continue;
      const [direct, mandatory, free, queryErr, instErr] = m.slice(2).map(Number);
      const metrics: Record<string, number> = {
        free,
        direct,
        query_error: queryErr,
        instance_error: instErr,
      };
      const fw = fwMap.get(ver);
      if (fw) {
        metrics.react = fw.react;
        metrics.codeact = fw.codeact;
      }
      rows.push({ model, score: mandatory, metrics });
    }
    if (rows.length !== 14) throw new Error(`toolhop: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
