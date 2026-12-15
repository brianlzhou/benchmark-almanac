import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'msu-bench-musical-score',
  static: 'paper',
  url: 'https://arxiv.org/abs/2511.20697',
  feed: 'https://arxiv.org/html/2511.20697',
  terms: 'Tables 2, 3, and 5 from the MSU-Bench paper (arXiv:2511.20697, CC BY 4.0).',
  headline: 'Overall zero-shot musical score comprehension accuracy (%) on Textual QA (ABC notation, Tables 2 and 5), with Visual QA (PDF sheet music) overall accuracy in stats.',
  stats: {
    visualQa: { name: 'Visual QA Overall (PDF Sheet Music)', unit: '%' },
    l1: { name: 'Level 1 (Textual QA)', unit: '%' },
    l2: { name: 'Level 2 (Textual QA)', unit: '%' },
    l3: { name: 'Level 3 (Textual QA)', unit: '%' },
    l4: { name: 'Level 4 (Textual QA)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2511.20697');
    const tables = parseLtxTables(html);
    const targets = tables.filter((t) => /Table\s+[25]\b/i.test(t.caption) && /MSU-Bench \(full\)/i.test(t.caption));
    if (targets.length === 0) throw new Error('MSU-Bench Tables 2/5 not found');
    const textual: Array<{ name: string; score: number; metrics: Record<string, number> }> = [];
    const seenTextual = new Set<string>();
    const visualMap = new Map<string, number>();
    for (const tbl of targets) {
      let mode = 'Textual QA';
      for (const r of tbl.rows) {
        const name = r[0]?.trim() ?? '';
        if (/^textual qa$/i.test(name)) { mode = 'Textual QA'; continue; }
        if (/^visual qa$/i.test(name)) { mode = 'Visual QA'; continue; }
        if (!name || /^\(?450\)?|level\s+1/i.test(name) || isRefRow(name)) continue;
        const l1 = firstNum(r[1]);
        const l2 = firstNum(r[2]);
        const l3 = firstNum(r[3]);
        const l4 = firstNum(r[4]);
        const ov = firstNum(r[5]);
        if (ov === undefined || l1 === undefined) continue;
        const cleanName = name.replace(/^ChatGPT-5/i, 'GPT-5');
        const key = cleanName.toLowerCase();
        if (mode === 'Visual QA') {
          if (!visualMap.has(key)) visualMap.set(key, ov);
        } else {
          if (seenTextual.has(key)) continue;
          seenTextual.add(key);
          textual.push({
            name: cleanName,
            score: ov,
            metrics: {
              l1,
              ...(l2 !== undefined ? { l2 } : {}),
              ...(l3 !== undefined ? { l3 } : {}),
              ...(l4 !== undefined ? { l4 } : {}),
            },
          });
        }
      }
    }
    const confidence = tables.find(t => /^Table 3: Accuracy and 95%/.test(t.caption) && t.rows[0]?.[3] === '95% CI (%)');
    if (!confidence) throw new Error('MSU-Bench Table 3 missing');
    function interval(name: string, modality: string, point?: number) {
      const cell = confidence!.rows.find(r => r[0] === modality && r[1].replace(/^ChatGPT-5/i, 'GPT-5') === name);
      if (!cell) return;
      const ci = /^\[([\d.]+), ([\d.]+)\]$/.exec(cell[3]);
      if (point !== Number(cell[2]) || !ci || !(+ci[1] <= point && point <= +ci[2])) throw new Error('Mismatched music interval for ' + name);
      return { low: Number(ci[1]), high: Number(ci[2]) };
    }
    return textual.map((row) => {
      const vis = visualMap.get(row.name.toLowerCase());
      const visual = interval(row.name, 'Visual QA', vis);
      return {
        model: guardSnapshot(row.name),
        score: row.score,
        ...interval(row.name, 'Textual QA', row.score),
        metrics: {
          ...row.metrics,
          ...(visual ? { visualQaLow: visual.low, visualQaHigh: visual.high } : {}),
          ...(vis !== undefined ? { visualQa: vis } : {}),
        },
      };
    });
  },
};

export default board;
