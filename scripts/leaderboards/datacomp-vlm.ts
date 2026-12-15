import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.28551';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'InternVL-2.5-8B': 'internvl2-5-8b',
  'InternVL-3-8B': 'internvl3-8b',
  'InternVL-3.5-8B': 'internvl3-5-8b',
};

export default {
  benchmark: 'datacomp-vlm',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from DataComp-VLM (arXiv:2606.28551, Table 3), licensed under CC BY-NC-SA 4.0.',
  parts: {
    general: { name: 'General Understanding', group: 'Suite', unit: '%', better: 'higher' },
    knowledge: { name: 'Knowledge-Centric', group: 'Suite', unit: '%', better: 'higher' },
    ocr: { name: 'OCR and Charts', group: 'Suite', unit: '%', better: 'higher' },
    vision: { name: 'Vision-Centric', group: 'Suite', unit: '%', better: 'higher' },
    multilingual: { name: 'Multilingual', group: 'Suite', unit: '%', better: 'higher' },
    text: { name: 'Text-Only', group: 'Suite', unit: '%', better: 'higher' },
  },
  headline:
    'Core evaluation suite average (%) across four compute scales and pretrained InternVL reference models on DataComp-VLM from Table 3 of arXiv:2606.28551. Higher is better.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table\s+3\b/i.test(t.caption) &&
        t.rows.some((r) => r.some((c) => /Core\s+Avg/i.test(c))),
    );
    if (!tbl) throw new Error('datacomp-vlm: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let inReferenceSection = false;

    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      if (!c0 || /^Method$/i.test(c0)) continue;
      if (/open-weight,\s*closed-data\s+reference/i.test(c0)) {
        inReferenceSection = true;
        continue;
      }
      if (/^(?:small|medium|large|x-large)\s+scale$/i.test(c0)) {
        inReferenceSection = false;
        continue;
      }
      if (r.length < 10) continue;

      const size = (r[1] ?? '').trim();
      const gen = firstNum(r[3]);
      const know = firstNum(r[4]);
      const ocr = firstNum(r[5]);
      const vision = firstNum(r[6]);
      const mtl = firstNum(r[7]);
      const text = firstNum(r[8]);
      const coreAvg = firstNum(r[9]);
      if (
        gen === undefined ||
        know === undefined ||
        ocr === undefined ||
        vision === undefined ||
        mtl === undefined ||
        text === undefined ||
        coreAvg === undefined
      ) {
        continue;
      }

      const cleanMethod = c0
        .replace(/\s*\(ours\)\s*/i, '')
        .replace(/DCVLM\s+-Baseline/i, 'DCVLM-Baseline')
        .trim();
      const model = inReferenceSection ? cleanMethod : `DCVLM-${size} (${cleanMethod} data)`;

      rows.push({
        model,
        score: coreAvg,
        metrics: {
          general: gen,
          knowledge: know,
          ocr,
          vision,
          multilingual: mtl,
          text,
        },
      });
    }

    if (rows.length !== 16) {
      throw new Error(`datacomp-vlm: expected 16 rows from Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
