// MIRAGE (Agriculture). MIRAGE-MMST leaderboard, Overall, and the supplementary MIRAGE-MMMT leaderboard, HTML lines 237 to 365 and 413 to 468.
// Use the Overall value from the single-turn leaderboard. The two task weights have already been applied.
// Attach the separate multi-turn results only when model names agree. Do not mix the two evaluation protocols.
// The group and date fields come from the MMST feed. The three judges are not repetitions of the test.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://mirage-benchmark.github.io/leaderboards/MMST_Standard.json";
const id = "mirage-agriculture";
const multiTurn = "https://mirage-benchmark.github.io/leaderboards/MMMT.json";

export function parsePaper(text: string, multiTurnText: string): LeaderboardRow[] {
  type Entry = Record<string, unknown>;
  function read(json: string): Entry[] {
    const data: unknown = JSON.parse(json);
    if (!Array.isArray(data) || data.some(r => typeof r?.model !== 'string') ||
        new Set(data.map(r => r.model)).size !== data.length) throw new Error('Invalid MIRAGE entries');
    return data;
  }
  function value(r: Entry, key: string, max = 100) {
    const n = r[key];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > max) throw new Error('Invalid MIRAGE metric ' + key);
    return n;
  }
  const multi = read(multiTurnText);
  const matching = new Map(multi.map(r => [r.model, r]));
  const rows: LeaderboardRow[] = read(text).map(r => {
    const model = String(r.model);
    if (typeof r.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) ||
        (r.group !== 'open' && r.group !== 'closed')) throw new Error('Unexpected MIRAGE model metadata');
    const score = value(r, 'overall');
    const identification = value(r, 'id_ws'), management = value(r, 'mg_ws');
    if (Math.abs(score - (identification + management) / 2) > 0.11) throw new Error('MMST Overall definition changed');
    const metrics: Record<string, number> = {
      identification, management, idAccuracy: value(r, 'id_acc_pct'), idReason: value(r, 'id_reason', 4),
      mgAccuracy: value(r, 'mg_acc', 4), mgRelevance: value(r, 'mg_rel', 4),
      mgCompleteness: value(r, 'mg_comp', 4), mgParsimony: value(r, 'mg_pars', 4),
    };
    const pair = matching.get(model === 'GPT 4o' ? 'GPT-4o' : model);
    if (pair) Object.assign(metrics, {
      zeroAcc: value(pair, 'zero_shot_acc'), zeroClarify: value(pair, 'zero_shot_clarify'), zeroRespond: value(pair, 'zero_shot_respond'),
      cotAcc: value(pair, 'cot_acc'), cotClarify: value(pair, 'cot_clarify'), cotRespond: value(pair, 'cot_respond'),
    });
    return { model, score, open: r.group === 'open', date: r.date, setting: 'MMST-Standard', metrics };
  });
  if (multi.length < 6 || rows.filter(r => r.metrics?.cotAcc !== undefined).length < 3) throw new Error('Missing multi-turn data');
  return checked(rows, 22);
}

export default {
  benchmark: id,
  url: "https://mirage-benchmark.github.io/#MIRAGE-MMST",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://neurips.cc/virtual/2025/poster/121750",
  headline: "MMST-Standard Overall averages the weighted identification and management scores. The authors report multi-turn decision accuracy separately for zero-shot and chain-of-thought prompts.",
  aliases: {"Llava V1.6 Mistral 7B HF": "llava-v1-6-mistral-7b", "Llama 4 Scout 17B 16E Inst": "llama-4-scout", "Qwen2.5-VL 3B Inst": "qwen2-5-vl-3b", "Qwen2.5-VL 7B Inst": "qwen2-5-vl-7b", "Qwen2.5-VL 32B Inst": "qwen2-5-vl-32b", "Qwen2.5-VL 72B Inst": "qwen2-5-vl-72b"},
  parts: {
    identification: { name: "Identification weighted score", unit: "%", better: "higher", group: "Single turn" },
    management: { name: "Management weighted score", unit: "%", better: "higher", group: "Single turn" },
    zeroAcc: { name: "Zero-shot decision accuracy", unit: "%", better: "higher", note: "Correct decisions between clarifying and responding.", group: "Multi-turn" },
    cotAcc: { name: "Chain-of-thought decision accuracy", unit: "%", better: "higher", note: "Correct decisions between clarifying and responding.", group: "Multi-turn" },
  },
  stats: {
    idAccuracy: { name: "Identification accuracy", unit: "%", better: "higher" },
    idReason: { name: "Identification reasoning", unit: "score", better: "higher", note: "Three judges rate this measure on a scale from 0 to 4." },
    mgAccuracy: { name: "Management accuracy", unit: "score", better: "higher", note: "Three judges rate this measure on a scale from 0 to 4." },
    mgRelevance: { name: "Management relevance", unit: "score", better: "higher", note: "Three judges rate this measure on a scale from 0 to 4." },
    mgCompleteness: { name: "Management completeness", unit: "score", better: "higher", note: "Three judges rate this measure on a scale from 0 to 4." },
    mgParsimony: { name: "Management parsimony", unit: "score", better: "higher", note: "Three judges rate this measure on a scale from 0 to 4." },
    zeroClarify: { name: "Zero-shot clarify relevance", unit: "%", better: "higher", note: "Goal relevance in multi-turn dialogues." },
    zeroRespond: { name: "Zero-shot respond relevance", unit: "%", better: "higher", note: "Goal relevance in multi-turn dialogues." },
    cotClarify: { name: "Chain-of-thought clarify relevance", unit: "%", better: "higher", note: "Goal relevance in multi-turn dialogues." },
    cotRespond: { name: "Chain-of-thought respond relevance", unit: "%", better: "higher", note: "Goal relevance in multi-turn dialogues." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed), await fetchText(multiTurn));
  },
} satisfies Leaderboard;
