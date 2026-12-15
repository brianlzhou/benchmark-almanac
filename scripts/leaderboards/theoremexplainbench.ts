import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://tiger-ai-lab.github.io/TheoremExplainAgent/';

export default {
  benchmark: 'theoremexplainbench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the TheoremExplainAgent project page (arXiv:2502.19400, ACL 2025).',
  headline: 'TheoremExplainBench overall rubric score (0 to 1, higher is better) across 240 STEM theorem video explanations from the official project page.',
  stats: {
    accuracyDepth: { name: 'Accuracy and depth', unit: 'score', better: 'higher' },
    visualRelevance: { name: 'Visual relevance', unit: 'score', better: 'higher' },
    logicalFlow: { name: 'Logical flow', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /overall score/i.test((g[0] ?? []).join(' ')) && /accuracy and depth/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('theoremexplainbench: Overall Score table not found');
    const scoreIdx = t[0].findIndex((h) => /^overall score$/i.test(cleanCell(h)));
    if (scoreIdx < 0) throw new Error('theoremexplainbench: Overall Score column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[scoreIdx]);
      if (score === undefined) continue;
      let setting: string | undefined;
      if (/\+\s*RAG$/i.test(name)) {
        name = name.replace(/\s*\+\s*RAG$/i, '').trim();
        setting = 'RAG';
      }
      if (/^Claude 3\.5-Sonnet v1$/i.test(name)) name = 'claude-3-5-sonnet-20240620';
      const metrics: Record<string, number> = {};
      const acc = firstNum(r[1]); if (acc !== undefined) metrics.accuracyDepth = round(acc, 2);
      const vis = firstNum(r[2]); if (vis !== undefined) metrics.visualRelevance = round(vis, 2);
      const log = firstNum(r[3]); if (log !== undefined) metrics.logicalFlow = round(log, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 2),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`theoremexplainbench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
