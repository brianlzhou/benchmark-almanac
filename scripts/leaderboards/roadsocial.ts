// RoadSocial-QA. The authors accept new runs on their VideoQA leaderboard.
// Supplement from arXiv:2503.21459, Tables 2 and 4, SHA-256 of the archived HTML
// b0381169499c54604e10fcc4514df312203fae99706c80d4423ce36ba7042cd9.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

const FEED = 'https://roadsocial.github.io/';
const fields = [
  ['where', 'Where', 'Factual'],
  ['keyEntity', 'Key entity', 'Factual'],
  ['viewpoint', 'Viewpoint', 'Factual'],
  ['description', 'Description', 'Complex'],
  ['why', 'Why', 'Complex'],
  ['consequence', 'Consequence', 'Complex'],
  ['temporalGroundingMAP', 'Temporal grounding mAP', 'Complex'],
  ['advisory', 'Advisory', 'Imaginative'],
  ['introspection', 'Introspection', 'Imaginative'],
  ['counterfactual', 'Counterfactual', 'Imaginative'],
  ['adversarial', 'Adversarial', 'Hallucination'],
  ['incompatible', 'Incompatible', 'Hallucination'],
  ['score', 'Overall', 'Question group'],
  ['roadEvents', 'Road events', 'Question group'],
  ['generic', 'Generic', 'Question group'],
  ['specific', 'Specific', 'Question group'],
];
const comparisonKey = (key: string) => 'table4' + key[0].toUpperCase() + key.slice(1);
// Table 4 compares the same RoadSocial model against training on video alone.
// Keep the comparison in its own columns because the main table differs.
const commentary = [80.6, 63.9, 85.7, 64, 68.7, 65, 4.49, 74.1, 70.8, 71.7, 95.4, 84.7, 69.1, 67.7, 64.2, 70.6];
const video = [67, 53.4, 68.3, 32.7, 34.7, 43.5, 0.08, 55.8, 42.1, 51.5, 83.2, 71.4, 50.3, 44.9, 45.3, 43.6];
// The two open-source color groups and the closed-source group in Table 2.
// The fine-tuned row has a separate color with no claim about weight availability.
const open = new Set(['Dolphin', 'InternVL2-76B', 'Qwen2-VL-72B', 'LLaVA-Video-72B',
  'LLaVA-OneVision-72B', 'VITA', 'Tarsier-34B', 'ARIA', 'InternVL2-8B', 'Mini-CPM-V 2.6',
  'IXC-2.5-7B', 'Tarsier-7B', 'LongVU-7B', 'Qwen2-VL-7B', 'LLaVA-Video-7B', 'LLaVA-OneVision-7B']);
const closed = new Set(['GPT-4o (snapshot unspecified)', 'Gemini 1.5 Pro (snapshot unspecified)']);
const names = new Map([
  ['Dolphin|9B', 'Dolphin'], ['ARIA|25.3B', 'ARIA'], ['VITA|8x7B', 'VITA'],
  ['Mini-CPM-V 2.6|8B', 'Mini-CPM-V 2.6'], ['LLaVA-OV|72B', 'LLaVA-OneVision-72B'],
  ['LLaVA-OV|7B', 'LLaVA-OneVision-7B'], ['LLaVA-OV ft.|7B', 'LLaVA-OneVision-7B'],
]);
function measurement(model: string, values: number[]): LeaderboardRow {
  const metrics: Record<string, number> = {};
  fields.forEach(([k], i) => { if (k !== 'score') metrics[k] = values[i]; });
  return { model, score: values[12], metrics };
}
export default {
  benchmark: 'roadsocial',
  url: FEED + '#VideoRetrievalLeaderboard',
  feed: FEED,
  terms: 'The RoadSocial authors publish the VideoQA ranking and invite submissions. Tables 2 and 4 of arXiv:2503.21459 supply the additional paper results.',
  headline: 'Overall covers all 12 RoadSocial tasks. Temporal grounding uses mean average precision. The paper and website disagree on Qwen2-VL-72B’s Where score. Table 4 repeats the RoadSocial fine-tune at 69.1, while the main table gives 69.4. The video-only run comes from Table 4.',
  parts: Object.fromEntries(fields.filter(([k]) => k !== 'score').map(([k, name, group]) =>
    [k, { name, group, unit: '%', better: 'higher' }])),
  stats: {
    websiteWhere: { name: 'Where on the project website', unit: '%', better: 'higher' },
    ...Object.fromEntries(fields.map(([k, name]) =>
      [comparisonKey(k), { name: 'Table 4 comparison · ' + name, unit: '%', better: 'higher' }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const table = tables(html).find(t => t[0]?.map(c => c.text).join('|') ===
      '#|Model|Params|Factual|Complex|Imaginative|Hallucination|Overall|Overall|Overall|Overall');
    if (!table || table.length < 21 || !text(html).includes('VideoQA Leaderboard') ||
        table[1].map(c => c.text).join('|') !== 'WR|KE|VP|DS|WY|CQ|TG|AD|IN|CF|AV|IC|(ALL)|(RT)|(Generic)|(Specific)') {
      throw new Error('RoadSocial table changed');
    }
    const seen = new Set<string>();
    const rows = table.slice(2).map(cells => {
      const [rank, label, size, ...body] = cells.map(c => c.text);
      if (!label || !/^\d+$/.test(rank) || body.length !== fields.length ||
          !/^(?:-|(?:\d+x)?\d+(?:\.\d+)?B)$/.test(size)) throw new Error('Invalid RoadSocial row');
      const raw = names.get(label + '|' + size) ?? (size === '-' ? label : label + '-' + size);
      const model = guardSnapshot(raw, { postAug2026: true });
      const ft = label === 'LLaVA-OV ft.' && size === '7B';
      const id = model + (ft ? ' ft.' : '');
      if (!model || seen.has(id)) throw new Error('Duplicate RoadSocial model');
      seen.add(id);
      const row = measurement(model, body.map(value => {
        if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 100) throw new Error('Invalid RoadSocial value');
        return Number(value);
      }));
      if (/^\d+(?:\.\d+)?B$/.test(size)) row.params = Number(size.slice(0, -1));
      if (ft) {
        if (row.score !== 69.4) throw new Error('RoadSocial comparison needs review');
        row.setting = 'Fine-tuned on RoadSocial';
        fields.forEach(([k], i) => { row.metrics![comparisonKey(k)] = commentary[i]; });
      } else if (open.has(model) || closed.has(model)) row.open = open.has(model);
      if (model === 'Qwen2-VL-72B') {
        if (row.metrics!.where !== 76.6 || row.score !== 58.6) throw new Error('Review RoadSocial Where discrepancy');
        row.metrics!.websiteWhere = row.metrics!.where;
        row.metrics!.where = 76.8; // Table 2.
      }
      return row;
    });
    if (![...open, ...closed, 'LLaVA-OneVision-7B ft.'].every(k => seen.has(k))) {
      throw new Error('RoadSocial reference entry missing');
    }
    rows.push({ ...measurement('LLaVA-OneVision-7B', video), setting: 'Fine-tuned on video only' });
    return rows;
  },
} satisfies Leaderboard;
