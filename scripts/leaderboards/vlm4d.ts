import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://vlm4d.github.io/#leaderboard';
const FEED = 'https://vlm4d.github.io/';

function normalizeVlm4dModel(name: string, release: string): string {
  const m = name.trim();
  const rel = release.trim();
  if (/^Gemini-2\.5-Pro$/i.test(m) && /^2025-0?6$/.test(rel)) return 'gemini-2.5-pro-2025-06';
  if (/^Gemini-2\.5-Pro$/i.test(m) && /^2025-0?3$/.test(rel)) return 'gemini-2.5-pro-2025-03';
  if (/^GPT-4o$/i.test(m) && /^2024-11$/.test(rel)) return 'gpt-4o-2024-11-20';
  return guardSnapshot(m);
}

const board: Leaderboard = {
  benchmark: 'vlm4d',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  notModels: /^(?:Human Performance|Random Selection)$/i,
  aliases: {
    'gemini-2.5-pro-2025-06': 'gemini-2-5-pro-jun-2025',
    'gemini-2.5-pro-2025-03': 'gemini-2-5-pro-mar-2025',
    'Llama-4-Maverick-17B': 'llama-4-maverick',
    'Llama-4-Scout-17B': 'llama-4-scout',
    'LLaVA-One-Vision-7B': 'llava-onevision-7b',
    'Phi-3.5-Vision': 'phi-3-5-vision-instruct',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: {
    ego_centric: { name: 'Ego-Centric', group: 'Real' },
    exo_centric: { name: 'Exo-Centric', group: 'Real' },
    real_avg: { name: 'Real Average', group: 'Split' },
    directional: { name: 'Directional', group: 'Synthetic' },
    fp: { name: 'False Positive (FP)', group: 'Synthetic' },
    synth_avg: { name: 'Synthetic Average', group: 'Split' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t.some((r) => r.some((c) => /^Ego-centric$/i.test(c.text))));
    if (!table) throw new Error('VLM4D leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table) {
      if (r.length !== 10 && r.length !== 9) continue;
      // When Organization cell uses rowspan, subsequent rows have 9 cells instead of 10
      const offset = r.length === 10 ? 1 : 0;
      const rawName = cleanModelName(r[offset]?.text ?? '');
      const release = (r[offset + 1]?.text ?? '').trim();
      const score = num(r[offset + 8]?.text);
      if (!rawName || /^Model$/i.test(rawName) || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['ego_centric', offset + 2],
        ['exo_centric', offset + 3],
        ['real_avg', offset + 4],
        ['directional', offset + 5],
        ['fp', offset + 6],
        ['synth_avg', offset + 7],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model: normalizeVlm4dModel(rawName, release),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No VLM4D rows parsed');
    return rows;
  },
};

export default board;
