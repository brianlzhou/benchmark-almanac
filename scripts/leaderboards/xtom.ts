import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';
import { pdfText } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.805.pdf';

// Exact snapshots from Section 4.1 and Appendix C.1 of the XToM ACL 2026 paper.
function normalizeModel(raw: string): { model: string; setting: 'Zero-shot' | 'CoT' } {
  const isCoT = /\(CoT\)\s*$/i.test(raw);
  let name = raw.replace(/\s*\(CoT\)\s*$/i, '').replace(/instrcut/gi, 'instruct').trim();
  const map: Record<string, string> = {
    'GPT-3.5-turbo-0125': 'gpt-3.5-turbo-0125',
    'GPT-4o-11-20': 'GPT-4o (Nov 2024)',
    'Qwen-2.5-7b-instruct': 'Qwen2.5-7B-Instruct',
    'Qwen-2.5-72b-instruct': 'Qwen2.5-72B-Instruct',
    'Qwen-3-235b-a22b': 'Qwen3-235B-A22B',
    'Llama-3.1-8b-instruct': 'Llama-3.1-8B-Instruct',
    'Llama-3.3-70b-instruct': 'Llama-3.3-70B-Instruct',
    'Mistral-7b-instruct-v0.3': 'Mistral-7B-Instruct-v0.3',
    'Mixtral-8x22b-instruct-v0.1': 'Mixtral-8x22B-Instruct-v0.1',
  };
  name = map[name] ?? guardSnapshot(name);
  return { model: name, setting: isCoT ? 'CoT' : 'Zero-shot' };
}

const LANGS = ['en', 'zh', 'de', 'fr', 'ja'] as const;

function parsePartition(section: string, colIdx: number, expectedCols: number): Map<string, number[]> {
  const map = new Map<string, number[]>();
  const re = new RegExp(`^\\s*([A-Za-z][A-Za-z0-9.\\-\\s()]+?)\\s{2,}((?:\\d+\\.\\d+\\s+){${expectedCols - 1}}\\d+\\.\\d+)\\s*$`);
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(re);
    if (!m) continue;
    const raw = cleanCell(m[1]);
    if (!raw || /^(?:Model|Language|EN|ZH|DE|FR|JA)$/i.test(raw)) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== expectedCols) continue;
    const { model, setting } = normalizeModel(raw);
    const key = `${model}\t${setting}`;
    const arr = map.get(key) ?? [];
    arr.push(nums[colIdx]);
    map.set(key, arr);
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'xtom',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.805/',
  feed: FEED,
  terms: 'Tables 8, 9, and 10 from the XToM ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Theory-of-Mind belief accuracy across all three XToM partitions (XFANToM, XToMi, and XNegotiationToM) and all five languages (EN, ZH, DE, FR, JA).',
  parts: {
    xfantom: { name: 'XFANToM', group: 'Partition', unit: '%' },
    xtomi: { name: 'XToMi', group: 'Partition', unit: '%' },
    xnegotiationtom: { name: 'XNegotiationToM', group: 'Partition', unit: '%' },
    en: { name: 'English', group: 'Language', unit: '%' },
    zh: { name: 'Chinese', group: 'Language', unit: '%' },
    de: { name: 'German', group: 'Language', unit: '%' },
    fr: { name: 'French', group: 'Language', unit: '%' },
    ja: { name: 'Japanese', group: 'Language', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec8 = sliceBetween(text, /Choice \(%\)\s+First-Order \(%\)\s+Second-Order \(%\)/, /Table 8:\s*Results of models for XFANToM/, 20000);
    const sec9 = sliceBetween(text, /Table 8:\s*Results of models for XFANToM/, /Table 9:\s*Results of models for XToMi/, 20000);
    const sec10 = sliceBetween(text, /Table 9:\s*Results of models for XToMi/, /Table 10:\s*Results of models for XNegotiationToM/, 20000);

    const xf = parsePartition(sec8, 0, 6);
    const xt = parsePartition(sec9, 2, 4);
    const xn = parsePartition(sec10, 0, 4);

    const rows: LeaderboardRow[] = [];
    for (const [key, xfVals] of xf) {
      const xtVals = xt.get(key);
      const xnVals = xn.get(key);
      if (xfVals.length !== 5 || xtVals?.length !== 5 || xnVals?.length !== 5) {
        throw new Error(`XToM incomplete language count for ${key}: ${xfVals.length}/${xtVals?.length}/${xnVals?.length}`);
      }
      const [model, setting] = key.split('\t');
      const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
      const xfMean = avg(xfVals);
      const xtMean = avg(xtVals);
      const xnMean = avg(xnVals);
      const metrics: Record<string, number> = {
        xfantom: round(xfMean, 2),
        xtomi: round(xtMean, 2),
        xnegotiationtom: round(xnMean, 2),
      };
      for (let i = 0; i < LANGS.length; i++) {
        metrics[LANGS[i]] = round((xfVals[i] + xtVals[i] + xnVals[i]) / 3, 2);
      }
      rows.push({
        model,
        setting,
        score: round((xfMean + xtMean + xnMean) / 3, 2),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`XToM parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
