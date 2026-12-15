import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.08711';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen2.5-Omni(7B)': 'qwen2-5-omni-7b',
  'MiniCPM-o-2.6(8B)': 'minicpm-o-2-6',
};

export default {
  benchmark: 'omnidcbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from OmniDCBench (arXiv:2602.08711, Table 1), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    camera: { name: 'Camera', group: 'Caption Dimensions', unit: 'score', better: 'higher' },
    events: { name: 'Events', group: 'Caption Dimensions', unit: 'score', better: 'higher' },
    background: { name: 'Background', group: 'Caption Dimensions', unit: 'score', better: 'higher' },
    acoustics: { name: 'Acoustics', group: 'Caption Dimensions', unit: 'score', better: 'higher' },
    shot_edit: { name: 'Shot and Edit', group: 'Caption Dimensions', unit: 'score', better: 'higher' },
    dialogue: { name: 'Dialogue', group: 'Caption Dimensions', unit: 'score', better: 'higher' },
  },
  stats: {
    seg_f1: { name: 'Multi-Scene Segmentation F1', unit: '%', better: 'higher' },
    seg_miou: { name: 'Multi-Scene Segmentation mIoU', unit: '%', better: 'higher' },
  },
  headline:
    'Unified time-aware SodaM dense captioning score (0 to 100 scale) on OmniDCBench from Table 1 of arXiv:2602.08711. Higher is better. Variant-unspecified Qwen3-Omni(30B-A3B), undated Gemini-2.5-Pro and Gemini-2.5-Flash, and task-trained TimeChat-Captioner-7B checkpoints remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1\s*:\s*Quantitative comparison on the OmniDenseCaptioning task/i.test(t.caption) &&
        t.rows.some((r) => /Gemini-2\.5-Pro/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('omnidcbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Model|Proprietary Models|Open-source Models)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      // Columns: Model | Modality | F1 | mIoU | Camera | Events | Background | Acoustics | ShotEdit | Dialogue | SodaM
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 9) continue;
      const [segF1, segMiou, camera, events, background, acoustics, shotEdit, dialogue, sodam] = nums;

      let model: string;
      if (/^Qwen3-Omni\(30B-A3B\)$/i.test(raw)) {
        model = 'Qwen3-Omni-30B-A3B (variant unspecified)';
      } else if (ALIASES[raw]) {
        model = raw;
      } else {
        model = guardSnapshot(raw);
      }

      rows.push({
        model,
        score: sodam,
        metrics: {
          camera,
          events,
          background,
          acoustics,
          shot_edit: shotEdit,
          dialogue,
          seg_f1: segF1,
          seg_miou: segMiou,
        },
      });
    }
    if (rows.length !== 9) {
      throw new Error(`omnidcbench: expected 9 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
