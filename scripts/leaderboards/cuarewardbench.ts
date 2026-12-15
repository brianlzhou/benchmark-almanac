import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.18596';

const MODEL_MAP: Record<string, string> = {
  'Qwen2.5VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'GLM-4.5V-106B': 'GLM-4.5V',
  'GUI-OWL-7B': 'GUI-Owl-7B',
  'GUI-OWL-32B': 'GUI-Owl-32B',
};

export default {
  benchmark: 'cuarewardbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CUARewardBench (arXiv:${ARXIV}) HTML Tables 4 and 5, licensed under CC BY 4.0.`,
  headline: 'Mean overall accuracy (%) across outcome reward modeling (ORM, Table 4) and process reward modeling (PRM, Table 5) on CUARewardBench for each model and prompt setup, with ORM and PRM accuracy in parts and precision, NPV, recall, and specificity in stats.',
  parts: {
    ormOa: { name: 'ORM Overall Accuracy', group: 'Task' },
    prmOa: { name: 'PRM Overall Accuracy', group: 'Task' },
  },
  stats: {
    ormPrecision: { name: 'ORM Precision', unit: '%', better: 'higher' },
    ormNpv: { name: 'ORM Negative Predictive Value', unit: '%', better: 'higher' },
    ormRecall: { name: 'ORM Recall', unit: '%', better: 'higher' },
    ormSpecificity: { name: 'ORM Specificity', unit: '%', better: 'higher' },
    prmPrecision: { name: 'PRM Precision', unit: '%', better: 'higher' },
    prmNpv: { name: 'PRM Negative Predictive Value', unit: '%', better: 'higher' },
    prmRecall: { name: 'PRM Recall', unit: '%', better: 'higher' },
    prmSpecificity: { name: 'PRM Specificity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t4 = tables.find((x) => /Table 4:/i.test(x.caption) && /outcome reward models/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5:/i.test(x.caption) && /process reward models/i.test(x.caption));
    if (!t4 || !t5) throw new Error('cuarewardbench: Table 4 or Table 5 not found');

    type Stats = { p: number; npv: number; r: number; s: number; oa: number };
    const parseRewardTable = (rows: string[][]) => {
      const out = new Map<string, Stats>();
      let sec = '';
      for (const r of rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw) continue;
        if (/^(?:zerogui|opencua_reflector|sewsm|voting-majority|voting-strict_unanimous)$/i.test(raw)) {
          sec = raw.toLowerCase();
          continue;
        }
        if (sec.startsWith('voting-')) continue;
        const p = firstNum(r[1]);
        const npv = firstNum(r[2]);
        const rec = firstNum(r[3]);
        const sp = firstNum(r[4]);
        const oa = firstNum(r[5]);
        if (p === undefined || npv === undefined || rec === undefined || sp === undefined || oa === undefined) continue;
        // Group prompt configurations: baseline prompt (zerogui for ORM / opencua_reflector for PRM) vs sewsm
        const setting = sec === 'sewsm' ? 'sewsm' : 'default prompt';
        out.set(`${raw}\u0000${setting}`, { p, npv, r: rec, s: sp, oa });
      }
      return out;
    };

    const orm = parseRewardTable(t4.rows);
    const prm = parseRewardTable(t5.rows);
    const rows: LeaderboardRow[] = [];
    for (const [k, o] of orm) {
      const p = prm.get(k);
      if (!p) continue;
      const [rawModel, setting] = k.split('\u0000');
      rows.push({
        model: guardSnapshot(MODEL_MAP[rawModel] ?? rawModel),
        setting,
        score: round((o.oa + p.oa) / 2, 2),
        metrics: {
          ormOa: round(o.oa, 1),
          prmOa: round(p.oa, 1),
          ormPrecision: round(o.p, 1),
          ormNpv: round(o.npv, 1),
          ormRecall: round(o.r, 1),
          ormSpecificity: round(o.s, 1),
          prmPrecision: round(p.p, 1),
          prmNpv: round(p.npv, 1),
          prmRecall: round(p.r, 1),
          prmSpecificity: round(p.s, 1),
        },
      });
    }
    if (rows.length < 12) throw new Error(`cuarewardbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
