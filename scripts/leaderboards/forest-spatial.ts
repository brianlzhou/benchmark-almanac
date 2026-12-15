import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1772.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.1772/';

const SETTING_NUM: Record<string, string> = {
  '1': '0-shot',
  '2': '4-shot',
  '3': 'CoT',
  '4': 'SG+CoT',
};

function parseModelAndSetting(label: string): { model: string; setting: string } | null {
  if (/^o4-mini-high$/i.test(label)) return { model: 'o4-mini', setting: '0-shot' };
  const m = label.match(/^(.+?)\s*\((1|2|3|4|0-shot|4-shot|CoT|SG\+CoT)\)$/i);
  if (!m) return null;
  const setting = SETTING_NUM[m[2]] ?? m[2];
  return { model: m[1].trim(), setting };
}

function parseFixedRows(sec: string, count: number): { label: string; nums: number[] }[] {
  const re = new RegExp(`^\\s*(.+?)\\s+((?:\\d+\\.\\d+\\s+){${count - 1}}\\d+\\.\\d+)\\s*$`);
  const out: { label: string; nums: number[] }[] = [];
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(re);
    if (!m) continue;
    out.push({ label: m[1].trim(), nums: m[2].trim().split(/\s+/).map(Number) });
  }
  return out;
}

export default {
  benchmark: 'forest-spatial',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FoREST (EMNLP 2025, 2025.emnlp-main.1772, Tables 2, 3, 8, and 9), licensed under CC BY 4.0.',
  parts: {
    a_cp: { name: 'A-Split Camera Perspective (0-Shot)', group: 'Split', unit: '%' },
    a_rp: { name: 'A-Split Relatum Perspective (0-Shot)', group: 'Split', unit: '%' },
    c_cp: { name: 'C-Split Camera Perspective (0-Shot)', group: 'Split', unit: '%' },
    c_rp: { name: 'C-Split Relatum Perspective (0-Shot)', group: 'Split', unit: '%' },
    four_shot: { name: '4-Shot Overall', group: 'Prompting', unit: '%' },
    cot: { name: 'CoT Overall', group: 'Prompting', unit: '%' },
    sg_cot: { name: 'SG+CoT Overall', group: 'Prompting', unit: '%' },
  },
  headline:
    'Zero-shot QA accuracy (%) averaged across all four perspective splits (A-Split Camera, A-Split Relatum, C-Split Camera, and C-Split Relatum micro-averages) from Tables 2 and 3 (plus Appendix Tables 8 and 9 for o4-mini-high) of the FoREST paper (EMNLP 2025), with 4-shot, CoT, and SG+CoT averages reported in parts. Undated GPT-4o checkpoints are guarded.',
  aliases: {
    'Llama3-70B': 'llama-3-70b',
    'Qwen2VL-72B': 'qwen2-vl-72b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const secA = sliceBetween(
      text,
      /Question with Camera Perspective\s+Question with Relatum Perspective[\s\S]{0,300}Llama3-70B/i,
      /Table 2:\s*QA accuracy in the A-split/i,
      4500,
    );
    const secC = sliceBetween(
      text,
      /ER \(CP\)\s+EI \(RP\)\s+II \(RP\)\s+IR \(CP\)\s+Avg\.[\s\S]{0,200}Llama3-70B/i,
      /Table 3:\s*QA accuracy in the C-Split/i,
      4500,
    );
    const secA8 = sliceBetween(
      text,
      /Question with Camera Perspective\s+Question with Relatum perspective/,
      /Table 8:\s*Additional results of QA accuracy in the A-Split/i,
      3500,
    );
    const secC9 = sliceBetween(
      text,
      /Table 8:\s*Additional results of QA accuracy in the A-Split[\s\S]{0,800}Question with Camera Perspective/i,
      /Table 9:\s*Additional results of QA accuracy in the C-Split/i,
      3500,
    );

    const aMap = new Map<string, { a_cp: number; a_rp: number }>();
    const modelOrder: string[] = [];
    for (const r of [...parseFixedRows(secA, 16), ...parseFixedRows(secA8, 16)]) {
      const parsed = parseModelAndSetting(r.label);
      if (!parsed) continue;
      if (!modelOrder.includes(parsed.model)) modelOrder.push(parsed.model);
      const key = `${parsed.model}\u0000${parsed.setting}`;
      if (!aMap.has(key)) aMap.set(key, { a_cp: r.nums[8], a_rp: r.nums[15] });
    }

    const cMap = new Map<string, { c_cp: number; c_rp: number }>();
    for (const r of [...parseFixedRows(secC, 10), ...parseFixedRows(secC9, 10)]) {
      const parsed = parseModelAndSetting(r.label);
      if (!parsed) continue;
      const key = `${parsed.model}\u0000${parsed.setting}`;
      if (!cMap.has(key)) cMap.set(key, { c_cp: r.nums[4], c_rp: r.nums[9] });
    }

    const avg4 = (model: string, setting: string) => {
      const a = aMap.get(`${model}\u0000${setting}`);
      const c = cMap.get(`${model}\u0000${setting}`);
      if (!a || !c) return undefined;
      return round((a.a_cp + a.a_rp + c.c_cp + c.c_rp) / 4, 2);
    };

    const rows: LeaderboardRow[] = [];
    for (const model of modelOrder) {
      const a0 = aMap.get(`${model}\u00000-shot`);
      const c0 = cMap.get(`${model}\u00000-shot`);
      const score0 = avg4(model, '0-shot');
      if (!a0 || !c0 || score0 === undefined) {
        throw new Error(`forest-spatial: missing 0-shot scores for ${model}`);
      }
      const metrics: Record<string, number> = {
        a_cp: a0.a_cp,
        a_rp: a0.a_rp,
        c_cp: c0.c_cp,
        c_rp: c0.c_rp,
      };
      const s4 = avg4(model, '4-shot');
      const sCot = avg4(model, 'CoT');
      const sSg = avg4(model, 'SG+CoT');
      if (s4 !== undefined) metrics.four_shot = s4;
      if (sCot !== undefined) metrics.cot = sCot;
      if (sSg !== undefined) metrics.sg_cot = sSg;
      rows.push({
        model: guardSnapshot(model),
        ...(model === 'o4-mini' ? { setting: 'high' } : {}),
        score: score0,
        metrics,
      });
    }
    if (rows.length !== 5) throw new Error(`forest-spatial: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
