import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2608.17895';
const PAPER_URL = 'https://arxiv.org/abs/2608.17895';

export default {
  benchmark: 'bear-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from BEAR-Bench (arXiv:2608.17895, Table 2).',
  parts: {
    business: { name: 'Business', group: 'Domain', unit: '%', better: 'higher' },
    science: { name: 'Science', group: 'Domain', unit: '%', better: 'higher' },
    ru: { name: 'Russian', group: 'Language', unit: '%', better: 'higher' },
    en: { name: 'English', group: 'Language', unit: '%', better: 'higher' },
    figures: { name: 'Figures', group: 'Visual Type', unit: '%', better: 'higher' },
    diagrams: { name: 'Diagrams', group: 'Visual Type', unit: '%', better: 'higher' },
    equations: { name: 'Equations', group: 'Visual Type', unit: '%', better: 'higher' },
  },
  headline:
    'Overall accuracy (%) across 1,000 visually grounded bilingual business and science questions in Table 2 of the BEAR-Bench paper (arXiv:2608.17895), with domain, language, and visual-element breakdowns in parts. Higher is better. Undated Gemini 2.5 Pro and Gemini 2.5 Flash are guarded.',
  aliases: {
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'gemma-4-31B-it': 'gemma-4-31b-it',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Qwen 3.6 Plus': 'qwen-3-6-plus',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Qwen3-VL-4B-Thinking': 'qwen3-vl-4b-thinking',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-2B-Instruct': 'qwen3-vl-2b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 2:\s*BEAR-Bench leaderboard/i,
      /Table 3:\s*Overall accuracy/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^(?:Model|Proprietary|Open-weight)/i.test(rawName)) continue;
      const [overall, business, science, ru, en, figures, diagrams, equations] = m.slice(2, 10).map(Number);
      rows.push({
        model: guardSnapshot(rawName),
        score: overall,
        metrics: { business, science, ru, en, figures, diagrams, equations },
      });
    }
    if (rows.length !== 16) throw new Error(`bear-bench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
