import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://infi-coder.github.io/infibench/';

export default {
  benchmark: 'infibench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard table published on the InfiBench project page (arXiv:2404.07940).',
  headline: 'InfiBench full-set code QA accuracy (%) across 234 curated Stack Overflow questions from the official project page.',
  stats: {
    paramsFirst: { name: 'Parameters (first figure)', unit: 'billions' },
    paramsSecond: { name: 'Parameters (second figure)', unit: 'billions' },
    stderr: { name: 'Standard deviation', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /full set score/i.test((g[0] ?? []).join(' ')) && /model name/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('infibench: leaderboard table not found');
    const modelIdx = t[0].findIndex((h) => /model name/i.test(h));
    const scoreIdx = t[0].findIndex((h) => /full set score/i.test(h));
    const paramsIdx = t[0].findIndex(h => cleanCell(h) === '# Params. (in B)');
    const stdIdx = t[0].findIndex((h) => /full set std/i.test(h));
    if (modelIdx < 0 || scoreIdx < 0) throw new Error('infibench: required columns not found');

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[modelIdx] ?? '');
      if (!name || isRefRow(name)) continue;
      if (name.includes('/')) {
        const parts = name.split('/');
        const suffix = parts.slice(1).join('/').trim();
        name = /^\d+(?:\.\d+)?B\b/i.test(suffix) ? parts[0].trim() + '-' + suffix : suffix;
      }
      if (/^Qwen-14B$/i.test(name)) name = 'Qwen-14B-Base';
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[scoreIdx]);
      if (score === undefined) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const std = stdIdx >= 0 ? firstNum(r[stdIdx]) : undefined;
      const counts = cleanCell(r[paramsIdx] ?? '').match(/^(\d+(?:\.\d+)?)B(?:\s*\/\s*(\d+(?:\.\d+)?)B)?$/);
      const metrics: Record<string, number> = {};
      if (std !== undefined) metrics.stderr = round(std, 2);
      if (counts?.[2]) {
        metrics.paramsFirst = Number(counts[1]);
        metrics.paramsSecond = Number(counts[2]);
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 2),
        ...(counts && !counts[2] ? { params: Number(counts[1]) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`infibench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
