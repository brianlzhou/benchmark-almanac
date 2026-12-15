import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.10254';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen2.5-3B-In.': 'qwen2-5-3b',
  'Qwen2.5-7B-In.': 'qwen2-5-7b',
  'Qwen3-8B': 'qwen3-8b',
  'LLaMa-3.1 8B-In.': 'llama-3-1-8b',
  'LLaMa-3.1 70B-In.': 'llama-3-1-70b-instruct',
  'Qwen2-VL-7B-In.': 'qwen2-vl-7b-instruct',
  'Qwen2.5-VL-7B-In.': 'qwen2-5-vl-7b',
  'InternVL2.5-8B': 'internvl2-5-8b',
  'InternVL3-8B': 'internvl3-8b',
  'MiniCPM-o-2.6': 'minicpm-o-2-6',
  'Phi-3.5-Vis.-In.': 'phi-3-5-vision-instruct',
};

function flattenNestedCellTables(figHtml: string): string {
  let s = figHtml;
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s.replace(
      /<td([^>]*)>\s*<table\b[^>]*>([\s\S]*?)<\/table>\s*<\/td>/gi,
      (m, attrs: string, inner: string) => {
        if (/<table\b/i.test(inner)) return m;
        return `<td${attrs}>${cleanLtxCell(inner)}</td>`;
      },
    );
  }
  return s;
}

export default {
  benchmark: 'noregeo',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from NoReGeo (arXiv:2601.10254, Table 2), licensed under CC BY 4.0.',
  parts: {
    classification: { name: 'Classification Avg', group: 'Task Family', unit: '%', better: 'higher' },
    numeric: { name: 'Numeric Avg', group: 'Task Family', unit: '%', better: 'higher' },
    unstable: { name: 'Unstable Avg', group: 'Task Family', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean accuracy (%) across all 13 benchmark task categories (3 Classification, 5 Numeric, and 5 Unstable) on NoReGeo across Text-only, Text + Dotted Images, and Text + Full Images setups from Table 2 of arXiv:2601.10254. Higher is better. Variant-unspecified Qwen3-4B, version-unspecified Mistral-Small-Instruct, and LLaVA-Mini remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
    let targetFig = '';
    let fm: RegExpExecArray | null;
    while ((fm = figRe.exec(html))) {
      if (/Table 2:\s*Accuracy \(%\) of selected models/i.test(cleanLtxCell(fm[1]))) {
        targetFig = fm[1];
        break;
      }
    }
    if (!targetFig) throw new Error('noregeo: Table 2 figure not found');

    const flat = flattenNestedCellTables(targetFig);
    const trs = [...flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

    const rows: LeaderboardRow[] = [];
    let setting = 'Text-only';
    for (const tr of trs) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
        cleanLtxCell(c[1] ?? ''),
      );
      const first = (cells[0] ?? '').trim();
      if (!first || /^(Classification|ACM)$/i.test(first)) continue;
      if (/^Text$/i.test(first)) {
        setting = 'Text-only';
        continue;
      }
      if (/^Text with dotted images$/i.test(first)) {
        setting = 'Text + Dotted Images';
        continue;
      }
      if (/^Text with full images$/i.test(first)) {
        setting = 'Text + Full Images';
        continue;
      }
      if (/^Human eval$/i.test(first) || isRefRow(first)) continue;

      const nums = cells.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 13) continue;

      const cls = round((nums[0] + nums[1] + nums[2]) / 3, 2);
      const numAvg = round((nums[3] + nums[4] + nums[5] + nums[6] + nums[7]) / 5, 2);
      const unst = round((nums[8] + nums[9] + nums[10] + nums[11] + nums[12]) / 5, 2);
      const overall = round(nums.slice(0, 13).reduce((a, b) => a + b, 0) / 13, 2);

      let model = first;
      if (first === 'Qwen3-4B') {
        model = 'Qwen3-4B (variant unspecified)';
      } else if (first === 'Mistral-Small-In.') {
        model = 'Mistral-Small-Instruct (version unspecified)';
      }

      rows.push({
        model,
        setting,
        score: overall,
        metrics: {
          classification: cls,
          numeric: numAvg,
          unstable: unst,
        },
      });
    }
    if (rows.length !== 20) {
      throw new Error(`noregeo: expected 20 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
