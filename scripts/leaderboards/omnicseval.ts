import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact release versions and reasoning modes from Appendix Table 8 of the paper
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-5': { model: 'GPT-5', setting: 'medium' },
  'Gemini 2.5 Pro': { model: 'Gemini 2.5 Pro (Jun 2025)' },
  'Qwen3-235B-A22B-Thinking': { model: 'Qwen3-235B-A22B-Thinking (Jul 2025)' },
  'DeepSeek-R1': { model: 'DeepSeek-R1-0528' },
  'GLM-4.6-Thinking': { model: 'GLM-4.6', setting: 'thinking' },
  'Kimi-K2-Thinking': { model: 'Kimi K2 Thinking' },
  'MiniMax-M2': { model: 'MiniMax-M2' },
  'GPT-5-mini': { model: 'GPT-5 mini', setting: 'medium' },
  'GPT-5-nano': { model: 'GPT-5 nano', setting: 'medium' },
  'Gemini 2.5 Flash': { model: 'Gemini 2.5 Flash (Jun 2025)' },
  'Gemini 2.5 Flash Lite': { model: 'Gemini 2.5 Flash-Lite (Jun 2025)' },
  'Qwen3-14B-Thinking': { model: 'Qwen3-14B', setting: 'thinking' },
  'Qwen3-8B-Thinking': { model: 'Qwen3-8B', setting: 'thinking' },
  'GLM-Z1-9B': { model: 'GLM-Z1-9B' },
  'GPT-4.1': { model: 'GPT-4.1' },
  'GPT-4o': { model: 'GPT-4o (Nov 2024)' },
  'Qwen3-235B-A22B-Instruct': { model: 'Qwen3-235B-A22B-Instruct (Jul 2025)' },
  'Qwen2.5-72B-Instruct-128K': { model: 'Qwen2.5-72B-Instruct' },
  'DeepSeek-V3': { model: 'DeepSeek-V3-0324' },
  'GLM-4.6-Instruct': { model: 'GLM-4.6', setting: 'non-thinking' },
  'GPT-4.1-mini': { model: 'GPT-4.1 mini' },
  'GPT-4.1-nano': { model: 'GPT-4.1 nano' },
  'GPT-4o-mini': { model: 'gpt-4o-mini-2024-07-18' },
  'Gemini 2.0 Flash': { model: 'Gemini 2.0 Flash (Feb 2025)' },
  'Gemini 2.0 Flash Lite': { model: 'Gemini 2.0 Flash-Lite' },
  'Qwen3-14B-Instruct': { model: 'Qwen3-14B', setting: 'non-thinking' },
  'Qwen3-8B-Instruct': { model: 'Qwen3-8B', setting: 'non-thinking' },
  'GLM-4-9B-Chat': { model: 'GLM-4-9B-Chat' },
};

const board: Leaderboard = {
  benchmark: 'omnicseval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.681/',
  feed: 'https://aclanthology.org/2026.emnlp-main.681.pdf',
  terms: 'Table 4 from the OmniCSEval paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean of overall Completeness, Conciseness, and Faithfulness (0-100 scale) across all six conversation summarization scenarios on OmniCSEval.',
  parts: {
    screenplay: { name: 'Screenplay', group: 'Scenario' },
    interview: { name: 'Interview', group: 'Scenario' },
    daily: { name: 'Daily', group: 'Scenario' },
    meeting: { name: 'Meeting', group: 'Scenario' },
    healthcare: { name: 'Healthcare', group: 'Scenario' },
    customer: { name: 'Customer', group: 'Scenario' },
  },
  stats: {
    completeness: { name: 'Overall Completeness', unit: '%', better: 'higher' },
    conciseness: { name: 'Overall Conciseness', unit: '%', better: 'higher' },
    faithfulness: { name: 'Overall Faithfulness', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Screenplay\s+Interview\s+Daily\s+Meeting/, /Table\s+4:\s*Main evaluation results/, 8000);
    const rows: LeaderboardRow[] = [];
    const tripleRe = /(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s*\/\s*(\d+\.\d+)/g;

    for (const line of sec.split(/\r?\n/)) {
      const triples = [...line.matchAll(tripleRe)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
      if (triples.length !== 7) continue;
      const firstIdx = line.search(/\d+\.\d+\s*\/\s*\d+\.\d+\s*\/\s*\d+\.\d+/);
      const rawName = cleanCell(line.slice(0, firstIdx).replace(/[^\x20-\x7e]/g, ' '));
      if (!rawName) continue;

      const avg3 = (t: number[]) => round((t[0] + t[1] + t[2]) / 3, 1);
      const [screenplay, interview, daily, meeting, healthcare, customer, overall] = triples;
      const mapped = MODEL_MAP[rawName];
      const row: LeaderboardRow = {
        model: mapped ? mapped.model : guardSnapshot(rawName),
        score: avg3(overall),
        metrics: {
          screenplay: avg3(screenplay),
          interview: avg3(interview),
          daily: avg3(daily),
          meeting: avg3(meeting),
          healthcare: avg3(healthcare),
          customer: avg3(customer),
          completeness: overall[0],
          conciseness: overall[1],
          faithfulness: overall[2],
        },
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 28) throw new Error(`OmniCSEval Table 4 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
