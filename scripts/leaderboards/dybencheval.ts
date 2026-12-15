import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1894.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (/^GPT-5\.2-thinking$/i.test(s)) return { model: 'GPT-5.2', setting: 'Thinking' };
  if (/^Claude-opus-4-5-20251101-thinking$/i.test(s)) return { model: 'claude-opus-4-5-20251101', setting: 'Thinking' };
  const map: Record<string, string> = {
    'Gemini-3-pro-preview': 'gemini-3-pro-preview',
    'Qwen3-235b-a22b-instruct-2507': 'Qwen3-235B-A22B-Instruct-2507',
    'Qwen3-30b-a3b-instruct-2507': 'Qwen3-30B-A3B-Instruct-2507',
    'Qwen3-8b': 'Qwen3-8B',
    'Llama-3.1-70b-instruct': 'Llama-3.1-70B-Instruct',
    'Llama-3.1-8b-instruct': 'Llama-3.1-8B-Instruct',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'dybencheval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1894/',
  feed: FEED,
  terms: 'Table 4 from the DyBenchEval Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall generated-sample coherence score (1 to 10 LLM-as-a-Judge scale, Gemini 3 Pro judge) on DyBenchEval (Table 4), with correctness and internal/external diversity metrics in stats.',
  stats: {
    correctness: { name: 'Correctness', unit: 'score', better: 'higher' },
    dist2: { name: 'Distinct-2', unit: 'score', better: 'higher' },
    vendi: { name: 'Vendi Score', unit: 'score', better: 'higher' },
    bleu4: { name: 'BLEU-4 vs Seed', unit: 'score', better: 'lower' },
    semSim: { name: 'Semantic Similarity vs Seed', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /LLM Judge \(↑\)\s+LLM Judge \(↑\)\s+Dist-2/, /Table 4:\s*Coherence, correctness, and diversity/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[2]),
        metrics: {
          correctness: Number(m[3]),
          dist2: Number(m[4]),
          vendi: Number(m[5]),
          bleu4: Number(m[6]),
          semSim: Number(m[7]),
        },
      });
    }
    if (rows.length < 11) throw new Error(`DyBenchEval Table 4 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
