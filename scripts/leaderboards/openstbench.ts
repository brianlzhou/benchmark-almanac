import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.30792';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'openstbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from OpenSTBench (arXiv:2605.30792, Table 5), licensed under CC BY-NC-SA 4.0.',
  parts: {
    en_zh_bleu: { name: 'EN-to-ZH sacreBLEU', group: 'BLEU', unit: 'score', better: 'higher' },
    zh_en_bleu: { name: 'ZH-to-EN sacreBLEU', group: 'BLEU', unit: 'score', better: 'higher' },
    en_zh_chrf: { name: 'EN-to-ZH chrF++', group: 'chrF++', unit: 'score', better: 'higher' },
    zh_en_chrf: { name: 'ZH-to-EN chrF++', group: 'chrF++', unit: 'score', better: 'higher' },
  },
  stats: {
    en_zh_comet: { name: 'EN-to-ZH COMET', unit: 'score', better: 'higher' },
    zh_en_comet: { name: 'ZH-to-EN COMET', unit: 'score', better: 'higher' },
    en_zh_bleurt: { name: 'EN-to-ZH BLEURT', unit: 'score', better: 'higher' },
    zh_en_bleurt: { name: 'ZH-to-EN BLEURT', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean sacreBLEU score averaged across EN-to-ZH and ZH-to-EN speech translation directions from Table 5 of OpenSTBench (arXiv:2605.30792), with chrF++, COMET, and BLEURT in parts and stats. Higher is better. Footnote 13 specifies facebook/seamless-m4t-v2-large for SeamlessM4T-v2.',
  aliases: {
    'SeamlessM4T-v2': 'seamlessm4t-v2-large',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 5:\s*Translation quality results/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'SeamlessM4T-v2'),
    );
    if (!tbl) throw new Error('openstbench: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(Model|Streaming Models|Offline Models|BLEU)$/i.test(model) || isRefRow(model)) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [ezBleu, ezChrf, ezComet, ezBleurt, zeBleu, zeChrf, zeComet, zeBleurt] = nums;
      rows.push({
        model,
        score: round((ezBleu + zeBleu) / 2, 2),
        metrics: {
          en_zh_bleu: round(ezBleu, 2),
          zh_en_bleu: round(zeBleu, 2),
          en_zh_chrf: round(ezChrf, 2),
          zh_en_chrf: round(zeChrf, 2),
          en_zh_comet: round(ezComet, 4),
          zh_en_comet: round(zeComet, 4),
          en_zh_bleurt: round(ezBleurt, 4),
          zh_en_bleurt: round(zeBleurt, 4),
        },
      });
    }
    if (rows.length !== 6) throw new Error(`openstbench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
