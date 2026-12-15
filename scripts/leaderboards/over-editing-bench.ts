import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2092.pdf';

function mapModel(rawName: string, isReasoningBlock: boolean): { model: string; setting: string } {
  let s = cleanCell(rawName.replace(/\s*\([^)]*\)\s*$/g, '').replace(/[†‡*]+$/g, ''));
  let setting = isReasoningBlock ? 'Thinking' : 'Non-reasoning';
  if (/\s+High$/i.test(s)) {
    s = s.replace(/\s+High$/i, '').trim();
    setting = 'High';
  } else if (/\s+Minimal$/i.test(s)) {
    s = s.replace(/\s+Minimal$/i, '').trim();
    setting = 'Minimal';
  }
  const map: Record<string, string> = {
    'Claude Sonnet 3.5': 'Claude 3.5 Sonnet (snapshot unspecified)',
    'Claude Sonnet 3.7': 'Claude 3.7 Sonnet',
    'Claude Sonnet 4': 'Claude Sonnet 4',
    'Gemini 3.1 Pro Preview': 'gemini-3.1-pro-preview',
    'DeepSeek Chat V3.1': 'DeepSeek-V3.1',
    'DeepSeek V3.2': 'DeepSeek-V3.2',
    'Qwen3 235B A22B': 'Qwen3-235B-A22B',
    'Qwen3 235B A22B 2507': 'Qwen3-235B-A22B-Instruct-2507',
    'Qwen3 235B A22B Thinking 2507': 'Qwen3-235B-A22B-Thinking-2507',
    'Qwen3-Coder 480B A35B': 'Qwen3-Coder-480B-A35B-Instruct',
    'Qwen3-Coder Plus': 'Qwen3-Coder-Plus',
    'Qwen 3.6 Plus': 'Qwen3.6-Plus',
    'GLM 5.1': 'GLM-5.1',
    'GLM 5': 'GLM-5',
    'GLM 4.5': 'GLM-4.5',
    'Mistral Medium': 'Mistral Medium (version unspecified)',
  };
  return { model: map[s] ?? guardSnapshot(s), setting };
}

const board: Leaderboard = {
  benchmark: 'over-editing-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2092/',
  feed: FEED,
  terms: 'Table 17 from the Over-Editing-Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean excess Levenshtein edit distance on passing repairs under the generic repair prompt (Table 17, lower is better), with explicit preservation excess distance, Pass@1, and added cognitive complexity in stats.',
  stats: {
    explicitExcessLev: { name: 'Explicit Prompt Excess Edit Distance', unit: 'score', better: 'lower' },
    genericPassAt1: { name: 'Generic Prompt Pass@1', unit: '%', better: 'higher' },
    explicitPassAt1: { name: 'Explicit Prompt Pass@1', unit: '%', better: 'higher' },
    genericAddedCc: { name: 'Generic Prompt Added Complexity', unit: 'score', better: 'lower' },
    explicitAddedCc: { name: 'Explicit Prompt Added Complexity', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 17:\s*Frontier model performance/, /D\s+Post-Training Details/, 10000);
    const rows: LeaderboardRow[] = [];
    let isReasoning = true;
    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Reasoning models\s*$/i.test(line)) {
        isReasoning = true;
        continue;
      }
      if (/^\s*Non-reasoning models\s*$/i.test(line)) {
        isReasoning = false;
        continue;
      }
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const { model, setting } = mapModel(raw, isReasoning);
      rows.push({
        model,
        setting,
        score: Number(m[3]),
        metrics: {
          genericPassAt1: round(Number(m[2]) * 100, 1),
          genericAddedCc: Number(m[4]),
          explicitPassAt1: round(Number(m[5]) * 100, 1),
          explicitExcessLev: Number(m[6]),
          explicitAddedCc: Number(m[7]),
        },
      });
    }
    if (rows.length < 48) throw new Error(`Over-Editing-Bench Table 17 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
