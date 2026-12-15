import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://code4db.github.io/parrot-bench/';
const FEED = 'https://code4db.github.io/parrot-bench/';

function extractModel(html: string): string {
  const withoutAffil = html.replace(/<span[^>]*class="affiliation"[^>]*>[\s\S]*?<\/span>/gi, '');
  return cleanModelName(text(withoutAffil));
}

function normalizeParrotModel(name: string): string {
  if (/^DeepSeek-V3\s+671B$/i.test(name)) return 'DeepSeek-V3 (snapshot unspecified)';
  if (/^DeepSeek-R1\s+671B$/i.test(name)) return 'DeepSeek-R1 (snapshot unspecified)';
  return guardSnapshot(name);
}

const board: Leaderboard = {
  benchmark: 'parrot-sql',
  url: URL,
  feed: FEED,
  headline: 'Overall Dialect Compatibility accuracy (Acc_EX) from the primary PARROT leaderboard, with Result Consistency (Acc_RES) in stats and Oracle and MySQL subsets in parts.',
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their MIT repository license.',
  notModels: /^Human Performance/i,
  aliases: {
    'DeepSeek-R1 32B': 'deepseek-r1-distill-qwen-32b',
    'DeepSeek-R1 7B': 'deepseek-r1-distill-qwen-7b',
  },
  parts: {
    oracle: { name: 'Oracle', group: 'Dialect' },
    mysql: { name: 'MySQL', group: 'Dialect' },
  },
  stats: {
    acc_res: { name: 'Result Consistency (Acc_RES)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const allTables = tables(html);
    if (allTables.length < 4) throw new Error(`Expected 4 PARROT tables, found ${allTables.length}`);

    const readMap = (t: ReturnType<typeof tables>[number]) => {
      const m = new Map<string, number>();
      for (const r of t.slice(1)) {
        if (r.length < 5) continue;
        const name = extractModel(r[1].html);
        if (!name || /Human Performance/i.test(name)) continue;
        const v = num(r[r.length - 1]?.text);
        if (v !== undefined) m.set(name, v);
      }
      return m;
    };

    const resMap = readMap(allTables[1]);
    const oracleMap = readMap(allTables[2]);
    const mysqlMap = readMap(allTables[3]);

    const rows: LeaderboardRow[] = [];
    for (const r of allTables[0].slice(1)) {
      if (r.length < 5) continue;
      const rawName = extractModel(r[1].html);
      if (!rawName || /Human Performance/i.test(rawName)) continue;
      const score = num(r[r.length - 1]?.text);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      if (resMap.has(rawName)) metrics.acc_res = resMap.get(rawName)!;
      if (oracleMap.has(rawName)) metrics.oracle = oracleMap.get(rawName)!;
      if (mysqlMap.has(rawName)) metrics.mysql = mysqlMap.get(rawName)!;

      const row: LeaderboardRow = {
        model: normalizeParrotModel(rawName),
        score,
        metrics,
      };
      const params = num(r[3]?.text);
      if (params !== undefined && /B$/i.test(r[3]?.text ?? '')) row.params = params;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No PARROT rows parsed');
    return rows;
  },
};

export default board;
