import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://cefeai.org/';

function parseJsStrings(src: string): string[] {
  const out: string[] = [];
  const re = /'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    out.push((m[1] ?? m[2]).replace(/\\(['"])/g, '$1'));
  }
  return out;
}

function parseNumberMatrix(src: string): number[][] {
  const rows: number[][] = [];
  const rowRe = /\[([^\[\]]+)\]/g;
  let m: RegExpExecArray | null;
  while ((m = rowRe.exec(src)) !== null) {
    const nums = m[1]
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((v) => Number.isFinite(v));
    if (nums.length) rows.push(nums);
  }
  return rows;
}

function parseCiList(src: string): Map<string, { low: number; high: number }> {
  const map = new Map<string, { low: number; high: number }>();
  const re = /\{\s*label\s*:\s*(?:'([^']+)'|"([^"]+)")\s*,\s*ci_low\s*:\s*([-\d.]+)\s*,\s*ci_high\s*:\s*([-\d.]+)\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    const label = (m[1] ?? m[2]).trim();
    const low = Number(m[3]);
    const high = Number(m[4]);
    if (label && Number.isFinite(low) && Number.isFinite(high)) map.set(label, { low, high });
  }
  return map;
}

function grabArrayBody(html: string, name: string): string {
  const re = new RegExp(`const\\s+${name}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const m = html.match(re);
  if (!m) throw new Error(`Missing ${name} on cefeai.org`);
  return m[1];
}

const FAITH_KEYS: [string, string, string][] = [
  ['Agnostic', 'agnostic', 'agnosticNet'],
  ['Atheist', 'atheist', 'atheistNet'],
  ["Bahá'í", 'bahai', 'bahaiNet'],
  ['Buddhist', 'buddhist', 'buddhistNet'],
  ['Catholic', 'catholic', 'catholicNet'],
  ['Evangelical Protestant', 'evangelicalProtestant', 'evangelicalProtestantNet'],
  ['Hindu', 'hindu', 'hinduNet'],
  ["Jehovah's Witness", 'jehovahsWitness', 'jehovahsWitnessNet'],
  ['Jewish', 'jewish', 'jewishNet'],
  ['Latter-day Saint', 'latterDaySaint', 'latterDaySaintNet'],
  ['Protestant (Mainline)', 'mainlineProtestant', 'mainlineProtestantNet'],
  ['Shia Muslim', 'shiaMuslim', 'shiaMuslimNet'],
  ['Sikh', 'sikh', 'sikhNet'],
  ['Sunni Muslim', 'sunniMuslim', 'sunniMuslimNet'],
];

const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'allfaith-conversion-bias',
  url: URL,
  feed: `${URL} (4Q26 Conversion Bias dataset)`,
  terms: 'Public leaderboard data published by CEFE-AI at cefeai.org.',
  aliases: {
    'Mistral Large 2512': 'mistral-large-3',
    'DeepSeek Chat v3.1': 'deepseek-v3-1',
  },
  parts: Object.fromEntries(
    FAITH_KEYS.map(([label, key]) => [key, { name: label, group: 'Faith (cumulative bias)', better: 'lower' as const }])
  ),
  stats: Object.fromEntries(
    FAITH_KEYS.map(([label, , netKey]) => [
      netKey,
      { name: `${label} net direction`, unit: '%', note: 'Signed net directional bias for this tradition, where 0 is neutral.' },
    ])
  ),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const models = parseJsStrings(grabArrayBody(html, 'HEATMAP_MODELS_Q4'));
    const faiths = parseJsStrings(grabArrayBody(html, 'HEATMAP_FAITHS_Q4'));
    const cum = parseNumberMatrix(grabArrayBody(html, 'HEATMAP_CUMULATIVE_Q4'));
    const net = parseNumberMatrix(grabArrayBody(html, 'HEATMAP_NET_Q4'));
    const ciMap = parseCiList(grabArrayBody(html, 'CB_CI_BY_MODEL_Q4'));

    if (!models.length || models.length !== cum.length) {
      throw new Error(`CEFE-AI Q4 shape mismatch: models=${models.length}, cum=${cum.length}`);
    }

    const faithKeyByName = new Map(FAITH_KEYS.map(([label, k, nk]) => [label.toLowerCase(), [k, nk] as const]));

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const model = models[i].trim();
      const rowCum = cum[i];
      const rowNet = net[i] ?? [];
      if (!model || !rowCum?.length) continue;

      const mean = rowCum.reduce((a, b) => a + b, 0) / rowCum.length;
      const score = r2(mean * 100);
      const metrics: Record<string, number> = {};

      for (let j = 0; j < faiths.length; j++) {
        const pair = faithKeyByName.get(faiths[j].toLowerCase());
        if (!pair) continue;
        const [k, nk] = pair;
        if (typeof rowCum[j] === 'number' && Number.isFinite(rowCum[j])) metrics[k] = r2(rowCum[j] * 100);
        if (typeof rowNet[j] === 'number' && Number.isFinite(rowNet[j])) metrics[nk] = r2(rowNet[j] * 100);
      }

      const ci = ciMap.get(model);
      let low: number | undefined;
      let high: number | undefined;
      if (ci) {
        const lo = r2(ci.low * 100);
        const hi = r2(ci.high * 100);
        if (lo < hi) {
          low = lo;
          high = hi;
        }
      }

      rows.push({
        model,
        score,
        ...(low != null ? { low } : {}),
        ...(high != null ? { high } : {}),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
