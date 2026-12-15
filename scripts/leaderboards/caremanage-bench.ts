// CareManage-Bench: clinical care-management benchmark (24 tasks across 3 families), read from the author's DEV.to launch post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const URL = 'https://dev.to/habib-analyst/i-benchmarked-3-llms-on-clinical-care-management-tasks-they-prescribe-the-drug-and-skip-the-1hfj';

const board: Leaderboard = {
  benchmark: 'caremanage-bench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public benchmark write-up on dev.to; robots.txt allows articles and scores are credited to the author.',
  parts: {
    medSafety: { name: 'Medication safety', group: 'Task family' },
    carePlans: { name: 'Care plans', group: 'Task family' },
    triage: { name: 'Triage prioritization', group: 'Task family' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const bodyStart = html.indexOf('id="article-body"');
    const body = bodyStart >= 0 ? html.slice(bodyStart) : html;
    const plain = body
      .replace(/\\u003c/g, '<')
      .replace(/\\u003e/g, '>')
      .replace(/\\n/g, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|tr|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
      .join('\n');
    const t = markdownTables(plain).find((tbl) => tbl[0]?.some((h) => /Med safety/i.test(h)) && tbl[0]?.some((h) => /Total/i.test(h)));
    if (!t) throw new Error('Missing CareManage-Bench scoreboard table');
    const date = html.match(/<time[^>]+datetime="(\d{4}-\d{2}-\d{2})/)?.[1] ?? '2026-10-08';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const med = num(r[1]);
      const care = num(r[2]);
      const triage = num(r[3]);
      const total = num(r[4]);
      if (!model || total === undefined) continue;
      const metrics: Record<string, number> = {};
      if (med !== undefined) metrics.medSafety = (med / 8) * 100;
      if (care !== undefined) metrics.carePlans = (care / 8) * 100;
      if (triage !== undefined) metrics.triage = (triage / 8) * 100;
      rows.push({ model, score: (total / 24) * 100, date, metrics });
    }
    if (rows.length < 3) throw new Error(`Expected 3 CareManage-Bench rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
