import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.25990';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/e\s*m\s*o\s*n\s*u\s*m/i.test(s)) return 'emo_num + Qwen3-30B (cascaded)';
  if (/e\s*m\s*o\s*d\s*e\s*s/i.test(s)) return 'emo_des + Qwen3-30B (cascaded)';
  // Paper does not specify Instruct vs Thinking for Qwen3-Omni-30B.
  if (/^Qwen3-Omni-30B$/i.test(s)) return 'Qwen3-Omni-30B-A3B (variant unspecified)';
  return guardSnapshot(s);
}

export default {
  benchmark: 'speecheq',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpeechEQ (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY-NC-SA 4.0.`,
  headline: 'Cohort-normalized Speech Emotional Intelligence Quotient (SEQ) score from Table 2, with turn-level and trajectory selection accuracies, inference cost per 100 examples, latency, and throughput in stats.',
  aliases: {
    'Qwen2.5-Omni-3B': 'qwen2-5-omni-3b',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'Kimi-Audio-7B-Instruct': 'kimi-audio-7b-instruct',
    'MiMo-Audio-7B-Instruct': 'mimo-audio-7b-instruct',
  },
  stats: {
    acc1: { name: 'Turn 1 Accuracy', unit: '%', better: 'higher' },
    acc2: { name: 'Turn 2 Accuracy', unit: '%', better: 'higher' },
    accTraj: { name: 'Trajectory Accuracy', unit: '%', better: 'higher' },
    costPer100: { name: 'Cost per 100 Examples', unit: 'usd', better: 'lower' },
    latency: { name: 'Average Latency', unit: 'seconds', better: 'lower' },
    speed: { name: 'Throughput', unit: 'tokens/s', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /SpeechEQ evaluation results/i.test(x.caption),
    );
    if (!t) throw new Error('speecheq: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /Uniform Random|Cascaded Pipelines|End-to-End/i.test(raw) || isRefRow(raw)) continue;
      const score = firstNum(r[4]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const a1 = firstNum(r[1]);
      const a2 = firstNum(r[2]);
      const at = firstNum(r[3]);
      const cost100 = firstNum(r[5]);
      const lat = firstNum(r[6]);
      const spd = firstNum(r[7]);
      if (a1 !== undefined) metrics.acc1 = round(a1 * 100, 1);
      if (a2 !== undefined) metrics.acc2 = round(a2 * 100, 1);
      if (at !== undefined) metrics.accTraj = round(at * 100, 1);
      if (cost100 !== undefined) metrics.costPer100 = round(cost100, 2);
      if (lat !== undefined) metrics.latency = round(lat, 1);
      if (spd !== undefined) metrics.speed = round(spd, 1);

      rows.push({
        model: normalizeModel(raw),
        score: round(score, 2),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`speecheq: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
