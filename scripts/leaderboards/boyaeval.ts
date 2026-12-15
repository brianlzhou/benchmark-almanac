import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.997.pdf';

function normalizeModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  const direct: Record<string, { model: string; setting?: string }> = {
    'Gemini 2.5 Pro Thinking': { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'thinking' },
    'Gemini 2.5 Flash Thinking': { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'thinking' },
    'GLM-4.6V': { model: 'GLM-4.6V' },
    'GLM-4.6V Thinking': { model: 'GLM-4.6V', setting: 'thinking' },
    'Seed-1.6': { model: 'Seed-1.6' },
    'Seed-1.6 Thinking': { model: 'Seed-1.6', setting: 'thinking' },
    'Qwen3-VL-8B-Instruction': { model: 'Qwen3-VL-8B-Instruct' },
    'Qwen3-VL-30B-Instruction': { model: 'Qwen3-VL-30B-A3B-Instruct' },
    'Qwen3-VL-235B-Instruction': { model: 'Qwen3-VL-235B-A22B-Instruct' },
    'Qwen3-VL-8B-Thinking': { model: 'Qwen3-VL-8B-Thinking' },
    'Qwen3-VL-30B-Thinking': { model: 'Qwen3-VL-30B-A3B-Thinking' },
    'Qwen3-VL-235B-Thinking': { model: 'Qwen3-VL-235B-A22B-Thinking' },
    'Qwen3-VL-Plus': { model: 'Qwen3-VL-Plus', setting: 'thinking' },
    'GPT-5': { model: 'GPT-5', setting: 'thinking' },
    'Kimi Latest': { model: 'Kimi Latest (snapshot unspecified)' },
  };
  return direct[s] ?? { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'boyaeval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.997/',
  feed: FEED,
  terms: 'Table 2 from the BoYaEval ACL 2026 paper (2026.acl-long.997, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean zero-shot accuracy (%) across BoYaEval Task 1 (Knowledge) and Task 3 (Reasoning) from Table 2, with Task 2 Recognition and Translation BLEU and BERTScore F1 in stats.',
  parts: {
    knowledge: { name: 'Task 1: Knowledge', group: 'Task', unit: '%' },
    reasoning: { name: 'Task 3: Reasoning', group: 'Task', unit: '%' },
  },
  stats: {
    recBleu: { name: 'Recognition BLEU', unit: 'score', better: 'higher' },
    recBs: { name: 'Recognition BERTScore F1', unit: 'score', better: 'higher' },
    transBleu: { name: 'Translation BLEU', unit: 'score', better: 'higher' },
    transBs: { name: 'Translation BERTScore F1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Task 1\s+Task 2\s+Task 3/, /Table 2:\s*Main results on BoYaEval/, 4000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Instruct|Thinking)\s+)?([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|-)\s*$/,
      );
      if (!m) continue;
      if (m[7] === '-') continue;
      const knowledge = Number(m[2]);
      const recBleu = Number(m[3]);
      const recBs = Number(m[4]);
      const transBleu = Number(m[5]);
      const transBs = Number(m[6]);
      const reasoning = Number(m[7]);
      const { model, setting } = normalizeModel(m[1]);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((knowledge + reasoning) / 2, 2),
        metrics: {
          knowledge: round(knowledge, 2),
          reasoning: round(reasoning, 2),
          recBleu: round(recBleu, 2),
          recBs: round(recBs, 2),
          transBleu: round(transBleu, 2),
          transBs: round(transBs, 2),
        },
      });
    }

    if (rows.length < 20) throw new Error(`boyaeval: expected 20 complete rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
