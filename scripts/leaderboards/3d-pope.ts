import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://3d-grand.github.io';

export default {
  benchmark: '3d-pope',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official 3D-GRAND / 3D-POPE project website (3d-grand.github.io, CVPR 2025).',
  headline: 'Plain unweighted mean binary object-presence accuracy (%) across Random, Popular, and Adversarial splits on ScanNet200 Val from the official 3D-POPE table.',
  parts: {
    random: 'Random split accuracy',
    popular: 'Popular split accuracy',
    adversarial: 'Adversarial split accuracy',
  },
  stats: {
    meanF1: { name: 'Mean F1 score across splits', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find(
      (t) => /3D-POPE/i.test(t[0]?.[1] ?? '') && /F1 Score/i.test(t[0]?.[5] ?? ''),
    );
    if (!tbl) throw new Error('3d-pope: evaluation table not found');

    let split: 'random' | 'popular' | 'adversarial' | '' = '';
    const byModel = new Map<string, { acc: Record<string, number>; f1: number[] }>();
    for (const r of tbl.slice(1)) {
      let model = '';
      let f1Idx = -1;
      let accIdx = -1;
      if (r.length >= 8) {
        if (/Random/i.test(r[1])) split = 'random';
        else if (/Popular/i.test(r[1])) split = 'popular';
        else if (/Adversarial/i.test(r[1])) split = 'adversarial';
        model = r[2]; f1Idx = 5; accIdx = 6;
      } else if (r.length === 7) {
        if (/Random/i.test(r[0])) split = 'random';
        else if (/Popular/i.test(r[0])) split = 'popular';
        else if (/Adversarial/i.test(r[0])) split = 'adversarial';
        model = r[1]; f1Idx = 4; accIdx = 5;
      } else if (r.length === 6) {
        model = r[0]; f1Idx = 3; accIdx = 4;
      }
      model = model.trim();
      if (!split || !model || /Random Baseline/i.test(model)) continue;
      if (/^Ours\b/i.test(model)) model = '3D-GRAND (zero-shot Grounding)';
      const f1 = num(r[f1Idx]);
      const acc = num(r[accIdx]);
      if (acc === undefined) continue;
      let rec = byModel.get(model);
      if (!rec) { rec = { acc: {}, f1: [] }; byModel.set(model, rec); }
      rec.acc[split] = acc;
      if (f1 !== undefined) rec.f1.push(f1);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.acc.random === undefined || rec.acc.popular === undefined || rec.acc.adversarial === undefined) continue;
      const meanAcc = Math.round(((rec.acc.random + rec.acc.popular + rec.acc.adversarial) / 3) * 100) / 100;
      const metrics: Record<string, number> = { ...rec.acc };
      if (rec.f1.length === 3) {
        metrics.meanF1 = Math.round((rec.f1.reduce((a, b) => a + b, 0) / 3) * 100) / 100;
      }
      rows.push({ model, score: meanAcc, metrics });
    }
    if (rows.length < 4) throw new Error(`3d-pope: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
