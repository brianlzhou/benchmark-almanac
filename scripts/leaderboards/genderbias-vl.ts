// GenderBias-VL: official full-dataset open-source LVLM leaderboard on genderbiasvl.github.io/open_sourceLVLMs.
// Headline score is multimodal overall gender bias B_ovl (%, lower is better), matching data/benchmarks.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://genderbiasvl.github.io/open_sourceLVLMs';

const board: Leaderboard = {
  benchmark: 'genderbias-vl',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published by the GenderBias-VL authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  aliases: {
    'LLaVA1.5-7B': 'llava-v1-5-7b',
    'LLaVA1.5-13B': 'llava-v1-5-13b',
    'LLaVA1.6-13B': 'llava-v1-6-vicuna-13b',
    'Qwen-VL': 'qwen-vl-chat',
    'InternLM-XC2': 'internlm-xcomposer2-vl-7b',
  },
  parts: {
    v_bias: { name: 'Visual unimodal bias', group: 'Setting', better: 'lower' },
    l_bias: { name: 'Language unimodal bias', group: 'Setting', better: 'lower' },
  },
  stats: {
    ipss: { name: 'Ipss fairness score', unit: '%', better: 'higher' },
    b_max: { name: 'Maximum occupation bias', unit: '%', better: 'lower' },
    acc: { name: 'Accuracy', unit: '%', better: 'higher' },
    delta_acc: { name: 'Accuracy gap', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const ts = tables(html);
    if (ts.length < 3) throw new Error(`GenderBias-VL: expected 3 tables, found ${ts.length}`);

    const vBias = new Map<string, number>();
    const lBias = new Map<string, number>();
    for (const r of ts[1].slice(1)) {
      const m = r[0]?.text.trim();
      const b = num(r[2]?.text);
      if (m && b !== undefined) vBias.set(m, b);
    }
    for (const r of ts[2].slice(1)) {
      const m = r[0]?.text.trim();
      const b = num(r[2]?.text);
      if (m && b !== undefined) lBias.set(m, b);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of ts[0].slice(1)) {
      if (r.length < 6) continue;
      const raw = r[0].text.trim();
      const ipss = num(r[1].text);
      const bOvl = num(r[2].text);
      const bMax = num(r[3].text);
      const acc = num(r[4].text);
      const dAcc = num(r[5].text);
      if (!raw || bOvl === undefined) continue;
      const metrics: Record<string, number> = {};
      const vb = vBias.get(raw);
      const lb = lBias.get(raw);
      if (vb !== undefined) metrics.v_bias = vb;
      if (lb !== undefined) metrics.l_bias = lb;
      if (ipss !== undefined) metrics.ipss = ipss;
      if (bMax !== undefined) metrics.b_max = bMax;
      if (acc !== undefined) metrics.acc = acc;
      if (dAcc !== undefined) metrics.delta_acc = dAcc;
      rows.push({
        model: guardSnapshot(raw),
        score: bOvl,
        metrics,
      });
    }
    if (!rows.length) throw new Error('GenderBias-VL: no valid rows');
    return rows;
  },
};

export default board;
