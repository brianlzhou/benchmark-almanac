// AccidentBench: official leaderboard tables on accident-bench.github.io across Land, Air, and Water domains
// and Easy, Medium, and Hard difficulty tiers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { cleanModel, guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://accident-bench.github.io/#leaderboard-land-air';
const FEED = 'https://accident-bench.github.io/';

const board: Leaderboard = {
  benchmark: 'accidentbench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the AccidentBench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean of the overall average accuracies across the Land, Air, and Water domains and Easy, Medium, and Hard difficulty tiers.',
  parts: {
    land: { name: 'Land', group: 'Domain' },
    air: { name: 'Air', group: 'Domain' },
    water: { name: 'Water', group: 'Domain' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const ts = tables(html);
    if (ts.length < 3) throw new Error(`AccidentBench: expected 3 tables, found ${ts.length}`);
    const domains = ['land', 'air', 'water'] as const;

    interface Acc {
      model: string;
      setting?: string;
      params?: number;
      byDomain: Record<string, number[]>;
      byDiff: Record<string, number[]>;
      all: number[];
    }
    const map = new Map<string, Acc>();

    for (let ti = 0; ti < 3; ti++) {
      const dom = domains[ti];
      let diff = '';
      for (const r of ts[ti].slice(2)) {
        if (r.length < 4) continue;
        let idx = 0;
        const first = r[0].text.trim();
        if (/^(Hard|Medium|Easy)$/i.test(first)) {
          diff = first.toLowerCase();
          idx = 1;
        }
        if (!diff) continue;
        const rawName = cleanModel(r[idx]?.text ?? '');
        const size = (r[idx + 1]?.text ?? '').trim();
        const over = num(r[idx + 2]?.text);
        if (!rawName || over === undefined) continue;

        let setting: string | undefined;
        let baseName = rawName;
        if (/\bno-?think\b/i.test(baseName)) {
          setting = 'No-thinking';
          baseName = baseName.replace(/\s*no-?think\b/i, '').trim();
        } else if (/\bthink\b/i.test(baseName)) {
          setting = 'Thinking';
          baseName = baseName.replace(/\s*think\b/i, '').trim();
        }
        const sizeMatch = size.match(/^(\d+(?:\.\d+)?)B$/i);
        const params = sizeMatch ? Number(sizeMatch[1]) : undefined;
        const fullName = sizeMatch && !baseName.toLowerCase().includes(size.toLowerCase()) ? `${baseName}-${size}` : baseName;
        const model = guardSnapshot(fullName);
        const k = `${model}||${setting ?? ''}`;
        let acc = map.get(k);
        if (!acc) {
          acc = { model, setting, params, byDomain: {}, byDiff: {}, all: [] };
          map.set(k, acc);
        }
        if (params !== undefined && acc.params === undefined) acc.params = params;
        (acc.byDomain[dom] ??= []).push(over);
        (acc.byDiff[diff] ??= []).push(over);
        acc.all.push(over);
      }
    }

    const avg = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length);
    const rows: LeaderboardRow[] = [];
    for (const acc of map.values()) {
      if (acc.all.length < 3) continue;
      const metrics: Record<string, number> = {};
      for (const d of domains) if (acc.byDomain[d]?.length) metrics[d] = avg(acc.byDomain[d]);
      for (const lv of ['easy', 'medium', 'hard']) if (acc.byDiff[lv]?.length) metrics[lv] = avg(acc.byDiff[lv]);
      rows.push({
        model: acc.model,
        ...(acc.setting ? { setting: acc.setting } : {}),
        ...(acc.params !== undefined ? { params: acc.params } : {}),
        score: avg(acc.all),
        metrics,
      });
    }
    if (!rows.length) throw new Error('AccidentBench: no rows parsed');
    return rows;
  },
};

export default board;
