import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.11509';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Gemini-3-Flash': 'gemini-3-flash',
  'Gemini-3-Pro': 'gemini-3-pro',
  'Qwen3-Omni-Instruct': 'qwen3-omni-30b-a3b',
  'Qwen3-Omni-Thinking': 'qwen3-omni-30b-a3b-thinking',
  'Molmo2-8B': 'molmo2-8b',
};

export default {
  benchmark: 'murgat',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MuRGAt (arXiv:2602.11509, Table 13 and Section 5.1), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    worldsense_murgat: { name: 'WorldSense MuRGAt-Score', group: 'Dataset', unit: '%', better: 'higher' },
    videommmu_murgat: { name: 'Video-MMMU MuRGAt-Score', group: 'Dataset', unit: '%', better: 'higher' },
    worldsense_acc: { name: 'WorldSense Accuracy', group: 'Answer Accuracy', unit: '%', better: 'higher' },
    videommmu_acc: { name: 'Video-MMMU Accuracy', group: 'Answer Accuracy', unit: '%', better: 'higher' },
  },
  stats: {
    worldsense_cov: { name: 'WorldSense Citation Coverage', unit: '%', better: 'higher' },
    worldsense_attr_f1: { name: 'WorldSense Attribution F1', unit: '%', better: 'higher' },
    videommmu_cov: { name: 'Video-MMMU Citation Coverage', unit: '%', better: 'higher' },
    videommmu_attr_f1: { name: 'Video-MMMU Attribution F1', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean of MuRGAt-Score (%) across WorldSense and Video-MMMU under Citation and Post-hoc Attribution settings from Table 13 of arXiv:2602.11509. Higher is better. Molmo2 is Molmo2-8B per Section 5.1, while undated Gemini-2.5-Flash and size-unspecified Qwen3-VL models remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 13\s*:\s*Full results on WorldSense and Video-MMMU/i.test(t.caption) &&
        t.rows.some((r) => /Gemini-3-Flash/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('murgat: Table 13 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const rawModel = (r[0] ?? '').trim();
      const method = (r[1] ?? '').trim();
      if (!rawModel || /^(Model|Vision-Language Only)$/i.test(rawModel)) continue;
      if (!/Citation|Post-hoc/i.test(method)) continue;

      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 12) continue;
      const [wsCov, , , wsF1, wsMurgat, wsAcc, vmCov, , , vmF1, vmMurgat, vmAcc] = nums;

      let model: string;
      if (rawModel === 'Molmo2') {
        model = 'Molmo2-8B';
      } else if (rawModel === 'Qwen3-VL-Instruct') {
        model = 'Qwen3-VL-Instruct (size unspecified)';
      } else if (rawModel === 'Qwen3-VL-Thinking') {
        model = 'Qwen3-VL-Thinking (size unspecified)';
      } else if (ALIASES[rawModel]) {
        model = rawModel;
      } else {
        model = guardSnapshot(rawModel);
      }

      const setting = /Post-hoc/i.test(method) ? 'Post-hoc Attribution' : 'Citation';
      rows.push({
        model,
        setting,
        score: round((wsMurgat + vmMurgat) / 2, 2),
        metrics: {
          worldsense_murgat: wsMurgat,
          videommmu_murgat: vmMurgat,
          worldsense_acc: wsAcc,
          videommmu_acc: vmAcc,
          worldsense_cov: wsCov,
          worldsense_attr_f1: wsF1,
          videommmu_cov: vmCov,
          videommmu_attr_f1: vmF1,
        },
      });
    }
    if (rows.length !== 16) {
      throw new Error(`murgat: expected 16 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
