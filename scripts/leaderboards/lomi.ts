import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.299.pdf';

// Footnote 10 specifies gpt-5-mini-2025-08-07 for GPT5-mini
const MODEL_MAP: Record<string, string> = {
  'Llama3-8B-Instruct': 'Llama-3-8B-Instruct',
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-32B': 'Qwen3-32B',
  'GPT5-mini': 'gpt-5-mini-2025-08-07',
};

const HARNESS_MAP: Record<string, string> = {
  Direct: 'Direct',
  'Sentence-RAG': 'Sentence-RAG',
  'S LANG OWL': 'SlangOwl',
  SLANGOWL: 'SlangOwl',
  DEREA: 'DEREA',
};

const board: Leaderboard = {
  benchmark: 'lomi',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.299/',
  feed: FEED,
  terms: 'Table 4 from the LoMI ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Plain mean of All-language COMET, semantic fidelity (LLMq), and contextual consistency (LLMc) scores across English to Chinese, German, and French translation (Table 4).',
  harnesses: 'system',
  reference: ['Direct'],
  parts: {
    comet: { name: 'All COMET', unit: 'score' },
    llmq: { name: 'All Semantic Fidelity (LLMq)', unit: 'score' },
    llmc: { name: 'All Contextual Consistency (LLMc)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /En\s*⇒\s*Zh\s+En\s*⇒\s*De\s+En\s*⇒\s*Fr\s+All/, /Table 4:\s*Main results/, 4500);
    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const line of sec.split(/\r?\n/)) {
      const trimmed = cleanCell(line);
      if (!trimmed) continue;
      if (trimmed in MODEL_MAP) {
        currentModel = MODEL_MAP[trimmed];
        continue;
      }
      if (!currentModel) continue;
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9 -]{2,20}?)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const sysKey = cleanCell(m[1]);
      const harness = HARNESS_MAP[sysKey] ?? sysKey;
      const comet = Number(m[11]);
      const llmq = Number(m[12]);
      const llmc = Number(m[13]);
      rows.push({
        model: guardSnapshot(currentModel),
        harness,
        score: round((comet + llmq + llmc) / 3, 2),
        metrics: { comet, llmq, llmc },
      });
    }
    if (rows.length < 16) throw new Error(`LoMI Table 4 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
