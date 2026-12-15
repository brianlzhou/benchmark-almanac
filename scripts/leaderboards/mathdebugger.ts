import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.608/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.608.pdf';

// Exact snapshots from Section 4.2 ("Models")
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (Nov 2024)',
  'GPT-o1': 'o1',
  'GPT-o3': 'o3',
  'GPT-o4-mini': 'o4-mini',
  'Claude-3-5-sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'Gemini-2.5-Flash': guardSnapshot('Gemini 2.5 Flash'),
  'LLaMA-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'LLaMA-3.3-70B-Instruct': 'Llama-3.3-70B-Instruct',
  'Qwen2.5-1.5B-Instruct': 'Qwen2.5-1.5B-Instruct',
  'Qwen2.5-7B-Instruct': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-72B-Instruct': 'Qwen2.5-72B-Instruct',
  'Qwen2.5-Math-72B-Instruct': 'Qwen2.5-Math-72B-Instruct',
  'QwQ-32B-Preview': 'QwQ-32B-Preview',
  'DeepSeek-R1': guardSnapshot('DeepSeek-R1'),
};

function parseTable(section: string): Map<string, number[]> {
  const map = new Map<string, number[]>();
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9._-]+)\s{2,}((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/);
    if (!m) continue;
    if (/Random/i.test(m[1])) continue;
    map.set(m[1].trim(), m[2].trim().split(/\s+/).map(Number));
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'mathdebugger',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 5 and 6 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean accuracy (%) across the four MathDebugger subtasks (Question Error Detection, Question Error Type, Answer Error Detection, and Answer Error Type, each averaged over SIMPLE and CHALLENGING splits) from Tables 5 and 6.',
  parts: {
    qDetect: { name: 'Question Error Detection', group: 'Subtask', note: 'Mean binary accuracy (%) across SIMPLE and CHALLENGING question splits (Table 5).' },
    qType: { name: 'Question Error Type', group: 'Subtask', note: 'Mean 4-way error type accuracy (%) across SIMPLE and CHALLENGING question splits (Table 5).' },
    aDetect: { name: 'Answer Error Detection', group: 'Subtask', note: 'Mean binary accuracy (%) across SIMPLE and CHALLENGING answer splits (Table 6).' },
    aType: { name: 'Answer Error Type', group: 'Subtask', note: 'Mean 3-way error type accuracy (%) across SIMPLE and CHALLENGING answer splits (Table 6).' },
  },
  stats: {
    qDetectF1: { name: 'Question Error Detection F1', unit: '%', better: 'higher', note: 'Mean binary F1 across SIMPLE and CHALLENGING question splits (Table 5).' },
    qTypeMacroF1: { name: 'Question Error Type Macro-F1', unit: '%', better: 'higher', note: 'Mean 4-way Macro-F1 across SIMPLE and CHALLENGING question splits (Table 5).' },
    aDetectF1: { name: 'Answer Error Detection F1', unit: '%', better: 'higher', note: 'Mean binary F1 across SIMPLE and CHALLENGING answer splits (Table 6).' },
    aTypeMacroF1: { name: 'Answer Error Type Macro-F1', unit: '%', better: 'higher', note: 'Mean 3-way Macro-F1 across SIMPLE and CHALLENGING answer splits (Table 6).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t5Sec = sliceBetween(text, /Random Baseline\s+50\.00\s+50\.00\s+50\.00\s+50\.00\s+25\.00/i, /Table\s+5:\s+Error Detection and Error Type Detection in Questions/i, 5000);
    const t6Sec = sliceBetween(text, /Random Baseline\s+50\.00\s+50\.00\s+50\.00\s+50\.00\s+33\.33/i, /Table\s+6:\s+Error Detection and Error Type Detection in Answers/i, 5000);

    const t5 = parseTable(t5Sec);
    const t6 = parseTable(t6Sec);

    const rows: LeaderboardRow[] = [];
    for (const [rawKey, model] of Object.entries(MODEL_MAP)) {
      const q = t5.get(rawKey);
      const a = t6.get(rawKey);
      if (!q || !a) {
        throw new Error(`mathdebugger: missing row for ${rawKey} (t5=${!!q}, t6=${!!a})`);
      }
      // [simAcc, simF1, chalAcc, chalF1, typeSimAcc, typeSimMF1, typeChalAcc, typeChalMF1]
      const qDetect = round((q[0] + q[2]) / 2, 2);
      const qType = round((q[4] + q[6]) / 2, 2);
      const aDetect = round((a[0] + a[2]) / 2, 2);
      const aType = round((a[4] + a[6]) / 2, 2);
      rows.push({
        model,
        score: round((qDetect + qType + aDetect + aType) / 4, 2),
        metrics: {
          qDetect,
          qType,
          aDetect,
          aType,
          qDetectF1: round((q[1] + q[3]) / 2, 2),
          qTypeMacroF1: round((q[5] + q[7]) / 2, 2),
          aDetectF1: round((a[1] + a[3]) / 2, 2),
          aTypeMacroF1: round((a[5] + a[7]) / 2, 2),
        },
      });
    }

    if (rows.length !== 14) {
      throw new Error(`mathdebugger: expected 14 LLMs across Tables 5 and 6, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
