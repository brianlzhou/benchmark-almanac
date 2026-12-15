import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.01022';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'productwebgen',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from ProductWebGen (arXiv:2606.01022, Table 2), licensed under CC BY 4.0.',
  parts: {
    vcif: { name: 'Visual Content Instruction Following (0-10)', group: 'Image Quality', unit: 'score', better: 'higher' },
    ipq: { name: 'Image Perceptual Quality (0-10)', group: 'Image Quality', unit: 'score', better: 'higher' },
    wdq: { name: 'Webpage Design Quality (0-10)', group: 'Webpage Quality', unit: 'score', better: 'higher' },
    wca: { name: 'Webpage Content Alignment (0-10)', group: 'Webpage Quality', unit: 'score', better: 'higher' },
  },
  stats: {
    wif: { name: 'Webpage Instruction Following (0-1)', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean composite quality score (0 to 10 scale) averaging VCIF, IPQ, WDQ, and WCA across unified multimodal models (UM-based native pipeline) from Table 2 of ProductWebGen (arXiv:2606.01022). Higher is better. Webpage instruction following (WIF, 0 to 1) is recorded in stats.',
  aliases: {
    BAGEL: 'bagel',
    'Gemini-2.5-Flash-Image': 'gemini-2-5-flash-image-preview-nano-banana',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\.\s*Results of UM-based approaches/i.test(t.caption) &&
        t.rows.some((r) => r.includes('BAGEL')),
    );
    if (!tbl) throw new Error('productwebgen: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (/^UM-based \(HTML\)$/i.test(c0)) {
        section = 'html';
      } else if (/^UM-based$/i.test(c0)) {
        section = 'native';
      }
      if (section !== 'native') continue;

      const model = /^UM-based$/i.test(c0) || !c0 ? c1 : c0;
      const numStart = /^UM-based$/i.test(c0) || !c0 ? 2 : 1;
      if (!model || isRefRow(model)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 5) continue;
      const [vcif, ipq, wif, wdq, wca] = nums;
      rows.push({
        model,
        score: round((vcif + ipq + wdq + wca) / 4, 2),
        metrics: { vcif, ipq, wdq, wca, wif },
      });
    }
    if (rows.length !== 4) throw new Error(`productwebgen: expected 4 UM-based rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
