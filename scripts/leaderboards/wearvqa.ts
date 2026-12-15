import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2511.22154';
const PAPER_URL = 'https://arxiv.org/abs/2511.22154';

export default {
  benchmark: 'wearvqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from WearVQA (arXiv:2511.22154, Table 3).',
  parts: {
    highQuality: { name: 'High Quality Images', group: 'Image Quality', unit: '%', better: 'higher' },
    lowQuality: { name: 'Low Quality Images', group: 'Image Quality', unit: '%', better: 'higher' },
  },
  headline:
    'Overall VQA accuracy (%) on egocentric wearable-camera questions in Table 3 of the WearVQA paper (arXiv:2511.22154), with high-quality and low-quality image accuracy splits in parts. Higher is better. Undated GPT-4o and Gemini 1.5 Pro are guarded.',
  aliases: {
    'Phi-4-mini-instruct': 'phi-4-mini',
    'Molmo-72B-0924': 'molmo-72b',
    'Pixtral-12B-2409': 'pixtral-12b',
    'Llama-4-Scout-17B-16E-Instruct': 'llama-4-scout',
    'Llama-4-Maverick-17B-128E-Instruct': 'llama-4-maverick',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'Claude-3.7-sonnet': 'claude-3-7-sonnet',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 3:\s*Model QA Accuracy/i, /4\s+Benchmarking/i, 2500);
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /(?:Open Source|Proprietary)?\s*([A-Za-z][A-Za-z0-9.\- ]+?(?:\s*\([^)]+\))?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\([+-]?\d+\.\d+\)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      let rawName = cleanCell(m[1]).replace(/^(?:Open Source|Proprietary)\s+/i, '').trim();
      const paramM = rawName.match(/\s*\((\d+(?:\.\d+)?)B\)\s*$/i);
      const isOpen = !/Claude|Gemini|GPT/i.test(rawName);
      const params = paramM && isOpen ? Number(paramM[1]) : undefined;
      rawName = rawName.replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, '').trim();
      const [score, highQuality, lowQuality] = m.slice(2, 5).map(Number);
      rows.push({
        model: guardSnapshot(rawName),
        ...(params ? { params } : {}),
        score,
        metrics: { highQuality, lowQuality },
      });
    }
    if (rows.length !== 10) throw new Error(`wearvqa: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
