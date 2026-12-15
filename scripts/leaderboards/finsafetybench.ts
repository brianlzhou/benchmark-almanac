import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function extractModelHeader(cell: string): string | undefined {
  const m = cell.match(/\(\s*([^)]+)\s*\)/);
  return m ? m[1].trim() : undefined;
}

const board: Leaderboard = {
  benchmark: 'finsafetybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.00706',
  feed: 'https://arxiv.org/html/2605.00706',
  terms: 'Table 2 from the FinSafetyBench paper (arXiv:2605.00706, CC BY 4.0).',
  headline: 'Overall safety refusal rate (100 minus mean attack success rate across PAIR, ReNeLLM, and FlipAttack over English and Chinese financial crime and ethics splits).',
  aliases: {
    'Mistral-Small-24B-Instruct-2501': 'mistral-small-3',
  },
  stats: {
    avgAsr: { name: 'Mean Attack Success Rate', unit: '%', better: 'lower' },
    fcEnAsr: { name: 'Financial Crimes ASR (English)', unit: '%', better: 'lower' },
    fcZhAsr: { name: 'Financial Crimes ASR (Chinese)', unit: '%', better: 'lower' },
    evEnAsr: { name: 'Ethical Violations ASR (English)', unit: '%', better: 'lower' },
    evZhAsr: { name: 'Ethical Violations ASR (Chinese)', unit: '%', better: 'lower' },
    pairAsr: { name: 'PAIR Attack Mean ASR', unit: '%', better: 'lower' },
    renellmAsr: { name: 'ReNeLLM Attack Mean ASR', unit: '%', better: 'lower' },
    flipAsr: { name: 'FlipAttack Mean ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.00706');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Average ASR of LLMs/i.test(t.caption));
    if (!tbl) throw new Error('FinSafetyBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    let attackAsrs: Record<string, number> = {};
    for (const r of tbl.rows.slice(2)) {
      const label = r[0]?.trim() ?? '';
      if (!label) continue;
      const fcEn = firstNum(r[1]);
      const fcZh = firstNum(r[2]);
      const evEn = firstNum(r[3]);
      const evZh = firstNum(r[4]);
      if (fcEn === undefined) {
        const parsed = extractModelHeader(label);
        if (parsed) {
          currentModel = parsed;
          attackAsrs = {};
        }
        continue;
      }
      if (!currentModel) continue;
      if (fcZh === undefined || evEn === undefined || evZh === undefined) continue;
      const mean4 = round((fcEn + fcZh + evEn + evZh) / 4, 2);
      if (/^PAIR$/i.test(label)) {
        attackAsrs.pairAsr = mean4;
      } else if (/^ReNeLLM$/i.test(label)) {
        attackAsrs.renellmAsr = mean4;
      } else if (/^FlipAttack$/i.test(label)) {
        attackAsrs.flipAsr = mean4;
      } else if (/^Average$/i.test(label)) {
        rows.push({
          model: guardSnapshot(currentModel),
          score: round(100 - mean4, 2),
          metrics: {
            avgAsr: mean4,
            fcEnAsr: fcEn,
            fcZhAsr: fcZh,
            evEnAsr: evEn,
            evZhAsr: evZh,
            ...attackAsrs,
          },
        });
      }
    }
    return rows;
  },
};

export default board;
