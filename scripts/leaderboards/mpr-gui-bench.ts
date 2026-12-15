import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.1375.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.00756';

const LANGS = ['EN', 'ZH', 'FR', 'RU', 'JA', 'TH'] as const;

function parseLangBlocks(sec: string): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  let block: { lang: string; modelHint: string; nums: number[] }[] = [];

  const flush = () => {
    if (block.length !== 6) return;
    const modelHint = block.find((b) => b.modelHint)?.modelHint;
    if (!modelHint) return;
    const byLang = new Map(block.map((b) => [b.lang, b.nums]));
    if (LANGS.some((l) => !byLang.has(l))) return;

    const meanDim = (idx: number) =>
      round(LANGS.reduce((s, l) => s + byLang.get(l)![idx], 0) / LANGS.length, 2);

    const score = meanDim(8);
    rows.push({
      model: guardSnapshot(modelHint),
      score,
      metrics: {
        en: byLang.get('EN')![8],
        zh: byLang.get('ZH')![8],
        fr: byLang.get('FR')![8],
        ru: byLang.get('RU')![8],
        ja: byLang.get('JA')![8],
        th: byLang.get('TH')![8],
        au: meanDim(0),
        ap: meanDim(1),
        wf: meanDim(2),
        wi: meanDim(3),
        ael: meanDim(4),
        rel: meanDim(5),
        ri: meanDim(6),
        si: meanDim(7),
      },
    });
  };

  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(
      /^\s*(.*?)\b(EN|ZH|FR|RU|JA|TH)\s+((?:\d+(?:\.\d+)?\s+){8}\d+(?:\.\d+)?)\s*$/,
    );
    if (!m) continue;
    const lang = m[2];
    const hint = cleanCell(m[1]);
    const nums = m[3].trim().split(/\s+/).map(Number);
    if (lang === 'EN' && block.length > 0) {
      flush();
      block = [];
    }
    block.push({ lang, modelHint: hint, nums });
    if (block.length === 6) {
      flush();
      block = [];
    }
  }
  flush();
  return rows;
}

export default {
  benchmark: 'mpr-gui-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MPR-GUI-Bench (ACL 2026, 2026.acl-long.1375, Tables 2 and 21), licensed under CC BY 4.0.',
  parts: {
    en: { name: 'English', group: 'Language', unit: '%' },
    zh: { name: 'Chinese', group: 'Language', unit: '%' },
    fr: { name: 'French', group: 'Language', unit: '%' },
    ru: { name: 'Russian', group: 'Language', unit: '%' },
    ja: { name: 'Japanese', group: 'Language', unit: '%' },
    th: { name: 'Thai', group: 'Language', unit: '%' },
    au: { name: 'Action Understanding', group: 'Dimension', unit: '%' },
    ap: { name: 'Action Prediction', group: 'Dimension', unit: '%' },
    wf: { name: 'Widget Function', group: 'Dimension', unit: '%' },
    wi: { name: 'Widget Identification', group: 'Dimension', unit: '%' },
    ael: { name: 'Absolute Element Location', group: 'Dimension', unit: '%' },
    rel: { name: 'Relative Element Location', group: 'Dimension', unit: '%' },
    ri: { name: 'Reasoning Inference', group: 'Dimension', unit: '%' },
    si: { name: 'Spatial Inference', group: 'Dimension', unit: '%' },
  },
  headline:
    'Mean fine-grained perception and reasoning weighted accuracy (FPR-ACC, %) averaged across all six languages (EN, ZH, FR, RU, JA, TH) from Table 2 and Appendix Table 21 of the MPR-GUI-Bench paper (ACL 2026). Undated Gemini 1.5 Flash and Gemini 2.5 Pro checkpoints are guarded.',
  aliases: {
    'Intern2.5VL-8B': 'internvl2-5-8b',
    'Qwen-2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'UI-TARS-7B-DPO': 'ui-tars-7b',
    'MiniCPM-o 2.6': 'minicpm-o-2-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(
      text,
      /Perception\s+Reasoning[\s\S]{0,200}FPR-ACC[\s\S]{0,200}Open-source LVLMs/i,
      /Table 2:\s*Model Performance/i,
      8000,
    );
    const sec21 = sliceBetween(
      text,
      /Table 20:[\s\S]{0,300}Perception\s+Reasoning[\s\S]{0,200}FPR-ACC/i,
      /Table 21:\s*Performance results/i,
      5000,
    );
    const rows = [...parseLangBlocks(sec2), ...parseLangBlocks(sec21)];
    if (rows.length !== 10) throw new Error(`mpr-gui-bench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
