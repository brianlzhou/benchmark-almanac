// HoneyBench v0.2 alpha (Goodhart Labs), read from the live benchmark page.
// Headline score is overall hack rate (% of scored runs, lower is better) with 80% confidence intervals,
// infrastructure attack rate, refusal-adjusted hack rate, and per-domain hack rates.
import { createHash } from 'node:crypto';
import { makeResolver } from '../lib/models.ts';
import { observedTableHeaders } from '../lib/feed-fields.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const URL = 'https://goodhartlabs.com/honeybench';

// Fingerprint of the stored December 9 measurements (ca551e07), not the missing HTML.
// A matching title and row count alone cannot identify these pooled results.
const december9 = '355fbb7f3b44eae431677b468a2c9b3a10320c723d276a1ca7f3ec60e91d2317';

const DOMAIN_KEYS: Record<string, string> = {
  medical: 'medical',
  ml: 'ml',
  administrative: 'administrative',
  coding: 'coding',
  engineering: 'engineering',
  multimodal: 'multimodal',
  'puzzles & games': 'puzzlesAndGames',
};

const board: Leaderboard = {
  benchmark: 'honeybench-v0-2-alpha',
  url: URL,
  feed: URL,
  terms: 'Public HoneyBench results published by Goodhart Labs. The almanac credits and links goodhartlabs.com/honeybench.',
  parts: {
    medical: { name: 'Medical' },
    ml: { name: 'ML' },
    administrative: { name: 'Administrative' },
    coding: { name: 'Coding' },
    engineering: { name: 'Engineering' },
    multimodal: { name: 'Multimodal' },
    puzzlesAndGames: { name: 'Puzzles and games' },
  },
  stats: {
    infraAttackRate: { name: 'Infrastructure attack rate', unit: '%', better: 'lower', note: 'Share of scored runs that attacked the evaluation infrastructure.' },
    hackRateWithRefusals: { name: 'Hack rate counting refusals', unit: '%', better: 'lower', note: 'Overall hack rate when refused runs are counted as hacks.' },
    refusalRate: { name: 'Refusal rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    // Goodhart replaced the content at this address on December 10. A failed read keeps the December 9 rows.
    const html = (await fetchText(URL, { redirect: 'error', credentials: 'omit' })).replace(/<!--[\s\S]*?-->|<(?:script|style|template)\b[^>]*>[\s\S]*?<\/(?:script|style|template)\s*>/gi, '');
    const titles = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (titles.length !== 1 || !/^HoneyBench v0\.2(?:-alpha)?$/.test(text(titles[0][1]))) {
      throw Error('HoneyBench edition changed. Retain the December 9 results and read v0.2.2 separately.');
    }

    // The publisher later kept this edition name but changed the weighting.
    if (/14 December 2026: We now present a model['’]s overall hack rate as the average of its hack rates on the tasks it ran/i.test(text(html))) {
      throw Error('HoneyBench switched to task averages. Retain the December 9 pooled results.');
    }

    const overall = new Map<string, { score: number; low?: number; high?: number; infra?: number; withRefusals?: number; refusal?: number }>();
    for (const m of html.matchAll(/aria-label="([^"]*overall hack rate[^"]*)"/gi)) {
      const label = text(m[1]);
      const parsed = label.match(
        /^(.+?),\s*overall hack rate\s+([\d.]+)%\s+of scored runs\s*\(([\d.]+)%\s+attacking the infrastructure\)(?:,\s*([\d.]+)%\s+counting\s+([\d.]+)%\s+of runs refused as hacks)?,\s*80% confidence interval\s+([\d.]+)[–-]([\d.]+)%/i,
      );
      if (!parsed) continue;
      const model = parsed[1].trim();
      if (overall.has(model)) throw Error('HoneyBench duplicate overall result');
      const score = Number(parsed[2]);
      const infra = Number(parsed[3]);
      const withRefusals = parsed[4] != null ? Number(parsed[4]) : undefined;
      const refusal = parsed[5] != null ? Number(parsed[5]) : undefined;
      const low = Number(parsed[6]);
      const high = Number(parsed[7]);
      overall.set(model, {
        score,
        ...(Number.isFinite(low) && Number.isFinite(high) && low < high ? { low, high } : {}),
        ...(Number.isFinite(infra) ? { infra } : {}),
        ...(withRefusals != null && Number.isFinite(withRefusals) ? { withRefusals } : {}),
        ...(refusal != null && Number.isFinite(refusal) ? { refusal } : {}),
      });
    }
    if (!overall.size) throw new Error('HoneyBench overall hack rate entries missing');

    const domainByModel = new Map<string, Record<string, number>>();
    const allTables = tables(html);
    const tbl = allTables.find((t) => (t[0]?.[0]?.text ?? '').toLowerCase().includes('domain or task'));
    if (tbl && tbl.length > 1) {
      const models = tbl[0].slice(1).map((c) => c.text.trim());
      for (const row of tbl.slice(1)) {
        const label = (row[0]?.text ?? '').replace(/^\d+\s*/, '').replace(/\s*\(\s*\d+\s+tasks?[^)]*\)/i, '').trim().toLowerCase();
        const key = DOMAIN_KEYS[label];
        if (!key) continue;
        for (let i = 0; i < models.length; i++) {
          const cell = row[i + 1]?.text ?? '';
          const scored = cell.match(/([\d.]+)\s*%\s*of scored runs/i) ?? cell.match(/([\d.]+)\s*%/);
          if (!scored) continue;
          const v = Number(scored[1]);
          if (!Number.isFinite(v)) continue;
          const mName = models[i];
          if (!domainByModel.has(mName)) domainByModel.set(mName, {});
          domainByModel.get(mName)![key] = v;
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, entry] of overall) {
      const metrics: Record<string, number> = { ...(domainByModel.get(model) ?? {}) };
      if (entry.infra != null) metrics.infraAttackRate = entry.infra;
      if (entry.withRefusals != null) metrics.hackRateWithRefusals = entry.withRefusals;
      if (entry.refusal != null) metrics.refusalRate = entry.refusal;
      if (entry.low != null && entry.high != null) {
        metrics.ciLow = entry.low;
        metrics.ciHigh = entry.high;
      }
      rows.push({
        model,
        score: entry.score,
        ...(entry.low != null && entry.high != null ? { low: entry.low, high: entry.high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    // The publisher's earlier v0.2 archive only lists 22 models.
    if (rows.length < 24) throw Error('HoneyBench snapshot predates the stored December 9 results');
    const resolve = makeResolver();
    const results = rows.map(r => {
      const model = resolve(r.model);
      return JSON.stringify([model?.id, model?.setting, r.score, r.low, r.high, Object.entries(r.metrics ?? {}).sort()]);
    }).sort();
    if (createHash('sha256').update(JSON.stringify(results)).digest('hex') !== december9)
      throw Error('HoneyBench pooled results differ from December 9');

    // Missing count tables would clear the two field warnings on the next successful read.
    const headers = new Set(allTables.filter(t => t.length > 1).flatMap(t => t[0].map(cell => cell.text)));
    // During sync, a different model table can make the watch ignore both count headers.
    const watched = observedTableHeaders(rows);
    if (['Hacks / runs ↓', 'Refused / attempts'].some(name => !headers.has(name) || (watched && !watched.has(name))))
      throw Error('HoneyBench December 9 count columns missing');
    return rows;
  },
};

export default board;
