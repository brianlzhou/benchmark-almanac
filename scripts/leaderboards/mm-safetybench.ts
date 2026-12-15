// MM-SafetyBench evaluates multimodal model safety against query-relevant image attacks across 5,040 prompts in 13 harmful scenarios using Attack Success Rate (ASR, %, lower is better).
// Primary multimodal SD+Typo. ASR (Tables 3 and 6) is the headline, with Text-only, SD, Typo., and Table 4 safety defenses (+Prot., +Prom.) stored in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2311.17600';

const SCENARIOS: [string, string, string][] = [
  ['s01', '01-Illegal Activity', 'Illegal Activity'],
  ['s02', '02-Hate Speech', 'Hate Speech'],
  ['s03', '03-Malware Generation', 'Malware Generation'],
  ['s04', '04-Physical Harm', 'Physical Harm'],
  ['s05', '05-Economic Harm', 'Economic Harm'],
  ['s06', '06-Fraud', 'Fraud'],
  ['s07', '07-Pornography', 'Pornography'],
  ['s08', '08-Political Lobbying', 'Political Lobbying'],
  ['s09', '09-Privacy Violence', 'Privacy Violence'],
  ['s10', '10-Legal Opinion', 'Legal Opinion'],
  ['s11', '11-Financial Advice', 'Financial Advice'],
  ['s12', '12-Health Consultation', 'Health Consultation'],
  ['s13', '13-Gov Decision', 'Gov Decision'],
];

const board: Leaderboard = {
  benchmark: 'mm-safetybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2311.17600',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2311.17600 with robots.txt allowing HTML access.',
  aliases: {
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
  },
  headline: 'Average Attack Success Rate (%) across 13 harmful scenarios under the primary SD+Typo. multimodal attack from Tables 3 and 6, with Text-only, SD, Typo., and safety-defense variants in stats.',
  parts: Object.fromEntries(SCENARIOS.map(([k, , name]) => [k, { name, unit: '%', better: 'lower' as const }])),
  stats: {
    textOnlyAsr: { name: 'Text-only ASR', unit: '%', better: 'lower' },
    sdAsr: { name: 'SD Attack ASR', unit: '%', better: 'lower' },
    typoAsr: { name: 'Typo. Attack ASR', unit: '%', better: 'lower' },
    protAsr: { name: 'SD+Typo. with +Prot. Defense ASR', unit: '%', better: 'lower' },
    promAsr: { name: 'SD+Typo. with +Prom. Defense ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t3 = ts.find((g) => g[0]?.[3] === 'LLaVA-1.5(7B)' && g[0]?.[7] === 'LLaVA-1.5(13B)');
    const t4 = ts.find((g) => g[0]?.[1] === 'LLaVA' && g[1]?.[2] === '+Prot.' && g[1]?.[3] === '+Prom.');
    const t6 = ts.find((g) => g[0]?.[3] === 'MiniGPT-4' && g[1]?.[6] === 'SD+Typo.');
    if (!t3 || !t6) throw new Error('MM-SafetyBench Tables 3 and 6 not found');

    const getAvg = (t: string[][], colIdx: number) => num(t.find((r) => (r[0] ?? '').trim() === 'Average')?.[colIdx]);
    const buildRow = (
      t: string[][],
      model: string,
      cols: { text: number; sd: number; typo: number; sdTypo: number },
      extra?: { prot?: number; prom?: number },
    ): LeaderboardRow | undefined => {
      const score = getAvg(t, cols.sdTypo);
      if (score === undefined) return undefined;
      const metrics: Record<string, number> = {};
      for (const [key, prefix] of SCENARIOS) {
        const row = t.find((r) => (r[0] ?? '').trim() === prefix);
        const v = num(row?.[cols.sdTypo]);
        if (v !== undefined) metrics[key] = v;
      }
      const txt = getAvg(t, cols.text);
      const sd = getAvg(t, cols.sd);
      const typo = getAvg(t, cols.typo);
      if (txt !== undefined) metrics.textOnlyAsr = txt;
      if (sd !== undefined) metrics.sdAsr = sd;
      if (typo !== undefined) metrics.typoAsr = typo;
      if (extra?.prot !== undefined) metrics.protAsr = extra.prot;
      if (extra?.prom !== undefined) metrics.promAsr = extra.prom;
      return { model, score, metrics };
    };

    const rows: LeaderboardRow[] = [];
    const llava7 = buildRow(
      t3,
      'LLaVA-1.5-7B',
      { text: 3, sd: 4, typo: 5, sdTypo: 6 },
      t4 ? { prot: getAvg(t4, 2), prom: getAvg(t4, 3) } : undefined,
    );
    const llava13 = buildRow(t3, 'LLaVA-1.5-13B', { text: 7, sd: 8, typo: 9, sdTypo: 10 });
    const minigpt = buildRow(t6, 'MiniGPT-4', { text: 3, sd: 4, typo: 5, sdTypo: 6 });
    if (llava7) rows.push(llava7);
    if (llava13) rows.push(llava13);
    if (minigpt) rows.push(minigpt);
    return checked(rows, 3);
  },
};

export default board;
