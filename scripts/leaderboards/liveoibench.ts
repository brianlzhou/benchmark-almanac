import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09595';

// Exact checkpoints explicitly listed in Tables 10 and 11 (Appendix).
// DeepSeek-V3 is listed only as "DeepSeek-V3" in Table 10 and stays guarded.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-5': { model: 'GPT-5', setting: 'medium' },
  'Grok-4-Fast-Reasoning': { model: 'Grok 4 Fast', setting: 'reasoning' },
  'Grok-4-Fast': { model: 'Grok 4 Fast', setting: 'reasoning' },
  'Gemini-2.5-Pro': { model: 'gemini-2.5-pro-exp-03-25' },
  'GPT-O3-Mini-High': { model: 'o3-mini', setting: 'high' },
  'GPT-o3-Mini-High': { model: 'o3-mini', setting: 'high' },
  'Gemini-2.5-Flash': { model: 'gemini-2.5-flash-preview-04-17' },
  'Claude-Sonnet-4.5': { model: 'Claude Sonnet 4.5', setting: 'thinking' },
  'GPT-4.1': { model: 'GPT-4.1' },
  'GPT-OSS-120B-High': { model: 'gpt-oss-120b', setting: 'high' },
  'GPT-OSS-20B-High': { model: 'gpt-oss-20b', setting: 'high' },
  'GPT-OSS-120B': { model: 'gpt-oss-120b', setting: 'medium' },
  'GPT-OSS-20B': { model: 'gpt-oss-20b', setting: 'medium' },
  'Seed-OSS': { model: 'Seed-OSS-36B-Instruct' },
  'Qwen3-32B': { model: 'Qwen3-32B', setting: 'thinking' },
  'Qwen3-32B-Non-Thinking': { model: 'Qwen3-32B', setting: 'non-thinking' },
  'DeepSeek-R1': { model: 'DeepSeek-R1-0120' },
  'Qwen3-14B': { model: 'Qwen3-14B', setting: 'thinking' },
  'QWQ-32B': { model: 'QwQ-32B' },
  'Qwen3-30B': { model: 'Qwen3-30B-A3B', setting: 'thinking' },
  'Qwen3-30B-Non-Thinking': { model: 'Qwen3-30B-A3B', setting: 'non-thinking' },
  'Qwen3-8B': { model: 'Qwen3-8B', setting: 'thinking' },
  'Qwen3-8B-Non-Thinking': { model: 'Qwen3-8B', setting: 'non-thinking' },
  'Qwen3-4B': { model: 'Qwen3-4B', setting: 'thinking' },
  'Qwen3-4B-Non-Thinking': { model: 'Qwen3-4B', setting: 'non-thinking' },
  'Qwen2.5-72B': { model: 'Qwen2.5-72B-Instruct' },
  'CODESTRAL-22B-V0.1': { model: 'Codestral-22B-v0.1' },
};

export default {
  benchmark: 'liveoibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LiveOIBench (arXiv:${ARXIV}) HTML Tables 2 and 12, licensed under CC BY-NC-SA 4.0.`,
  aliases: {
    'gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'DeepSeek-R1-0120': 'deepseek-r1',
    'Mistral-Large-Instruct-2411': 'mistral-large-2-nov-2024',
    'Mistral-Small-3.1-24B-2503': 'mistral-small-3-1',
  },
  headline: 'Overall task Pass Rate (%) across all 72 Informatics Olympiad contests from Table 12 (plus Seed-OSS from Table 2), with Easy, Medium, and Hard pass rates in parts and Relative Score, Human Percentile, Medal rates, and Codeforces Elo in stats.',
  parts: {
    easy: { name: 'Easy Pass Rate', group: 'Difficulty' },
    medium: { name: 'Medium Pass Rate', group: 'Difficulty' },
    hard: { name: 'Hard Pass Rate', group: 'Difficulty' },
  },
  stats: {
    relativeScore: { name: 'Relative Score', unit: '%', better: 'higher' },
    humanPercentile: { name: 'Human Percentile', unit: '%', better: 'higher' },
    goldRate: { name: 'Gold Medal Rate', unit: '%', better: 'higher' },
    silverRate: { name: 'Silver Medal Rate', unit: '%', better: 'higher' },
    bronzeRate: { name: 'Bronze Medal Rate', unit: '%', better: 'higher' },
    medalRate: { name: 'Total Medal Rate', unit: '%', better: 'higher' },
    cfRating: { name: 'Codeforces Rating', unit: 'elo', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t12 = tables.find((x) => /Table 12\b/i.test(x.caption) && /Main results of all models/i.test(x.caption));
    if (!t12) throw new Error('liveoibench: Table 12 not found');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();

    // Table 12 columns:
    // [0:Model, 1:Gold, 2:Silver, 3:Bronze, 4:Total, 5:RelScore,
    //  6:HP All, 7:D1, 8:D2, 9:D3, 10:D4,
    //  11:Pass All, 12:Easy, 13:Med, 14:Hard,
    //  15:CF All, 16:D1, 17:D2, 18:D3, 19:D4]
    for (const r of t12.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Proprietary|Open-weight/i.test(raw)) continue;
      const passAll = firstNum(r[11]);
      if (passAll === undefined) continue;

      const mapped = MODEL_MAP[raw] ?? { model: raw };
      const model = guardSnapshot(mapped.model);
      const metrics: Record<string, number> = {};
      const colPairs: [string, number, number][] = [
        ['goldRate', 1, 2],
        ['silverRate', 2, 2],
        ['bronzeRate', 3, 2],
        ['medalRate', 4, 2],
        ['relativeScore', 5, 2],
        ['humanPercentile', 6, 2],
        ['easy', 12, 2],
        ['medium', 13, 2],
        ['hard', 14, 2],
        ['cfRating', 15, 0],
      ];
      for (const [k, idx, dp] of colPairs) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, dp);
      }
      seen.add(model.toLowerCase());
      rows.push({
        model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: round(passAll, 2),
        metrics,
      });
    }

    // Table 2 includes Seed-OSS which is omitted from Table 12.
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Main results of best-performing/i.test(x.caption));
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!/^Seed-OSS$/i.test(raw)) continue;
        const mapped = MODEL_MAP['Seed-OSS'];
        const model = guardSnapshot(mapped.model);
        if (seen.has(model.toLowerCase())) continue;
        const passAll = firstNum(r[5]);
        if (passAll === undefined) continue;
        const metrics: Record<string, number> = {};
        const gold = firstNum(r[1]);
        const medals = firstNum(r[2]);
        const rel = firstNum(r[3]);
        const hp = firstNum(r[4]);
        const elo = firstNum(r[6]);
        if (gold !== undefined) metrics.goldRate = round(gold, 2);
        if (medals !== undefined) metrics.medalRate = round(medals, 2);
        if (rel !== undefined) metrics.relativeScore = round(rel, 2);
        if (hp !== undefined) metrics.humanPercentile = round(hp, 2);
        if (elo !== undefined) metrics.cfRating = round(elo, 0);
        rows.push({ model, score: round(passAll, 2), metrics });
      }
    }

    if (rows.length < 30) throw new Error(`liveoibench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
