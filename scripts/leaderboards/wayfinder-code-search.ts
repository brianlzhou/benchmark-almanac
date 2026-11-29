// Wayfinder Code Search (hweller1/wayfinder), read from the official GitHub README Results tables.
// Headline score is end-to-end bug-fix pass rate (%) when paired with the coding agent, keeping 95% CI when reported.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const SITE = 'https://github.com/hweller1/wayfinder';
const FEED = 'https://raw.githubusercontent.com/hweller1/wayfinder/main/README.md';

const clean = (s: string) => text(s.replace(/[*`]/g, '')).trim();
const pct = (v: number) => Math.round(v * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'wayfinder-code-search',
  url: SITE,
  feed: FEED,
  notModels: /^(No search|Right files given)$/i,
  terms: 'Public Wayfinder repository results (Apache-2.0). The almanac credits and links github.com/hweller1/wayfinder.',
  stats: {
    reportedRecall: { name: 'Reported recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const sec = md.match(/##\s+Results\s*\n([\s\S]*?)(?:\n##\s|$)/i);
    if (!sec) throw new Error('Wayfinder Results section missing');

    // Parse all markdown tables inside ## Results.
    const mdTables: string[][][] = [];
    let cur: string[][] = [];
    for (const line of sec[1].split(/\r?\n/)) {
      if (line.trim().startsWith('|')) {
        const cells = line.split('|').slice(1, -1).map(clean);
        if (!cells.every((c) => /^:?-+:?$/.test(c))) cur.push(cells);
      } else if (cur.length) {
        mdTables.push(cur);
        cur = [];
      }
    }
    if (cur.length) mdTables.push(cur);

    const passTbl = mdTables.find((t) => t[0]?.[0]?.toLowerCase() === 'searcher' && t[0]?.[1]?.toLowerCase().includes('pass rate'));
    if (!passTbl || passTbl.length < 2) throw new Error('Wayfinder pass-rate table missing');

    const costTbl = mdTables.find((t) => t[0]?.[0]?.toLowerCase() === 'model' && t[0]?.[1]?.toLowerCase().includes('recall'));
    const extraByName = new Map<string, { recall?: number; cost?: number }>();
    if (costTbl) {
      for (const r of costTbl.slice(1)) {
        const name = (r[0] ?? '').split(',')[0].trim().toLowerCase();
        const rec = Number(r[1]);
        const costM = (r[2] ?? '').match(/\$([\d.]+)/);
        if (name) {
          extraByName.set(name, {
            ...(Number.isFinite(rec) ? { recall: pct(rec) } : {}),
            ...(costM ? { cost: Number(costM[1]) } : {}),
          });
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const cells of passTbl.slice(1)) {
      const raw = cells[0] ?? '';
      const valStr = cells[1] ?? '';
      const m = valStr.match(/^([\d.]+)(?:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\])?/);
      if (!raw || !m) continue;
      const score = pct(Number(m[1]));
      const low = m[2] != null ? pct(Number(m[2])) : undefined;
      const high = m[3] != null ? pct(Number(m[3])) : undefined;

      let model = raw;
      let setting: string | undefined;
      if (/without the cascade/i.test(raw)) {
        model = raw.replace(/,\s*run without the cascade/i, '').trim();
        setting = 'Without cascade';
      } else if (/with the cascade/i.test(raw)) {
        model = raw.replace(/\s*with the cascade/i, '').trim();
        setting = 'With cascade';
      }
      // Split trailing reasoning effort like "Sonnet 5.5 high" -> model "Claude Sonnet 5.5", setting "high, without cascade".
      const eff = model.match(/^(.+?)\s+(low|medium|high|xhigh|max)$/i);
      if (eff) {
        model = eff[1].trim();
        setting = setting ? `${eff[2].toLowerCase()}, ${setting.toLowerCase()}` : eff[2].toLowerCase();
      }
      const extra = extraByName.get(model.toLowerCase());
      const metrics: Record<string, number> = {};
      if (extra?.recall != null) metrics.reportedRecall = extra.recall;
      if (low != null && high != null && low < high) {
        metrics.ciLow = low;
        metrics.ciHigh = high;
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(low != null && high != null && low < high ? { low, high } : {}),
        ...(extra?.cost != null ? { cost: extra.cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Wayfinder parsed 0 rows');
    return rows;
  },
};

export default board;
