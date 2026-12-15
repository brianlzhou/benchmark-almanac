// HAE-RAE Bench evaluates Korean cultural and contextual knowledge across six tasks: Loan Words, Standard Nomenclature, Rare Words, History, General Knowledge and Reading Comprehension.
// Tables 5 and 6 report per-task accuracies at 0-shot, 5-shot and 10-shot for eight open models, and Table 12 reports GPT-3.5-Turbo and GPT-4 averages.
// The overall average for the eight open models equals the plain mean of the six tasks, matching Tables 7 to 9.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2309.02706';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'hae-rae-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2309.02706',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2309.02706 with robots.txt allowing HTML access.',
  parts: {
    loanWords: { name: 'Loan Words', unit: '%', better: 'higher' },
    standardNomenclature: { name: 'Standard Nomenclature', unit: '%', better: 'higher' },
    rareWords: { name: 'Rare Words', unit: '%', better: 'higher' },
    history: { name: 'History', unit: '%', better: 'higher' },
    generalKnowledge: { name: 'General Knowledge', unit: '%', better: 'higher' },
    readingComprehension: { name: 'Reading Comprehension', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t5 = ts.find((g) => g[0]?.some((c) => c === 'Loan Words') && g[1]?.[0] === 'Model');
    const t6 = ts.find((g) => g[0]?.some((c) => c === 'History') && g[1]?.[0] === 'Model');
    const t12 = ts.find((g) => g[0]?.some((c) => c === 'GPT-3.5-Turbo') && g[0]?.some((c) => c === 'GPT-4') && g.some((r) => r[0] === 'HAE-RAE Bench'));
    if (!t5 || !t6) throw new Error('HAE-RAE Bench Table 5 or Table 6 not found');

    const map6 = new Map<string, string[]>();
    for (const r of t6.slice(2)) {
      const k = `${(r[0] ?? '').trim()} ${(r[1] ?? '').trim()}`.trim();
      if (k) map6.set(k, r);
    }

    const shots: [number, string][] = [[0, '0-shot'], [1, '5-shot'], [2, '10-shot']];
    const rows: LeaderboardRow[] = [];
    for (const r5 of t5.slice(2)) {
      const fam = (r5[0] ?? '').trim();
      const params = (r5[1] ?? '').trim();
      const model = `${fam} ${params}`.trim();
      const r6 = map6.get(model);
      if (!model || !r6) continue;
      const size = /^(\d+(?:\.\d+)?)B$/.exec(params);
      if (!size || params !== r6[1]) throw new Error('HAE-RAE Tables 5 and 6 require matching parameter counts');
      for (const [si, setting] of shots) {
        const loanWords = num(r5[2 + si]);
        const standardNomenclature = num(r5[5 + si]);
        const rareWords = num(r5[8 + si]);
        const history = num(r6[2 + si]);
        const generalKnowledge = num(r6[5 + si]);
        const readingComprehension = num(r6[8 + si]);
        if ([loanWords, standardNomenclature, rareWords, history, generalKnowledge, readingComprehension].some((v) => v === undefined)) continue;
        const mean = (loanWords! + standardNomenclature! + rareWords! + history! + generalKnowledge! + readingComprehension!) / 6;
        rows.push({
          model,
          params: Number(size[1]),
          setting,
          score: r2(mean),
          metrics: {
            loanWords: loanWords!,
            standardNomenclature: standardNomenclature!,
            rareWords: rareWords!,
            history: history!,
            generalKnowledge: generalKnowledge!,
            readingComprehension: readingComprehension!,
          },
        });
      }
    }

    if (t12) {
      const hr = t12.find((r) => r[0] === 'HAE-RAE Bench');
      const gpt35 = num(hr?.[1]);
      const gpt4 = num(hr?.[4]);
      if (gpt35 !== undefined) rows.push({ model: 'GPT-3.5-Turbo', setting: 'Korean prompt', score: gpt35 });
      if (gpt4 !== undefined) rows.push({ model: 'GPT-4', setting: 'Korean prompt', score: gpt4 });
    }
    return checked(rows, 26);
  },
};

export default board;
