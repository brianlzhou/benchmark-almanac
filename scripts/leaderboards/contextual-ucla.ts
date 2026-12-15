// ConTextual (UCLA) evaluates context-sensitive visual reasoning over text-rich images.
// Reads the live Test split table (506 samples) from the official Gradio Space config.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { findGradioTable, guardW4Snapshot, stripMarkup, verifyRows, type GradioConfig } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/ucla-contextual/contextual_leaderboard';
const FEED = 'https://ucla-contextual-contextual-leaderboard.hf.space/config';

const PART_COLS: [string, string][] = [
  ['Time', 'time'],
  ['Shopping', 'shopping'],
  ['Navigation', 'navigation'],
  ['Abstract', 'abstract'],
  ['Application Usage', 'appUsage'],
  ['Web Usage', 'webUsage'],
  ['Infographic', 'infographic'],
  ['Miscellaneous Natural Scenes', 'miscScenes'],
];

const board: Leaderboard = {
  benchmark: 'contextual-ucla',
  url: URL,
  feed: FEED,
  terms: 'MIT Hugging Face Space published by the UCLA ConTextual authors with robots.txt permitting public reads.',
  notModels: /^Human Performance$/i,
  parts: {
    time: { name: 'Time', group: 'Scenario' },
    shopping: { name: 'Shopping', group: 'Scenario' },
    navigation: { name: 'Navigation', group: 'Scenario' },
    abstract: { name: 'Abstract', group: 'Scenario' },
    appUsage: { name: 'Application Usage', group: 'Scenario' },
    webUsage: { name: 'Web Usage', group: 'Scenario' },
    infographic: { name: 'Infographic', group: 'Scenario' },
    miscScenes: { name: 'Miscellaneous Natural Scenes', group: 'Scenario' },
  },
  aliases: {
    'Gemini-1.5-Flash-Preview-0514': 'gemini-1-5-flash-may-2024',
    'Gemini-1.5-Pro-Preview-0514': 'gemini-1-5-pro-may-2024',
    'LLaVA-1.5B-13B': 'llava-v1-5-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const cfg = await fetchJson<GradioConfig>(FEED);
    const table = findGradioTable(
      cfg,
      (h) => h.includes('Model') && h.includes('All') && h.includes('Time') && h.includes('Infographic'),
      'ConTextual',
    );
    const iModel = table.headers.indexOf('Model');
    const iAll = table.headers.indexOf('All');
    const iOrg = table.headers.indexOf('Organisation');

    const rows: LeaderboardRow[] = [];
    for (const r of table.data) {
      const rawModel = stripMarkup(r[iModel]);
      const score = Number(stripMarkup(r[iAll]));
      if (!rawModel || !Number.isFinite(score)) continue;
      const model = guardW4Snapshot(rawModel);

      const metrics: Record<string, number> = {};
      for (const [colName, key] of PART_COLS) {
        const idx = table.headers.indexOf(colName);
        if (idx >= 0) {
          const v = Number(stripMarkup(r[idx]));
          if (Number.isFinite(v)) metrics[key] = v;
        }
      }
      const submitter = iOrg >= 0 ? stripMarkup(r[iOrg]) : undefined;
      rows.push({
        model,
        score,
        ...(submitter && submitter !== '-' ? { submitter } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 15, 'ConTextual');
  },
};

export default board;
