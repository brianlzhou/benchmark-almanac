import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.02043';

interface CompAcc {
  colorSwap: number[];
  colorConf: number[];
  shapeSwap: number[];
  shapeConf: number[];
  posSwap: number[];
  posConf: number[];
  sizeSwap: number[];
  sizeConf: number[];
}

function emptyAcc(): CompAcc {
  return {
    colorSwap: [],
    colorConf: [],
    shapeSwap: [],
    shapeConf: [],
    posSwap: [],
    posConf: [],
    sizeSwap: [],
    sizeConf: [],
  };
}

function mean(xs: number[]): number | undefined {
  return xs.length ? round(xs.reduce((a, b) => a + b, 0) / xs.length, 2) : undefined;
}

const board: Leaderboard = {
  benchmark: 'auto-comp',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-SA 4.0 (arXiv:2602.02043)',
  headline: 'Mean Swap accuracy (%) across four compositional binding tasks at N=2 and N=3 under minimal and contextual settings (Tables 5, 12, and 13)',
  parts: {
    confusionAvg: { name: 'Confusion Avg', group: 'Summary', unit: '%', better: 'higher' },
    colorSwap: { name: 'Color Swap', group: 'Swap Accuracy', unit: '%', better: 'higher' },
    shapeColorSwap: { name: 'Shape-Color Swap', group: 'Swap Accuracy', unit: '%', better: 'higher' },
    positionSwap: { name: 'Position Swap', group: 'Swap Accuracy', unit: '%', better: 'higher' },
    relSizeSwap: { name: 'Relative Size Swap', group: 'Swap Accuracy', unit: '%', better: 'higher' },
    colorConf: { name: 'Color Confusion', group: 'Confusion Accuracy', unit: '%', better: 'higher' },
    shapeColorConf: { name: 'Shape-Color Confusion', group: 'Confusion Accuracy', unit: '%', better: 'higher' },
    positionConf: { name: 'Position Confusion', group: 'Confusion Accuracy', unit: '%', better: 'higher' },
    relSizeConf: { name: 'Relative Size Confusion', group: 'Confusion Accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'Gemma 3-12B': 'gemma-3-12b',
    'Qwen 2.5-7B': 'qwen2-5-vl-7b',
    'InternVL 3-14B': 'internvl3-14b',
    'Qwen 2.5-72B': 'qwen2-5-vl-72b',
    'InternVL 3-78B': 'internvl3-78b',
    'Qwen 3.5-122B': 'qwen3-5-122b-a10b',
    'S-SO400M-P14-384': 'siglip-so400m-patch14-384',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t5 = tables.find((t) => /Table 5\b/i.test(t.caption) && /Auto-Comp/i.test(t.caption));
    const t12 = tables.find((t) => /Table 12\b/i.test(t.caption) && /Color and Position/i.test(t.caption));
    const t13 = tables.find((t) => /Table 13\b/i.test(t.caption) && /Shape-Color and Relative Size/i.test(t.caption));
    if (!t5 || !t12 || !t13) throw new Error('Auto-Comp Tables 5, 12, and 13 not found');

    const byModel = new Map<string, CompAcc>();
    const ensure = (m: string): CompAcc => {
      if (!byModel.has(m)) byModel.set(m, emptyAcc());
      return byModel.get(m)!;
    };

    // 1. Parse the 6 MLLMs from Table 5 (columns 7..12; columns 3..6 are contrastive VLMs covered in full by Tables 12 & 13)
    const header = t5.rows[0] ?? [];
    const mllmCols = header
      .map((h, i) => ({ name: h.trim(), idx: i }))
      .filter(({ idx, name }) => idx >= 7 && !!name);

    for (const r of t5.rows.slice(1)) {
      const task = r[0]?.trim() ?? '';
      const n = r[1]?.trim() ?? '';
      if (!/^[23]$/.test(n)) continue;
      for (const { name, idx } of mllmCols) {
        const cell = r[idx]?.trim() ?? '';
        const parts = cell.split('/');
        if (parts.length !== 2) continue;
        const sw = firstNum(parts[0]);
        const cf = firstNum(parts[1]);
        if (sw === undefined || cf === undefined) continue;
        const acc = ensure(name);
        if (/^Color$/i.test(task)) {
          acc.colorSwap.push(sw);
          acc.colorConf.push(cf);
        } else if (/^Shape-Color$/i.test(task)) {
          acc.shapeSwap.push(sw);
          acc.shapeConf.push(cf);
        } else if (/^Position$/i.test(task)) {
          acc.posSwap.push(sw);
          acc.posConf.push(cf);
        } else if (/^Relative Size$/i.test(task)) {
          acc.sizeSwap.push(sw);
          acc.sizeConf.push(cf);
        }
      }
    }

    // 2. Parse all 20 contrastive VLMs from Tables 12 (Color + Position) and 13 (Shape-Color + Relative Size)
    for (const r of t12.rows) {
      const name = r[1]?.trim() ?? '';
      if (!name || /^(Model|Swap)$/i.test(name) || isRefRow(name)) continue;
      const nums = Array.from({ length: 16 }, (_, i) => firstNum(r[i + 2]));
      if (nums.some((v) => v === undefined)) continue;
      const vs = nums as number[];
      const acc = ensure(name);
      acc.colorSwap.push(vs[0], vs[2], vs[4], vs[6]);
      acc.colorConf.push(vs[1], vs[3], vs[5], vs[7]);
      acc.posSwap.push(vs[8], vs[10], vs[12], vs[14]);
      acc.posConf.push(vs[9], vs[11], vs[13], vs[15]);
    }

    for (const r of t13.rows) {
      const name = r[1]?.trim() ?? '';
      if (!name || /^(Model|Swap)$/i.test(name) || isRefRow(name)) continue;
      const nums = Array.from({ length: 16 }, (_, i) => firstNum(r[i + 2]));
      if (nums.some((v) => v === undefined)) continue;
      const vs = nums as number[];
      const acc = ensure(name);
      acc.shapeSwap.push(vs[0], vs[2], vs[4], vs[6]);
      acc.shapeConf.push(vs[1], vs[3], vs[5], vs[7]);
      acc.sizeSwap.push(vs[8], vs[10], vs[12], vs[14]);
      acc.sizeConf.push(vs[9], vs[11], vs[13], vs[15]);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, acc] of byModel) {
      const allSwap = [...acc.colorSwap, ...acc.shapeSwap, ...acc.posSwap, ...acc.sizeSwap];
      const allConf = [...acc.colorConf, ...acc.shapeConf, ...acc.posConf, ...acc.sizeConf];
      if (allSwap.length < 16 || allConf.length < 16) continue;

      const score = mean(allSwap);
      const confusionAvg = mean(allConf);
      if (score === undefined || confusionAvg === undefined) continue;

      const metrics: Record<string, number> = { confusionAvg };
      const cs = mean(acc.colorSwap);
      const ss = mean(acc.shapeSwap);
      const ps = mean(acc.posSwap);
      const rs = mean(acc.sizeSwap);
      const cc = mean(acc.colorConf);
      const sc = mean(acc.shapeConf);
      const pc = mean(acc.posConf);
      const rc = mean(acc.sizeConf);
      if (cs !== undefined) metrics.colorSwap = cs;
      if (ss !== undefined) metrics.shapeColorSwap = ss;
      if (ps !== undefined) metrics.positionSwap = ps;
      if (rs !== undefined) metrics.relSizeSwap = rs;
      if (cc !== undefined) metrics.colorConf = cc;
      if (sc !== undefined) metrics.shapeColorConf = sc;
      if (pc !== undefined) metrics.positionConf = pc;
      if (rc !== undefined) metrics.relSizeConf = rc;

      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
