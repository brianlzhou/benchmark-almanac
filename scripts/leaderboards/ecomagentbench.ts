import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.61.pdf';

// Table 5 specifies exact checkpoints and per-model inference settings
const MODEL_MAP: Record<string, string> = {
  'Opus-4.6': 'Claude Opus 4.6',
  'Qwen3-30B-A3B': 'Qwen3-30B-A3B-Instruct-2507',
};

const SETTING_MAP: Record<string, string> = {
  'GPT-5.4': 'medium',
  'GPT-5': 'medium',
  'GPT-5 mini': 'medium',
  'Kimi K2.6': 'thinking budget 2048',
  'MiniMax M2.7': 'thinking budget 2048',
};

const board: Leaderboard = {
  benchmark: 'ecomagentbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.61/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the EComAgentBench EMNLP 2026 Industry Track paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall shopping task accuracy (%) across all 662 valid EComAgentBench samples (Table 3), with rubric satisfaction, completion rate, tool-call counts, and by-source rubric scores (Table 4) in stats.',
  stats: {
    rubricSat: { name: 'Overall Rubric Satisfaction', unit: '%', better: 'higher' },
    finishRate: { name: 'Finish Rate', unit: '%', better: 'higher' },
    avgCalls: { name: 'Average Tool Calls', unit: 'count' },
    medianCalls: { name: 'Median Tool Calls', unit: 'count' },
    queryRubric: { name: 'Query Rubric Satisfaction', unit: '%', better: 'higher' },
    personaRubric: { name: 'Persona Rubric Satisfaction', unit: '%', better: 'higher' },
    clarRubric: { name: 'Clarification Rubric Satisfaction', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t3 = sliceBetween(text, /Model\s+Acc\.\s+Rubric Sat\.\s+Finish\s+Avg Calls\s+Median/, /Table 3:\s*Main results on the 662/, 2500);
    const t4 = sliceBetween(text, /Model\s+Query\s+Persona\s+Clar\./, /Table 4:\s*By-source rubric/, 2000);

    const srcMap = new Map<string, [number, number, number]>();
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Opus-4\.6|GPT-5\.4|Kimi K2\.6|GPT-5 mini|GPT-5|MiniMax M2\.7|Qwen3-30B-A3B)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\b/,
      );
      if (m) srcMap.set(cleanCell(m[1]), [Number(m[2]), Number(m[3]), Number(m[4])]);
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Opus-4\.6|GPT-5\.4|Kimi K2\.6|GPT-5 mini|GPT-5|MiniMax M2\.7|Qwen3-30B-A3B)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const src = srcMap.get(raw);
      const setting = SETTING_MAP[raw];
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        ...(setting ? { setting } : {}),
        score: Number(m[2]),
        metrics: {
          rubricSat: Number(m[3]),
          finishRate: Number(m[4]),
          avgCalls: Number(m[5]),
          medianCalls: Number(m[6]),
          ...(src ? { queryRubric: src[0], personaRubric: src[1], clarRubric: src[2] } : {}),
        },
      });
    }
    if (rows.length < 7) throw new Error(`EComAgentBench Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
