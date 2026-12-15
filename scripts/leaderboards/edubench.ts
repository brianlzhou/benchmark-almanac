import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/ybai-nlp/EduBench';
const FEED = 'https://raw.githubusercontent.com/ybai-nlp/EduBench/main/README.md';

export default {
  benchmark: 'edubench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the EduBench repository README (arXiv:2505.16160).',
  headline: 'EduBench average educational scenario score (0 to 10, higher is better) under Human evaluation across nine scenarios from the repository README, with LLM-judge averages in stats.',
  stats: {
    evalDeepSeekV3: { name: 'DeepSeek V3 Evaluator Average', unit: 'score', better: 'higher' },
    evalDeepSeekR1: { name: 'DeepSeek R1 Evaluator Average', unit: 'score', better: 'higher' },
    evalGpt4o: { name: 'GPT-4o Evaluator Average', unit: 'score', better: 'higher' },
    evalQwqPlus: { name: 'QwQ-Plus Evaluator Average', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^evaluator$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^average$/i.test(cleanCell(g[0]?.[g[0].length - 1] ?? '')),
    );
    if (!t) throw new Error('edubench: Evaluator average table not found');
    const avgIdx = t[0].length - 1;

    const byModel = new Map<string, { raw: string; scores: Record<string, number> }>();
    let curEval = '';
    for (const r of t.slice(1)) {
      const eCell = cleanCell(r[0] ?? '');
      if (eCell) curEval = eCell;
      const name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name)) continue;
      const avg = firstNum(r[avgIdx]);
      if (avg === undefined) continue;
      const key = name.toLowerCase();
      if (!byModel.has(key)) byModel.set(key, { raw: name, scores: {} });
      byModel.get(key)!.scores[curEval.toLowerCase()] = round(avg, 2);
    }

    const rows: LeaderboardRow[] = [];
    for (const { raw, scores } of byModel.values()) {
      const human = scores.human;
      if (human === undefined) continue;
      const metrics: Record<string, number> = {};
      if (scores['deepseek v3'] !== undefined) metrics.evalDeepSeekV3 = scores['deepseek v3'];
      if (scores['deepseek r1'] !== undefined) metrics.evalDeepSeekR1 = scores['deepseek r1'];
      if (scores['gpt-4o'] !== undefined) metrics.evalGpt4o = scores['gpt-4o'];
      if (scores['qwq-plus'] !== undefined) metrics.evalQwqPlus = scores['qwq-plus'];
      rows.push({
        model: guardSnapshot(raw),
        score: human,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 3) throw new Error('edubench: expected >=3 human-evaluated rows, got ' + rows.length);
    return rows;
  },
} satisfies Leaderboard;
