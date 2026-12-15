// Pinocchio ITA evaluates Italian language models across six Italian examination suites.
// Reads the live leaderboard table from the Apache-2.0 Gradio Space config.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { findGradioTable, guardW4Snapshot, stripMarkup, verifyRows, type GradioConfig } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/mii-llm/pinocchio-ita-leaderboard';
const FEED = 'https://mii-llm-pinocchio-ita-leaderboard.hf.space/config';

const PART_COLS: [string, string, string][] = [
  ['generale', 'generale', 'General Knowledge'],
  ['logica', 'logica', 'Logic'],
  ['lingua straniera', 'linguaStraniera', 'Foreign Language'],
  ['matematica e scienze', 'matematicaScienze', 'Math and Science'],
  ['diritto', 'diritto', 'Law'],
  ['cultura', 'cultura', 'Culture'],
];

const board: Leaderboard = {
  benchmark: 'pinocchio-ita',
  url: URL,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space published by mii-llm with robots.txt permitting public reads.',
  parts: Object.fromEntries(PART_COLS.map(([, k, name]) => [k, { name, group: 'Exam suite' }])),
  aliases: {
    'google/gemma-2-27b-it': 'gemma-2-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const cfg = await fetchJson<GradioConfig>(FEED);
    const table = findGradioTable(
      cfg,
      (h) => h.includes('Model') && h.includes('generale') && h.includes('logica'),
      'Pinocchio ITA',
    );
    const iModel = table.headers.indexOf('Model');
    const iAvg = table.headers.findIndex((h) => h.startsWith('Average'));
    const iLicense = table.headers.indexOf('Hub License');
    const iParams = table.headers.indexOf('#Params (B)');
    if (iModel < 0 || iAvg < 0) throw new Error('Pinocchio ITA: expected columns missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.data) {
      const model = guardW4Snapshot(stripMarkup(r[iModel]));
      const score = Number(stripMarkup(r[iAvg]));
      if (!model || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      for (const [colName, key] of PART_COLS) {
        const idx = table.headers.indexOf(colName);
        if (idx >= 0) {
          const v = Number(stripMarkup(r[idx]));
          if (Number.isFinite(v)) metrics[key] = v;
        }
      }
      const rawLic = iLicense >= 0 ? stripMarkup(r[iLicense]) : '';
      const license = rawLic && rawLic !== '?' && rawLic.toLowerCase() !== 'unknown' ? rawLic : undefined;
      const rawParams = iParams >= 0 ? Number(stripMarkup(r[iParams])) : NaN;
      const params = Number.isFinite(rawParams) && rawParams > 0 ? rawParams : undefined;

      rows.push({
        model,
        score,
        open: true,
        ...(license ? { license } : {}),
        ...(params ? { params } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 20, 'Pinocchio ITA');
  },
};

export default board;
