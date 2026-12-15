import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const site = 'https://creativitybench.github.io/mm-creativitybench.github.io/';
const fields = {
  entity_correct: 'Correct object',
  gold_entity_explored_entity_correct: 'Explored the correct object and selected it',
  gold_entity_explored_entity_wrong: 'Explored the correct object and chose another',
  gold_part_explored_part_correct: 'Explored the correct part and selected it',
  gold_part_explored_part_wrong: 'Explored the correct part and chose another',
};
const counts = { turns: 'Average turns', avg_distinct_entities: 'Distinct objects explored', avg_distinct_parts: 'Distinct parts explored' };

// https://arxiv.org/pdf/2605.26396#page=12, Table 5. Percentages are on a 0–100 scale.
type JsonRun = [
  model: string, gold: number, entity: number, turns: number, objects: number, parts: number,
  exploredEntityCorrect: number, exploredEntityWrong: number, exploredPartCorrect: number, exploredPartWrong: number,
];
const pureJson: JsonRun[] = [
  ['Qwen3-4B-VL-Instruct', 15.6, 39.3, 18.922, 3.937, 4.417, 94.7, 55.4, 92.3, 16.7],
  ['Qwen3-4B-VL-Instruct + SFT', 25.2, 48.9, 17.039, 6.64, 9.039, 100.0, 100.0, 90.5, 30.9],
  ['Qwen3-4B-VL-Instruct + DPO (normal negative)', 21.0, 44.1, 24.524, 4.631, 8.854, 97.3, 75.1, 97.1, 26.4],
  ['Qwen3-4B-VL-Instruct + DPO (hard negative)', 24.9, 48.3, 12.864, 4.123, 4.06, 96.9, 63.7, 91.6, 14.1],
  ['Qwen3-4B-VL-Instruct + SFT + DPO (hard negative)', 38.4, 57.4, 8.675, 3.223, 2.428, 96.9, 40.4, 82.8, 4.4],
  ['Qwen3-VL-8B-Instruct', 19.2, 44.1, 13.45, 4.979, 3.766, 99.3, 74.7, 95.3, 20.1],
  ['Qwen3-8B-VL-Instruct + SFT', 23.4, 42.9, 15.946, 6.646, 7.97, 100.0, 99.5, 94.9, 31.0],
  ['Qwen3-8B-VL-Instruct + DPO (normal negative)', 25.5, 47.7, 18.851, 5.696, 5.854, 99.4, 84.1, 97.6, 19.7],
  ['Qwen3-8B-VL-Instruct + DPO (hard negative)', 27.0, 49.8, 9.922, 4.799, 2.838, 98.8, 74.9, 94.4, 10.7],
  ['Qwen3-8B-VL-Instruct + SFT + DPO (hard negative)', 34.5, 57.1, 8.136, 4.364, 2.334, 100.0, 60.6, 93.0, 8.3],
];

function read(x: unknown, field: string, fraction: boolean) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || (fraction && x > 1)) {
    throw new Error('MM-CreativityBench has an invalid ' + field);
  }
  return fraction ? Number((100 * x).toPrecision(12)) : x;
}

const board: Leaderboard = {
  benchmark: 'mm-creativitybench',
  url: site + '#leaderboard-findings',
  feed: site + 'website/data/mm-creativitybench_benchmark.json',
  terms: 'Public leaderboard data and Table 5 from the authors of MM-CreativityBench.',
  headline: 'Gold Correct measures selection of the right object and part. The paper also tests a prompt that requires both reasoning and the next action in JSON.',
  aliases: { 'Qwen3-4B-VL-Instruct': 'qwen3-vl-4b-instruct' },
  stats: {
    ...Object.fromEntries(Object.entries(fields).map(([key, name]) => [key, { name, unit: '%' }])),
    ...Object.fromEntries(Object.entries(counts).map(([key, name]) => [key, { name, unit: 'count' }])),
    entity_correct: { name: fields.entity_correct, unit: '%', better: 'higher' },
  },
  async fetch() {
    const data: Record<string, unknown>[] = JSON.parse(await fetchText(this.feed, {}, 1));
    if (!Array.isArray(data)) throw new Error('Missing MM-CreativityBench table');
    const main = new Map<string, LeaderboardRow>();
    for (const item of data) {
      const model = typeof item?.model === 'string' ? item.model.trim() : '';
      if (!model || main.has(model)) throw new Error('Missing or duplicate MM-CreativityBench model');
      const metrics: Record<string, number> = {};
      for (const k of Object.keys(fields)) metrics[k] = read(item[k], k, true);
      for (const k of Object.keys(counts)) metrics[k] = read(item[k], k, false);
      const open = item.group === 'Open-Source' ? true : item.group === 'Closed-Source' ? false : undefined;
      main.set(model, { model, score: read(item.gold_correct, 'gold_correct', true), setting: 'Original prompt', metrics, open });
    }
    // Tables 3 and 4 repeat one baseline with the parameter count in different positions.
    const base = main.get('Qwen3-VL-8B-Instruct');
    const repeated = main.get('Qwen3-8B-VL-Instruct');
    if (!base) throw new Error('Missing Qwen3-VL baseline');
    if (repeated) {
      if (base.score !== repeated.score || base.open !== repeated.open || JSON.stringify(base.metrics) !== JSON.stringify(repeated.metrics)) {
        throw new Error('The two Qwen3-VL baseline results now differ');
      }
      main.delete(repeated.model);
    }
    if (main.size < 17) throw new Error('Incomplete MM-CreativityBench table');
    const rows = [...main.values()];
    for (const [model, score, entity, turns, objects, parts, entityCorrect, entityWrong, partCorrect, partWrong] of pureJson) {
      if (!main.has(model)) throw new Error('Check MM-CreativityBench prompt variants');
      rows.push({
        model, score, setting: 'Pure JSON', open: model.includes(' + ') ? undefined : true,
        metrics: {
          entity_correct: entity, turns, avg_distinct_entities: objects, avg_distinct_parts: parts,
          gold_entity_explored_entity_correct: entityCorrect, gold_entity_explored_entity_wrong: entityWrong,
          gold_part_explored_part_correct: partCorrect, gold_part_explored_part_wrong: partWrong,
        },
      });
    }
    return rows;
  },
};
export default board;
