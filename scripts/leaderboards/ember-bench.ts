import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'ember-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.05013',
  feed: 'https://arxiv.org/html/2610.05013',
  terms: 'Tables 6, 11 and 12 from the EMBER paper (arXiv:2610.05013, CC BY 4.0).',
  headline: 'Accuracy on 548 embodied reasoning questions evaluated with goal, question, options, and current frame.',
  stats: {
    pairedLogGain: { name: 'Video plus logs gain (pp)', unit: 'score', better: 'higher', note: 'Table 11 compares V+L with V on 151 paired prediction questions. The paper gives a 95% interval.' },
    pairedEventGain: { name: 'Added event information gain (pp)', unit: 'score', better: 'higher', note: 'Table 11 compares V+L+E with V+L on 151 paired prediction questions. The paper gives a 95% interval.' },
    pairedCotGain: { name: 'Causal CoT gain (pp)', unit: 'score', better: 'higher', note: 'Table 12 compares causal CoT with direct answers in a separate video experiment on 151 questions. The paper gives a 95% interval.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.05013');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /current frame/i.test(t.caption));
    if (!tbl) throw new Error('EMBER Table 6 not found');
    // Only the paired video diagnostics have model keys. Keep their signed
    // percentage-point differences separate from current-frame accuracy.
    const information = tables.find((x) => /^Table 11\b/.test(x.caption) && /paired gains/.test(x.caption));
    const causal = tables.find((x) => /^Table 12\b/.test(x.caption) && /causal CoT/.test(x.caption));
    if (!information || !causal || !/Δ L/.test(information.rows[0][4]) || !/Δ E/.test(information.rows[0][5]) ||
        !/Net gain/.test(causal.rows[1][2])) throw new Error('EMBER: paired analysis tables changed');
    const gains = new Map<string, Record<string, number>>();
    function add(model: string, key: string, cell: string) {
      const m = cell.replace(/\s/g, '').match(/^([+-]?\d+\.\d+)\[([+-]?\d+\.\d+),([+-]?\d+\.\d+)\]$/);
      const metrics = gains.get(model) ?? {};
      if (!m || key in metrics) throw new Error('EMBER: invalid paired gain for ' + model);
      metrics[key] = Number(m[1]);
      metrics[key + 'Low'] = Number(m[2]);
      metrics[key + 'High'] = Number(m[3]);
      gains.set(model, metrics);
    }
    for (const r of information.rows.slice(1)) {
      add(r[0], 'pairedLogGain', r[4]);
      add(r[0], 'pairedEventGain', r[5]);
    }
    for (const r of causal.rows.slice(2)) add(r[0], 'pairedCotGain', r[2]);

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const acc = firstNum(r[2]);
      if (acc === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: acc,
        ...(gains.has(name) ? { metrics: gains.get(name) } : {}),
      });
    }
    return rows;
  },
};

export default board;
