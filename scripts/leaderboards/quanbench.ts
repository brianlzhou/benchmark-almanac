import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.16779';

// DeepSeek V3, DeepSeek R1, and Gemini 2.5 Flash have no exact API snapshot specified -> left guarded.
const MODEL_MAP: Record<string, string> = {
  'CodeLlama-34b-Instruct': 'CodeLlama-34B-Instruct',
};

export default {
  benchmark: 'quanbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from QuanBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables IV and V.`,
  headline: 'Executable quantum code generation Pass@1 (%) across sampling temperatures on QuanBench from Table IV, with matching Pass@5 (%) from Table V in stats.',
  stats: {
    passAt5: { name: 'Pass@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t4 = tables.find((x) => /TABLE IV:/i.test(x.caption) && /Pass@1/i.test(x.caption));
    const t5 = tables.find((x) => /TABLE V:/i.test(x.caption) && /Pass@5/i.test(x.caption));
    if (!t4 || !t5) throw new Error('quanbench: Table IV or Table V not found');

    const temps = ['0.1', '0.5', '0.8', '1.0'];
    const p5Map = new Map<string, number[]>();
    for (const r of t5.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const vals = [1, 2, 3, 4].map((i) => firstNum(r[i]));
      if (vals.every((v): v is number => v !== undefined)) {
        p5Map.set(raw.toLowerCase(), vals);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const p5 = p5Map.get(raw.toLowerCase());
      for (let i = 0; i < temps.length; i++) {
        const v1 = firstNum(r[1 + i]);
        if (v1 === undefined) continue;
        const metrics: Record<string, number> = {};
        if (p5 && p5[i] !== undefined) metrics.passAt5 = round(p5[i], 1);
        rows.push({
          model,
          setting: `temp=${temps[i]}`,
          score: round(v1, 1),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 24) throw new Error(`quanbench: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
