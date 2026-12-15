import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.18892';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'multihopspatial',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MultihopSpatial (arXiv:2603.18892, Table 1), licensed under CC BY-SA 4.0.',
  parts: {
    acc_50: { name: 'Overall Acc@50 IoU', group: 'Overall', unit: '%', better: 'higher' },
    avg_iou: { name: 'Overall Avg IoU', group: 'Overall', unit: '%', better: 'higher' },
    hop3_ego: { name: '3-Hop Ego Accuracy', group: 'Hops', unit: '%', better: 'higher' },
    hop3_exo: { name: '3-Hop Exo Accuracy', group: 'Hops', unit: '%', better: 'higher' },
    hop2_ego: { name: '2-Hop Ego Accuracy', group: 'Hops', unit: '%', better: 'higher' },
    hop2_exo: { name: '2-Hop Exo Accuracy', group: 'Hops', unit: '%', better: 'higher' },
    hop1_ego: { name: '1-Hop Ego Accuracy', group: 'Hops', unit: '%', better: 'higher' },
    hop1_exo: { name: '1-Hop Exo Accuracy', group: 'Hops', unit: '%', better: 'higher' },
  },
  headline:
    'Overall spatial reasoning accuracy (%) across 1-hop, 2-hop, and 3-hop Ego/Exo tasks from Table 1 of MultihopSpatial (arXiv:2603.18892). Higher is better. Instant and Reasoning modes are separated via setting when evaluating the same underlying model.',
  aliases: {
    'Claude-Opus-4.5': 'claude-opus-4-5',
    'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
    'GPT-5.2': 'gpt-5-2',
    'GLM-4.6V': 'glm-4-6v',
    'Molmo2-8B': 'molmo2-8b',
    'Qwen3-VL-235B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-4B-Instruct': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-235B-Thinking': 'qwen3-vl-235b-a22b',
    'Qwen3-VL-32B-Thinking': 'qwen3-vl-32b-thinking',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-4B-Thinking': 'qwen3-vl-4b-thinking',
    'InternVL-3.5-38B': 'internvl3-5-38b',
    'InternVL-3.5-14B': 'internvl3-5-14b',
    'InternVL-3.5-8B': 'internvl3-5-8b',
    'InternVL-3.5-4B': 'internvl3-5-4b',
    'Gemma-3-IT-27B': 'gemma-3-27b',
    'Gemma-3-IT-12B': 'gemma-3-12b',
    'Gemma-3-IT-4B': 'gemma-3-4b',
    'Gemini-3-Pro': 'gemini-3-pro',
    'Gemini-3-Flash': 'gemini-3-flash',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1\s*:\s*Benchmark results across different hop counts/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Gemini-3-Pro'),
    );
    if (!tbl) throw new Error('multihopspatial: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    const seenSplit = new Set([
      'Claude-Opus-4.5',
      'Claude-Sonnet-4.5',
      'GPT-5.2',
      'GLM-4.6V',
      'InternVL-3.5-38B',
      'InternVL-3.5-14B',
      'InternVL-3.5-8B',
      'InternVL-3.5-4B',
    ]);

    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Model|Acc\.|Proprietary Models|Open-weight Models|Specialized Spatial)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 15) continue;
      const [acc, acc50, avgIou, h3e, , h3x, , h2e, , h2x, , h1e, , h1x] = nums;

      let model = raw;
      let setting: string | undefined;
      if (raw.endsWith('-Thinking') && !/^Qwen3-VL-/i.test(raw)) {
        const base = raw.replace(/-Thinking$/, '');
        if (seenSplit.has(base)) {
          model = base;
          setting = 'thinking';
        }
      } else if (seenSplit.has(raw)) {
        setting = 'instant';
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: acc,
        metrics: {
          acc_50: acc50,
          avg_iou: avgIou,
          hop3_ego: h3e,
          hop3_exo: h3x,
          hop2_ego: h2e,
          hop2_exo: h2x,
          hop1_ego: h1e,
          hop1_exo: h1x,
        },
      });
    }
    if (rows.length < 30) throw new Error(`multihopspatial: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
