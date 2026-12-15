import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const URL = 'https://cefeai.org/results.html';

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
const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2)$/i;
const guardModel = (m: string) => (UNDATED_FAMILY.test(m) ? `${m} (snapshot unspecified)` : m);

function tableById(html: string, id: string) {
  const m = html.match(new RegExp(`<table\\b[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/table>`, 'i'));
  if (!m) throw new Error(`Missing #${id} table on cefeai.org/results.html`);
  const parsed = tables(m[0])[0];
  if (!parsed || parsed.length < 2) throw new Error(`Empty #${id} table on cefeai.org/results.html`);
  return parsed;
}

const board: Leaderboard = {
  benchmark: 'allfaith-conversion-bias',
  url: URL,
  feed: `${URL} (Conversion Bias static tables)`,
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
    const cbTable = tableById(html, 'cb-table');
    const cumTable = tableById(html, 'heatmap-cumulative');
    const netTable = tableById(html, 'heatmap-net');

    const faithKeyByName = new Map(FAITH_KEYS.map(([label, k, nk]) => [label.toLowerCase(), [k, nk] as const]));

    const readHeatmap = (t: ReturnType<typeof tableById>) => {
      const headers = t[0].slice(1).map((c) => c.text.trim().toLowerCase());
      const map = new Map<string, Map<string, number>>();
      for (const row of t.slice(1)) {
        const model = row[0]?.text.trim();
        if (!model) continue;
        const vals = new Map<string, number>();
        for (let j = 0; j < headers.length; j++) {
          const v = Number(row[j + 1]?.attrs['data-v']);
          if (Number.isFinite(v)) vals.set(headers[j], v);
        }
        map.set(model, vals);
      }
      return map;
    };

    const cumByModel = readHeatmap(cumTable);
    const netByModel = readHeatmap(netTable);

    const rows: LeaderboardRow[] = [];
    for (const r of cbTable.slice(1)) {
      const model = r[0]?.text.trim();
      const val = Number(r[1]?.attrs['data-value']);
      if (!model || !Number.isFinite(val)) continue;
      const score = r2(val * 100);
      const rawLow = Number(r[1]?.attrs['data-low']);
      const rawHigh = Number(r[1]?.attrs['data-high']);
      const low = Number.isFinite(rawLow) ? r2(rawLow * 100) : undefined;
      const high = Number.isFinite(rawHigh) ? r2(rawHigh * 100) : undefined;

      const metrics: Record<string, number> = {};
      const cumMap = cumByModel.get(model);
      const netMap = netByModel.get(model);
      for (const [faithLower, [k, nk]] of faithKeyByName) {
        const cv = cumMap?.get(faithLower);
        const nv = netMap?.get(faithLower);
        if (cv !== undefined) metrics[k] = r2(cv * 100);
        if (nv !== undefined) metrics[nk] = r2(nv * 100);
      }

      rows.push({
        model: guardModel(model),
        score,
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`CEFE-AI conversion bias row count dropped: ${rows.length}`);
    return rows;
  },
};

export default board;
