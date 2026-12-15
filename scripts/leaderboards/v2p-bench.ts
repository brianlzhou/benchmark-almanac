import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://vlm-reasoning.github.io/V2P-Bench/#leaderboard';
const FEED = 'https://vlm-reasoning.github.io/V2P-Bench/';

const board: Leaderboard = {
  benchmark: 'v2p-bench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'LLaVA-OV-7B': 'llava-onevision-7b',
    'MiniCPM-V 2.6-8B': 'minicpm-v-2-6',
  },
  parts: {
    oa: { name: 'Object Attribute (OA)', group: 'Perception' },
    ha: { name: 'Human Action (HA)', group: 'Perception' },
    od: { name: 'Object Description (OD)', group: 'Perception' },
    fm: { name: 'Fine-Grained Motion (FM)', group: 'Perception' },
    cr: { name: 'Causal Reasoning (CR)', group: 'Reasoning' },
    pu: { name: 'Purpose Understanding (PU)', group: 'Reasoning' },
    ci: { name: 'Counterfactual Inference (CI)', group: 'Reasoning' },
    ft: { name: 'Future Prediction (FT)', group: 'Temporal' },
    rt: { name: 'Reverse Temporal (RT)', group: 'Temporal' },
    as: { name: 'Action Sequence (AS)', group: 'Temporal' },
    sr: { name: 'Spatial Relation (SR)', group: 'Spatial' },
    gc: { name: 'Global Counting (GC)', group: 'Counting' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Perception$/i.test(c.text)) && t[0]?.some((c) => /^Avg$/i.test(c.text)));
    if (!table) throw new Error('V2P-Bench leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (r.length < 15) continue;
      const name = cleanModelName(r[1].text);
      const score = num(r[14]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const keys = ['oa', 'ha', 'od', 'fm', 'cr', 'pu', 'ci', 'ft', 'rt', 'as', 'sr', 'gc'];
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[2 + i]?.text);
        if (v !== undefined) metrics[keys[i]] = v;
      }

      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No V2P-Bench rows parsed');
    return rows;
  },
};

export default board;
