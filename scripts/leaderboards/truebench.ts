import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.776.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw.replace(/\s*\([^)]*(?:19|20)\d\d[^)]*\)\s*$/, ''));
  if (/^Claude-3\.5-Sonnet\s*\(2024-06-20\)$/i.test(s)) return { model: 'Claude-3.5-Sonnet (2024-06-20)' };
  if (/^Claude-3\.5-Sonnet\s*\(2024-10-22\)$/i.test(s)) return { model: 'Claude-3.5-Sonnet (2024-10-22)' };
  if (/^Claude-3\.7-Sonnet-Thinking$/i.test(s)) return { model: 'Claude 3.7 Sonnet', setting: 'thinking' };
  if (/^Claude-3\.7-Sonnet$/i.test(s)) return { model: 'Claude 3.7 Sonnet', setting: 'non-thinking' };
  if (/^Qwen-QwQ-32B$/i.test(s)) return { model: 'QwQ-32B' };
  if (/^Llama4-Scout$/i.test(s)) return { model: 'Llama-4-Scout' };
  if (/^Llama4-Maverick$/i.test(s)) return { model: 'Llama-4-Maverick' };
  return { model: guardSnapshot(s) };
}

function parseTrueBenchTable(sec: string, expectedCols: number): Map<string, number[]> {
  const out = new Map<string, number[]>();
  const re = new RegExp(`^\\s*(.+?)\\s+((?:\\d+\\.\\d+\\s+){${expectedCols - 1}}\\d+\\.\\d+)\\s*$`);
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(re);
    if (!m) continue;
    const raw = cleanCell(m[1]);
    if (!raw || /^Model\b/i.test(raw)) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== expectedCols) continue;
    out.set(raw, nums);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'truebench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.776/',
  feed: FEED,
  terms: 'Tables 5 and 6 from the TRUEBench Findings of EMNLP 2025 paper (2025.findings-emnlp.776, ACL Anthology, CC BY 4.0).',
  aliases: {
    'Claude-3.5-Sonnet (2024-06-20)': 'claude-3-5-sonnet',
    'Claude-3.5-Sonnet (2024-10-22)': 'claude-3-5-sonnet-october-2024',
    'Gemma-2-27B-it': 'gemma-2-27b',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  parts: {
    contentGen: { name: 'Content Generation', group: 'Category' },
    editing: { name: 'Editing', group: 'Category' },
    dataAnalysis: { name: 'Data Analysis', group: 'Category' },
    reasoning: { name: 'Reasoning', group: 'Category' },
    hallucination: { name: 'Hallucination', group: 'Category' },
    safety: { name: 'Safety', group: 'Category' },
    repetition: { name: 'Repetition', group: 'Category' },
    summarization: { name: 'Summarization', group: 'Category' },
    translation: { name: 'Translation', group: 'Category' },
    multiTurn: { name: 'Multi-Turn', group: 'Category' },
    ko: { name: 'Korean', group: 'Language' },
    en: { name: 'English', group: 'Language' },
    ja: { name: 'Japanese', group: 'Language' },
    zh: { name: 'Chinese', group: 'Language' },
    pl: { name: 'Polish', group: 'Language' },
    de: { name: 'German', group: 'Language' },
    pt: { name: 'Portuguese', group: 'Language' },
    es: { name: 'Spanish', group: 'Language' },
    fr: { name: 'French', group: 'Language' },
    it: { name: 'Italian', group: 'Language' },
    ru: { name: 'Russian', group: 'Language' },
    vi: { name: 'Vietnamese', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t5Sec = sliceBetween(text, /Overall Content Generation Editing Data Analysis/, /Table 5:\s*Performance of LLMs on TRUEBench for each category/i, 12000);
    const t6Sec = sliceBetween(text, /Overall\s+KO\s+EN\s+JA\s+ZH\s+PL\s+DE/, /Table 6:\s*Performance of LLMs on TRUEBench for each language/i, 12000);
    const t5 = parseTrueBenchTable(t5Sec, 11);
    const t6 = parseTrueBenchTable(t6Sec, 13);
    if (t5.size !== 32 || t6.size !== 32) {
      throw new Error(`truebench: expected 32 rows per table, got t5=${t5.size}, t6=${t6.size}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, c] of t5.entries()) {
      const l = t6.get(raw);
      if (!l) throw new Error(`truebench: missing Table 6 row for ${raw}`);
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        setting,
        score: round(c[0], 2),
        metrics: {
          contentGen: c[1],
          editing: c[2],
          dataAnalysis: c[3],
          reasoning: c[4],
          hallucination: c[5],
          safety: c[6],
          repetition: c[7],
          summarization: c[8],
          translation: c[9],
          multiTurn: c[10],
          ko: l[1],
          en: l[2],
          ja: l[3],
          zh: l[4],
          pl: l[5],
          de: l[6],
          pt: l[7],
          es: l[8],
          fr: l[9],
          it: l[10],
          ru: l[11],
          vi: l[12],
        },
      });
    }
    return rows;
  },
};

export default board;
