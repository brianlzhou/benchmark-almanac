// Procurement Bench V1 (Procurement Lab).
// Parses the public HTML model tables on procurementlab.org/en/models/ (robots.txt allows /, disallows /api/).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://procurementlab.org/en/models/';

const SKILLS: [string, string, string][] = [
  ['Compare', 'compare', 'Compare'],
  ['Calculate', 'calculate', 'Calculate'],
  ['Interpret', 'interpret', 'Interpret'],
  ['Judge', 'judge', 'Judge'],
  ['Draft', 'draft', 'Draft'],
];

const board: Leaderboard = {
  benchmark: 'procurement-bench-v1',
  url: URL,
  feed: `${URL} (public HTML tables)`,
  terms: 'Public leaderboard published by Procurement Lab; robots.txt allows / and disallows /api/.',
  parts: Object.fromEntries(SKILLS.map(([, k, name]) => [k, { name, group: 'Skill', unit: '%' as const }])),
  stats: {
    criteriaRight: { name: 'Criteria right', unit: '%', better: 'higher' },
    timeMin: { name: 'Time per task', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const all = tables(html);
    const main = all.find(
      (t) => t[0]?.some((c) => /Tasks fully right/i.test(c.text)) && t[0]?.some((c) => /Criteria right/i.test(c.text)),
    );
    if (!main) throw new Error('Procurement Bench V1 main table not found');
    const skillTable = all.find(
      (t) => t[0]?.some((c) => c.text === 'Compare') && t[0]?.some((c) => c.text === 'Draft'),
    );
    const skillMap = new Map<string, Record<string, number>>();
    if (skillTable) {
      const sh = skillTable[0].map((c) => c.text);
      for (const r of skillTable.slice(1)) {
        const m = r[0]?.text.trim();
        if (!m) continue;
        const rec: Record<string, number> = {};
        for (const [col, k] of SKILLS) {
          const idx = sh.indexOf(col);
          const v = idx >= 0 ? num(r[idx]?.text) : undefined;
          if (v !== undefined) rec[k] = v;
        }
        if (Object.keys(rec).length) skillMap.set(m, rec);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const linkMatch = r[0]?.html.match(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      const rawModel = linkMatch ? text(linkMatch[2]) : r[0]?.text.replace(/^\d+\s+/, '').replace(/\s+released\b[\s\S]*$/i, '').trim();
      const score = num(r[1]?.text);
      if (!rawModel || score === undefined) continue;
      const criteriaRight = num(r[2]?.text);
      const cost = num(r[3]?.text);
      const timeMin = num(r[4]?.text);
      const metrics: Record<string, number> = { ...(skillMap.get(rawModel) ?? {}) };
      if (criteriaRight !== undefined) metrics.criteriaRight = criteriaRight;
      if (timeMin !== undefined) metrics.timeMin = timeMin;
      const href = linkMatch?.[1];
      const link = href ? (href.startsWith('http') ? href : `https://procurementlab.org${href}`) : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(cost !== undefined && cost > 0 ? { cost } : {}),
        ...(link ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Procurement Bench V1 has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
