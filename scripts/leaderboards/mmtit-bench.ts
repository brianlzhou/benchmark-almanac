import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.23896';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'dots.vlm1': 'dots-vlm1',
  'Qwen3-VL-235B-A22B-Instruct': 'qwen3-vl-235b-a22b-instruct',
  'Qwen3-VL-235B-A22B-Thinking': 'qwen3-vl-235b-a22b',
  'Seed1.6': 'doubao-seed-1-6',
  'Seed1.6-Thinking': 'seed-1-6-thinking',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
};

export default {
  benchmark: 'mmtit-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MMTIT-Bench (arXiv:2603.23896, Table 2), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    gemini_o2e: { name: 'Gemini-Flash Judge (Other to EN)', group: 'Judge and Metric', unit: 'score', better: 'higher' },
    gemini_o2z: { name: 'Gemini-Flash Judge (Other to ZH)', group: 'Judge and Metric', unit: 'score', better: 'higher' },
    qwen_o2e: { name: 'Qwen3-VL Judge (Other to EN)', group: 'Judge and Metric', unit: 'score', better: 'higher' },
    qwen_o2z: { name: 'Qwen3-VL Judge (Other to ZH)', group: 'Judge and Metric', unit: 'score', better: 'higher' },
    comet_o2e: { name: 'COMET (Other to EN)', group: 'Judge and Metric', unit: 'score', better: 'higher' },
    comet_o2z: { name: 'COMET (Other to ZH)', group: 'Judge and Metric', unit: 'score', better: 'higher' },
  },
  stats: {
    activeParams: { name: 'Active parameters', unit: 'billions', note: 'Table 2 lists total size first and active size after A.' },
  },
  headline:
    'Plain mean across all six translation quality scores (Gemini-Flash Judge, Qwen3-VL Judge, and COMET for Other-to-English and Other-to-Chinese, 0 to 100 scale) on MMTIT-Bench from Table 2 of arXiv:2603.23896. Higher is better. Undated Gemini2.5-flash, unspecified MiMo-VL-7B, cascade pipelines, and task fine-tuned Qwen2.5-VL checkpoints remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:\s*Comparison of translation performance across different VLLMs/i.test(t.caption) &&
        t.rows.some((r) => /dots\.vlm1/i.test(r.join(' '))),
    );
    if (!tbl) throw new Error('mmtit-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const cat = (r[0] ?? '').trim();
      const raw = (r[1] ?? '').trim();
      if (!raw || /^(Model|other2en)$/i.test(raw)) continue;
      const nums = r.slice(4).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [gEn, gZh, qEn, qZh, cEn, cZh] = nums;
      const score = round((gEn + gZh + qEn + qZh + cEn + cZh) / 6, 2);

      let model: string;
      let blendModels: string[] | undefined;
      if (/MinerU2\.5\+Qwen3/i.test(raw)) {
        model = 'MinerU2.5 + Qwen3 (cascade)';
        blendModels = ['MinerU2.5', 'Qwen3 (size unspecified)'];
      } else if (/Dots\.ocr\+Qwen3/i.test(raw)) {
        model = 'Dots.ocr + Qwen3 (cascade)';
        blendModels = ['Dots.ocr', 'Qwen3 (size unspecified)'];
      } else if (/^MiMo-VL$/i.test(raw)) {
        model = 'MiMo-VL-7B (variant unspecified)';
      } else if (/^Qwen3-VL-Instruct$/i.test(raw)) {
        model = 'Qwen3-VL-235B-A22B-Instruct';
      } else if (/^Qwen3-VL-Thinking$/i.test(raw)) {
        model = 'Qwen3-VL-235B-A22B-Thinking';
      } else if (/^Qwen2\.5-VL Origin$/i.test(raw)) {
        model = 'Qwen2.5-VL-7B';
      } else if (/Qwen2\.5-VL.*Direct/i.test(raw)) {
        model = 'Qwen2.5-VL-7B+SFT-Direct';
      } else if (/Qwen2\.5-VL.*CPR/i.test(raw)) {
        model = 'Qwen2.5-VL-7B+CPR-Trans';
      } else if (/^Gemini2\.5-flash$/i.test(raw)) {
        model = guardSnapshot('Gemini 2.5 Flash');
      } else if (ALIASES[raw]) {
        model = raw;
      } else {
        model = guardSnapshot(raw);
      }

      if (!cat) continue;
      // Only Table 2 describes the actual configurations on this board. Table 3 also tests 3B.
      const size = r[2].match(/^(\d+)B(?:-A(\d+)B)?$/);
      if (!size && r[2] !== '-') throw new Error('Unexpected MMTIT parameter count for ' + raw);
      rows.push({
        model,
        score,
        ...(size ? { params: Number(size[1]) } : {}),
        ...(blendModels ? { models: blendModels } : {}),
        metrics: {
          ...(size?.[2] ? { activeParams: Number(size[2]) } : {}),
          gemini_o2e: gEn,
          gemini_o2z: gZh,
          qwen_o2e: qEn,
          qwen_o2z: qZh,
          comet_o2e: cEn,
          comet_o2z: cZh,
        },
      });
    }
    if (rows.length !== 12) {
      throw new Error(`mmtit-bench: expected 12 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
