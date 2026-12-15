import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.720.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2501.07244';

function normalizeSmallCaps(raw: string): string {
  const compact = raw.replace(/\s+/g, '');
  if (/^GEMINI-1\.5-PRO$/i.test(compact)) return guardSnapshot('Gemini 1.5 Pro');
  if (/^GEMINI-1\.5-FLASH$/i.test(compact)) return guardSnapshot('Gemini 1.5 Flash');
  if (/^GPT-4O$/i.test(compact)) return guardSnapshot('GPT-4o');
  if (/^GPT-4O-MINI$/i.test(compact)) return guardSnapshot('GPT-4o-mini');
  if (/^LLAMA-3\.2-90B$/i.test(compact)) return 'Llama-3.2-90B-Vision-Instruct';
  if (/^LLAMA-3\.2-11B$/i.test(compact)) return 'Llama-3.2-11B-Vision-Instruct';
  if (/^PIXTRAL-124B$/i.test(compact)) return 'Pixtral-124B';
  if (/^PIXTRAL-12B$/i.test(compact)) return 'Pixtral-12B';
  if (/^PHI-3\.5-VI$/i.test(compact)) return 'Phi-3.5-Vision';
  return guardSnapshot(raw);
}

const pct = (v: number) => round(v * 100, 2);

export default {
  benchmark: 'fermat-handwritten-math',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from FERMAT (ACL Anthology 2025.acl-long.720, Table 3), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean (%) of the three direct non-cascaded grading tasks (Error Detection BACC, Error Localization ACC, and Error Correction ACC, scaled from 0 to 1 proportions in Table 3), with all direct, OCR-assisted, and end-to-end cascaded scores in parts. Undated Gemini 1.5 Pro/Flash, GPT-4o, and GPT-4o-mini snapshots are guarded.',
  aliases: {
    'Llama-3.2-90B-Vision-Instruct': 'llama-3-2-90b',
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'Pixtral-124B': 'pixtral-large',
    'Pixtral-12B': 'pixtral-12b',
    'Phi-3.5-Vision': 'phi-3-5-vision-instruct',
  },
  parts: {
    ed: { name: 'Error Detection (ED BACC)', group: 'Direct Non-Cascaded' },
    el: { name: 'Error Localization (EL ACC)', group: 'Direct Non-Cascaded' },
    ec: { name: 'Error Correction (EC ACC)', group: 'Direct Non-Cascaded' },
    edOcr: { name: 'Error Detection + OCR (BACC)', group: 'With OCR' },
    elOcr: { name: 'Error Localization + OCR (ACC)', group: 'With OCR' },
    ecOcr: { name: 'Error Correction + OCR (ACC)', group: 'With OCR' },
    cascaded: { name: 'Cascaded End-to-End (ACC)', group: 'Cascaded' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Non-cascaded\s+Cascaded/i,
      /Table 3:\s*Performance comparison of VLMs/i,
      3500,
    );
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });

    if (parsed.length !== 9) {
      throw new Error(`fermat-handwritten-math: expected 9 VLM rows in Table 3, got ${parsed.length}`);
    }

    return parsed.map((r) => {
      const ed = pct(r.nums[0]);
      const edOcr = pct(r.nums[1]);
      const el = pct(r.nums[2]);
      const elOcr = pct(r.nums[3]);
      const ec = pct(r.nums[4]);
      const ecOcr = pct(r.nums[5]);
      const cascaded = pct(r.nums[6]);
      return {
        model: normalizeSmallCaps(r.label),
        score: round((ed + el + ec) / 3, 2),
        metrics: { ed, el, ec, edOcr, elOcr, ecOcr, cascaded },
      };
    });
  },
} satisfies Leaderboard;
