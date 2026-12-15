import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.22461';

function cleanName(raw: string): string {
  return cleanLtxCell(raw).replace(/[⋇]+/g, '').replace(/\s+/g, ' ').trim();
}

function mapSingle(name: string, size: string): string {
  const s = cleanName(name);
  if (s === 'Qwen2-Audio-Instruct') return 'Qwen2-Audio-7B-Instruct';
  if (s === 'Qwen-Audio-Chat') return 'Qwen-Audio-Chat';
  if (s === 'Audio Flamingo 3') return 'Audio Flamingo 3';
  if (s === 'Audio Flamingo 3 Chat') return 'Audio Flamingo 3 Chat';
  if (s === 'Kimi-Audio-Instruct') return 'Kimi-Audio-7B-Instruct';
  if (s === 'SALAMONN') return 'SALAMONN';
  if (s === 'MiDashengLM') return 'MiDashengLM-7B';
  if (s === 'Qwen2.5-Omni') return size === '3B' ? 'Qwen2.5-Omni-3B' : 'Qwen2.5-Omni-7B';
  if (s === 'Llama-3-Ins.' || s === 'Llama-3-Instruct') return 'Llama-3-8B-Instruct';
  if (s === 'DeepSeek-V3') return guardSnapshot('DeepSeek-V3');
  if (s === 'DeepSeek-R1') return guardSnapshot('DeepSeek-R1');
  if (s === 'GPT-4o Audio') return 'GPT-4o Audio';
  if (s === 'GPT-4o mini Audio') return 'GPT-4o mini Audio';
  return s;
}

export default {
  benchmark: 'cmdar',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CMDAR (arXiv:${ARXIV}, Table 1), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    sr: { name: 'Social Relationships and Reasoning', unit: '%', better: 'higher' },
    er: { name: 'Event Reasoning', unit: '%', better: 'higher' },
    su: { name: 'Scene Understanding', unit: '%', better: 'higher' },
    ad: { name: 'Anomaly Detection and Safety', unit: '%', better: 'higher' },
    tr: { name: 'Temporal Reasoning', unit: '%', better: 'higher' },
  },
  headline:
    'Average accuracy (%) across the five audio reasoning categories on CMDAR-main (1,500 single-choice questions) from Table 1 of arXiv:2509.22461, with Social Relationships, Event Reasoning, Scene Understanding, Anomaly Detection, and Temporal Reasoning in parts. Higher is better. Human and Random guess baselines are excluded, cascaded audio-plus-LLM pipelines are recorded with models arrays, and undated DeepSeek-V3 and DeepSeek-R1 components are guarded.',
  aliases: {
    'Qwen2-Audio-7B-Instruct': 'qwen2-audio-7b-instruct',
    'Audio Flamingo 3': 'audio-flamingo-3',
    'Kimi-Audio-7B-Instruct': 'kimi-audio-7b-instruct',
    SALAMONN: 'salmonn',
    'MiDashengLM-7B': 'midashenglm-7b',
    'Qwen2.5-Omni-3B': 'qwen2-5-omni-3b',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1:/i.test(tbl.caption) && /CMDAR-main/i.test(tbl.caption),
    );
    if (!t) throw new Error('cmdar: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 9) continue;
      const rawModel = cleanName(r[0]);
      const size = cleanLtxCell(r[1]);
      if (!rawModel || /^(Random guess|Human|Non-cascaded Model|Cascaded Model)$/i.test(rawModel)) {
        continue;
      }
      const nums = r.slice(3, 9).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const metrics = { sr: v[0], er: v[1], su: v[2], ad: v[3], tr: v[4] };

      if (rawModel.includes(' + ')) {
        const [partA, partB] = rawModel.split(' + ').map((p) => p.trim());
        const mA = mapSingle(partA, size);
        const mB = mapSingle(partB, size);
        rows.push({
          model: `${mA} + ${mB}`,
          models: [mA, mB],
          score: v[5],
          metrics,
        });
      } else {
        rows.push({
          model: mapSingle(rawModel, size),
          score: v[5],
          metrics,
        });
      }
    }
    if (rows.length !== 26) throw new Error(`cmdar: expected 26 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
