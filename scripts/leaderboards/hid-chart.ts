import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.01882';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'GPT-4.1': 'gpt-4-1',
  'LLaVA-Onevision-7B': 'llava-onevision-7b',
  'Gemma-3-27B': 'gemma-3-27b',
  'Keye-VL-8B': 'keye-vl-8b-preview',
  'InternVL3-8B': 'internvl3-8b',
  'InternVL2.5-78B': 'internvl2-5-78b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
};

export default {
  benchmark: 'hid-chart',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from HID-Chart (arXiv:2605.01882, Table 4), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    density_d1: { name: 'Density [0.0, 3.7)', group: 'Information Density', unit: '%', better: 'higher' },
    density_d2: { name: 'Density [3.7, 3.9)', group: 'Information Density', unit: '%', better: 'higher' },
    density_d3: { name: 'Density [3.9, 4.2)', group: 'Information Density', unit: '%', better: 'higher' },
    density_d4: { name: 'Density [4.2, 5.0]', group: 'Information Density', unit: '%', better: 'higher' },
    physics: { name: 'Physics', group: 'Category', unit: '%', better: 'higher' },
    chemistry: { name: 'Chemistry', group: 'Category', unit: '%', better: 'higher' },
    biology: { name: 'Biology', group: 'Category', unit: '%', better: 'higher' },
    math: { name: 'Math', group: 'Category', unit: '%', better: 'higher' },
    cs: { name: 'CS', group: 'Category', unit: '%', better: 'higher' },
    engineering: { name: 'Engineering', group: 'Category', unit: '%', better: 'higher' },
    social: { name: 'Social', group: 'Category', unit: '%', better: 'higher' },
    finance: { name: 'Finance', group: 'Category', unit: '%', better: 'higher' },
  },
  headline:
    'Overall accuracy (%) on the HID-Chart benchmark across four information density intervals and eight subject categories from Table 4 of arXiv:2605.01882. Higher is better. Undated Gemini-2.0-Flash and GPT-4o remain unlinked, and specialized chart-tuned models are kept separate.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 4\s*:\s*Evaluation Results on the HID-Chart Benchmark/i.test(t.caption) &&
        t.rows.some((r) => /^GPT-4\.1$/i.test((r[0] ?? '').trim())),
    );
    if (!tbl) throw new Error('hid-chart: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').replace(/\s*\(ours\)\s*$/i, '').trim();
      if (
        !raw ||
        /^(Model|Closed-Source MLLMs|Open-Source MLLMs)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 13) continue;
      const [
        avg,
        d1, d2, d3, d4,
        physics, chemistry, biology, math, cs, engineering, social, finance,
      ] = nums;

      const cleaned = raw.replace(/\s*\(base\)\s*$/i, '').trim();
      const model = ALIASES[cleaned] ? cleaned : guardSnapshot(cleaned);

      rows.push({
        model,
        score: avg,
        metrics: {
          density_d1: d1,
          density_d2: d2,
          density_d3: d3,
          density_d4: d4,
          physics,
          chemistry,
          biology,
          math,
          cs,
          engineering,
          social,
          finance,
        },
      });
    }
    if (rows.length !== 16) {
      throw new Error(`hid-chart: expected 16 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
