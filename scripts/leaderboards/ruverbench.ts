import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact identifiers from Table 9 of the paper
const MODEL_MAP: Record<string, string> = {
  'Gemini-3.1 Pro Preview': 'Gemini 3.1 Pro',
  'Kimi K2.6': 'Kimi K2.6',
  'Claude Opus 4.7': 'Claude Opus 4.7',
  'GLM-5.1': 'GLM-5.1',
  'GPT-5.4': 'GPT-5.4',
  'Seed 2.0 Pro': 'Doubao-Seed-2.0 Pro',
  'DeepSeek V4 Pro': 'DeepSeek-V4-Pro',
  'Qwen3.6 Max Preview': 'Qwen 3.6 Max (Preview)',
  'DeepSeek V4 Flash': 'DeepSeek-V4-Flash',
  'Qwen3.5-27B': 'Qwen3.5-27B',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'Qwen3.5-122B-A10B': 'Qwen3.5-122B-A10B',
  'Qwen3.5-35B-A3B': 'Qwen3.5-35B-A3B',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Mimo v2.5 Pro': 'MiMo-V2.5-Pro',
  'Qwen3.5-9B': 'Qwen3.5-9B',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'Llama-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'ruverbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2192/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2192.pdf',
  terms: 'Tables 2 and 9 from the RuVerBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean rubric-verification Balanced Accuracy (Avg BAcc) across the Deep Research and Agentic Coding domains on RuVerBench.',
  parts: {
    deepResearch: { name: 'Deep Research', group: 'Domain' },
    agenticCoding: { name: 'Agentic Coding', group: 'Domain' },
    format: { name: 'Format', group: 'Deep Research' },
    numbers: { name: 'Numbers', group: 'Deep Research' },
    logic: { name: 'Logic', group: 'Deep Research' },
    facts: { name: 'Facts', group: 'Deep Research' },
    task: { name: 'Task', group: 'Agentic Coding' },
    planning: { name: 'Planning', group: 'Agentic Coding' },
    tools: { name: 'Tools', group: 'Agentic Coding' },
    rules: { name: 'Rules', group: 'Agentic Coding' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const secDr = sliceBetween(text, /Deep Research\s*\n\s*Model\s+Overall\s+Format/, /Agentic Coding/, 3000);
    const secAc = sliceBetween(text, /Agentic Coding\s*\n\s*Model\s+Overall\s+Task/, /Table\s+2:\s*Main/, 3000);

    const drRows = parsePdfRows(secDr, { minNums: 5, maxNums: 5 });
    const acRows = parsePdfRows(secAc, { minNums: 5, maxNums: 5 });

    const acMap = new Map<string, number[]>();
    for (const r of acRows) acMap.set(cleanCell(r.label), r.nums);

    const rows: LeaderboardRow[] = [];
    for (const r of drRows) {
      const raw = cleanCell(r.label);
      const ac = acMap.get(raw);
      if (!ac) continue;
      const [deepResearch, format, numbers, logic, facts] = r.nums;
      const [agenticCoding, task, planning, tools, rules] = ac;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((deepResearch + agenticCoding) / 2, 1),
        metrics: {
          deepResearch,
          agenticCoding,
          format,
          numbers,
          logic,
          facts,
          task,
          planning,
          tools,
          rules,
        },
      });
    }

    if (rows.length < 18) throw new Error(`RuVerBench Table 2 parsed only ${rows.length} models`);
    return rows;
  },
};

export default board;
