import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.03490';

// Table 13 lists exact Hugging Face checkpoints; normalize HF IDs to catalog names where helpful.
const HF_NAME_MAP: Record<string, string> = {
  'Qwen/Qwen3-1.7B': 'Qwen3-1.7B',
  'meta-llama/Llama-3.2-3B-Instruct': 'Llama-3.2-3B-Instruct',
  'microsoft/Phi-4-mini-instruct': 'Phi-4 Mini',
  'google/gemma-3-4b-it': 'Gemma 3 4B',
  'Qwen/Qwen3-4B': 'Qwen3-4B',
  'meta-llama/Llama-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'Qwen/Qwen3-8B': 'Qwen3-8B',
  'microsoft/phi-4': 'Phi-4',
  'Qwen/Qwen2.5-14B-Instruct': 'Qwen2.5-14B-Instruct',
  'Qwen/Qwen3-14B': 'Qwen3-14B',
  'Qwen/Qwen3-32B': 'Qwen3-32B',
  'meta-llama/Llama-3.1-70B-Instruct': 'Llama-3.1-70B-Instruct',
  'meta-llama/Llama-3.3-70B-Instruct': 'Llama-3.3-70B-Instruct',
  'Qwen/Qwen2.5-72B-Instruct': 'Qwen2.5-72B-Instruct',
};

const SETTINGS = [
  { name: 'Retrieve (Base)', f1Col: 1, simCol: 2 },
  { name: 'Retrieve (CoT)', f1Col: 3, simCol: 4 },
  { name: 'Highlight (Base)', f1Col: 5, simCol: 6 },
  { name: 'Highlight (CoT)', f1Col: 7, simCol: 8 },
] as const;

export default {
  benchmark: 'seer-emotion',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SEER (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 3, 4, and 13.`,
  aliases: {
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  headline: 'SEER unweighted mean token-level F1 score across Task 1 (Single-Sentence) and Task 2 (Multi-Sentence) from Tables 3 and 4 by prompt setting, with per-task F1 in parts and cosine similarity scores in stats.',
  parts: {
    task1F1: { name: 'Task 1 Single-Sentence F1', group: 'Task' },
    task2F1: { name: 'Task 2 Multi-Sentence F1', group: 'Task' },
  },
  stats: {
    meanSim: { name: 'Mean Cosine Similarity', unit: 'score', better: 'higher' },
    task1Sim: { name: 'Task 1 Cosine Similarity', unit: 'score', better: 'higher' },
    task2Sim: { name: 'Task 2 Cosine Similarity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Task 1/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /Task 2/i.test(x.caption));
    const t13 = tables.find((x) => /Table 13\b/i.test(x.caption) && /Hugging Face model checkpoint/i.test(x.caption));
    if (!t3 || !t4 || !t13) throw new Error('seer-emotion: Tables 3, 4, or 13 not found');

    const ckptMap = new Map<string, string>();
    for (const r of t13.rows.slice(1)) {
      const mName = (r[0] ?? '').trim();
      const hf = (r[2] ?? '').trim();
      if (mName && hf) ckptMap.set(mName, HF_NAME_MAP[hf] ?? hf);
    }

    type TaskScores = Record<string, { f1: number; sim?: number }>;
    const parseTask = (tbl: typeof t3): Map<string, TaskScores> => {
      const out = new Map<string, TaskScores>();
      for (const r of tbl.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (
          !raw ||
          isRefRow(raw) ||
          /^\d+(?:\.\d+)?(?:-\d+)?B$|^Human\b|^Best$/i.test(raw)
        ) {
          continue;
        }
        const sc: TaskScores = {};
        for (const s of SETTINGS) {
          const f1 = firstNum(r[s.f1Col]);
          if (f1 === undefined) continue;
          const sim = firstNum(r[s.simCol]);
          sc[s.name] = { f1, sim };
        }
        if (Object.keys(sc).length > 0) out.set(raw, sc);
      }
      return out;
    };

    const m1 = parseTask(t3);
    const m2 = parseTask(t4);
    const rows: LeaderboardRow[] = [];

    for (const [raw, s1] of m1) {
      const s2 = m2.get(raw);
      if (!s2) continue;
      const model = guardSnapshot(ckptMap.get(raw) ?? raw);
      for (const s of SETTINGS) {
        const v1 = s1[s.name];
        const v2 = s2[s.name];
        if (!v1 || !v2) continue;
        const meanF1 = round((v1.f1 + v2.f1) / 2, 3);
        const metrics: Record<string, number> = {
          task1F1: round(v1.f1, 3),
          task2F1: round(v2.f1, 3),
        };
        if (v1.sim !== undefined) metrics.task1Sim = round(v1.sim, 3);
        if (v2.sim !== undefined) metrics.task2Sim = round(v2.sim, 3);
        if (v1.sim !== undefined && v2.sim !== undefined) {
          metrics.meanSim = round((v1.sim + v2.sim) / 2, 3);
        }
        rows.push({
          model,
          setting: s.name,
          score: meanF1,
          metrics,
        });
      }
    }

    if (rows.length < 30) throw new Error(`seer-emotion: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
