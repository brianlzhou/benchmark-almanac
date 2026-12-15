import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const stages = ['Rebuild a page (L1)', 'Rebuild a set (L2)', 'Design a page (L3)'];
const effortStats: NonNullable<Leaderboard['stats']> = {};
stages.forEach((stage, i) => {
  const prefix = 'cadL' + (i + 1);
  const note = 'Per agent run in Table 6, separate from the single-sheet question score.';
  effortStats[prefix + 'Steps'] = { name: stage + ' mean tool calls', unit: 'count', note };
  effortStats[prefix + 'MedianSteps'] = { name: stage + ' median tool calls', unit: 'count', note };
  effortStats[prefix + 'OutputTokensK'] = { name: stage + ' mean output tokens', unit: 'thousands', note };
  effortStats[prefix + 'MedianOutputTokensK'] = { name: stage + ' median output tokens', unit: 'thousands', note };
  effortStats[prefix + 'InputTokensM'] = { name: stage + ' mean input tokens', unit: 'millions', note };
});

const board: Leaderboard = {
  benchmark: 'civilcadbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.28853',
  feed: 'https://arxiv.org/html/2611.28853',
  terms: 'Tables 5 and 6 from the CivilCADBench paper (arXiv:2611.28853, CC BY 4.0).',
  headline: 'Overall single-sheet civil engineering drawing understanding accuracy on CivilCADBench.',
  stats: {
    ...effortStats,
    fewSheetParent: { name: 'Few-Sheet Parent Accuracy', unit: '%' },
    fewSheetProbe: { name: 'Few-Sheet Probe Accuracy', unit: '%' },
    fullSetParent: { name: 'Full-Set Parent Accuracy', unit: '%' },
    fullSetProbe: { name: 'Full-Set Probe Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.28853');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /Understanding accuracy by binding/i.test(t.caption));
    if (!tbl) throw new Error('CivilCADBench Table 5 not found');
    const effort = tables.find((t) => t.caption.startsWith('Table 6: Effort per reconstruction or design run.'));
    if (!effort || effort.rows[1].slice(1).join('|') !== Array(3).fill('Steps|Out (k)|In (M)').join('|'))
      throw new Error('CivilCADBench: missing effort columns');
    const comparison = new Map<string, Record<string, number>>();
    for (const [name, ...cells] of effort.rows.slice(2)) {
      if (comparison.has(name)) throw new Error('CivilCADBench: duplicate effort label ' + name);
      const values: Record<string, number> = {};
      stages.forEach((_, i) => {
        const prefix = 'cadL' + (i + 1);
        const steps = cells[3 * i].match(/^([\d.]+) \(([\d.]+)\)$/);
        const output = cells[3 * i + 1].match(/^([\d.]+) \(([\d.]+)\)$/);
        const input = cells[3 * i + 2];
        if (!steps || !output || !/^\d+(?:\.\d+)?$/.test(input)) throw new Error('CivilCADBench: invalid effort');
        values[prefix + 'Steps'] = Number(steps[1]);
        values[prefix + 'MedianSteps'] = Number(steps[2]);
        values[prefix + 'OutputTokensK'] = Number(output[1]);
        values[prefix + 'MedianOutputTokensK'] = Number(output[2]);
        values[prefix + 'InputTokensM'] = Number(input);
      });
      comparison.set(name, values);
    }
    const rows: LeaderboardRow[] = [];
    const seen = new Map<string, number>();
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const all = firstNum(r[1]);
      if (all === undefined) continue;
      const count = (seen.get(name) ?? 0) + 1;
      seen.set(name, count);
      // DeepSeek-V4.1-Flash appears twice in Table 5 (2x2 tiled vs untiled)
      const setting = count > 1 ? 'Untiled' : undefined;
      rows.push({
        model: guardSnapshot(name),
        ...(setting ? { setting } : {}),
        score: all,
        metrics: {
          // Sections 4 and 5 compare this model's main understanding result with its
          // agent runs. The untiled diagnostic repeats no agent evaluation.
          ...(!setting ? comparison.get(name) : {}),
          ...(firstNum(r[8]) !== undefined ? { fewSheetParent: firstNum(r[8])! } : {}),
          ...(firstNum(r[9]) !== undefined ? { fewSheetProbe: firstNum(r[9])! } : {}),
          ...(firstNum(r[10]) !== undefined ? { fullSetParent: firstNum(r[10])! } : {}),
          ...(firstNum(r[11]) !== undefined ? { fullSetProbe: firstNum(r[11])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
