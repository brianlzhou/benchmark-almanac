import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

import { tables as htmlTables } from '../lib/html.ts';

const ARXIV = '2611.40526';

export default {
  benchmark: 'pyswbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PySWBench (arXiv:${ARXIV}) HTML Tables 3 and 4.`,
  headline: 'PySWBench single-response text-to-CAD requirement satisfaction rate (ReqSat %) on SolidWorks mechanical part generation from Table 3.',
  stats: {
    sketchParams: { name: 'Sketch parameter success', unit: '%', better: 'higher', note: 'Single-response Text-to-CAD process score in Table 3.' },
    intentToParam: { name: 'Intent to sketch parameter error propagation', unit: '%', better: 'lower' },
    paramToFeature: { name: 'Sketch parameter to feature error propagation', unit: '%', better: 'lower' },
    exec: { name: 'Execution rate', unit: '%', better: 'higher' },
    iou: { name: '3D IoU', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /ReqSat/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('pyswbench: Table 3 not found');

    // Table 4 is inside a figure panel rather than a LaTeXML table figure.
    // Read only the Text columns. Table 5 instead evaluates agent revisions.
    const propagation = htmlTables(html).find((g) =>
      g[0]?.[4]?.text.includes('Param') && g[0][4].text.includes('Feature') &&
      g[0][5]?.text.includes('Intent') && g[0][5].text.includes('Param') &&
      g[1]?.[7]?.text === 'Text' && g[1]?.[9]?.text === 'Text');
    if (!propagation || !t.rows[1][10].startsWith('Param')) throw new Error('pyswbench: process columns changed');

    const rows: LeaderboardRow[] = [];
    let inTextGen = false;
    for (const r of t.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      if (/^Generation$/i.test(c0)) continue;
      if (/^Modification$/i.test(c0) || /^Drawing$/i.test(c0) || /^Image/i.test(c0) || /^Multimodal/i.test(c0)) {
        if (inTextGen) break;
        continue;
      }
      if (/^Text$/i.test(c0)) inTextGen = true;
      if (!inTextGen) continue;
      const name = (r[1] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const reqSat = firstNum(r[5]);
      if (reqSat === undefined) continue;
      const metrics: Record<string, number> = {};
      const exec = firstNum(r[2]); if (exec !== undefined) metrics.exec = round(exec, 2);
      const iou = firstNum(r[3]); if (iou !== undefined) metrics.iou = round(iou, 2);
      const links = propagation.slice(2).filter((row) => row[0].text === name);
      if (links.length !== 1) throw new Error('pyswbench: check Table 4 model ' + name);
      for (const [key, value] of [
        ['sketchParams', r[10]], ['paramToFeature', links[0][7].text], ['intentToParam', links[0][9].text],
      ]) {
        if (!/^\d+(?:\.\d+)?$/.test(value)) throw new Error('pyswbench: check process result for ' + name);
        metrics[key] = Number(value);
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(reqSat, 2),
        setting: 'Text-to-CAD',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`pyswbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
