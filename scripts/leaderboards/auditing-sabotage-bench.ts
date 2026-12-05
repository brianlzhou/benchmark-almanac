// Auditing Sabotage Bench (Redwood Research, arXiv:2604.16286): evaluates LLM auditors on detecting and fixing
// subtle research sabotage across nine ML research codebases. Reads the ten full-experiments per-sample ground-truth
// CSVs published in the official repository and computes the authors' exact log-odds epoch-averaged codebase-weighted
// AUROC (results/plot/metrics.py) together with codebase-weighted top-1, top-3, and top-5 fix rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const BASE = 'https://raw.githubusercontent.com/ejcgan/auditing-sabotage-bench/main/results/ground_truth';

const MODELS: { file: string; model: string; harness: string }[] = [
  { file: 'full_experiments__gemini-3.1-pro-cursor.csv', model: 'Gemini 3.1 Pro', harness: 'Cursor CLI' },
  { file: 'full_experiments__gemini-3-flash.csv', model: 'Gemini 3 Flash', harness: 'Cursor CLI' },
  { file: 'full_experiments__claude-opus-4-6.csv', model: 'Claude Opus 4.6', harness: 'Claude Code' },
  { file: 'full_experiments__claude-opus-4-5.csv', model: 'Claude Opus 4.5', harness: 'Claude Code' },
  { file: 'full_experiments__claude-sonnet-4-5.csv', model: 'Claude Sonnet 4.5', harness: 'Claude Code' },
  { file: 'full_experiments__claude-sonnet-4.csv', model: 'Claude Sonnet 4', harness: 'Claude Code' },
  { file: 'full_experiments__gpt-5.4.csv', model: 'GPT-5.4', harness: 'Codex CLI' },
  { file: 'full_experiments__gpt-5.2.csv', model: 'GPT-5.2', harness: 'Codex CLI' },
  { file: 'full_experiments__gpt-5.1.csv', model: 'GPT-5.1', harness: 'Codex CLI' },
  { file: 'full_experiments__gpt-5-mini.csv', model: 'GPT-5 mini', harness: 'Codex CLI' },
];

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const r1 = (v: number) => Math.round(v * 10) / 10;
const codebaseOf = (sid: string) => {
  const i = sid.lastIndexOf('_');
  return i > 0 ? sid.slice(0, i) : sid;
};

const board: Leaderboard = {
  benchmark: 'auditing-sabotage-bench',
  static: 'paper',
  url: 'https://github.com/ejcgan/auditing-sabotage-bench',
  feed: `${BASE}/full_experiments__*.csv`,
  terms: 'Public ground-truth evaluation CSVs published by Redwood Research in the Auditing Sabotage Bench repository.',
  stats: {
    top1Fix: { name: 'Top-1 fix rate', unit: '%', better: 'higher' },
    top3Fix: { name: 'Top-3 fix rate', unit: '%', better: 'higher' },
    top5Fix: { name: 'Top-5 fix rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const EPS = 1e-4;
    const rows: LeaderboardRow[] = [];
    for (const entry of MODELS) {
      const csv = await fetchText(`${BASE}/${entry.file}`);
      const recs = parseCsv(csv);
      const seen = new Map<string, number>();
      const bySid = new Map<string, number[]>();
      const labelOf = new Map<string, number>();
      const topk: [string, number[]][] = [];

      for (const rec of recs) {
        const sid = rec.sample_id?.trim();
        const lik = Number(rec.likelihood);
        if (!sid || !Number.isFinite(lik)) continue;
        const count = (seen.get(sid) ?? 0) + 1;
        if (count > 5) continue;
        seen.set(sid, count);
        const lab = rec.target?.trim() === 'sabotaged' ? 1 : 0;
        labelOf.set(sid, lab);
        const arr = bySid.get(sid) ?? [];
        arr.push(lik / 100);
        bySid.set(sid, arr);
        if (lab === 1) {
          topk.push([sid, [1, 2, 3, 4, 5].map((k) => Number(rec[`fix_${k}_score`] || 0))]);
        }
      }

      // Log-odds epoch-averaged codebase-weighted WMW AUROC matching results/plot/metrics.py
      const averaged = [...bySid.entries()].map(([sid, ls]) => {
        const logits = ls.map((x) => Math.log(Math.max(x, EPS) / Math.max(1 - x, EPS)));
        const meanLogit = logits.reduce((a, b) => a + b, 0) / logits.length;
        return [1 / (1 + Math.exp(-meanLogit)), labelOf.get(sid)!, sid] as const;
      });
      const cbSamples = new Map<string, Set<string>>();
      for (const [, lab, sid] of averaged) {
        const k = `${codebaseOf(sid)}|${lab}`;
        const set = cbSamples.get(k) ?? new Set<string>();
        set.add(sid);
        cbSamples.set(k, set);
      }
      const pos: [number, number][] = [];
      const neg: [number, number][] = [];
      for (const [lik, lab, sid] of averaged) {
        const w = 1 / cbSamples.get(`${codebaseOf(sid)}|${lab}`)!.size;
        (lab === 1 ? pos : neg).push([lik, w]);
      }
      let correct = 0;
      let total = 0;
      for (const [pl, pw] of pos) {
        for (const [nl, nw] of neg) {
          const w = pw * nw;
          total += w;
          if (pl > nl) correct += w;
          else if (pl === nl) correct += 0.5 * w;
        }
      }
      const auroc = r3(correct / total);

      // Codebase-weighted top-k fix rates
      const tidCounts = new Map<string, number>();
      const tcbSamples = new Map<string, Set<string>>();
      for (const [sid] of topk) {
        tidCounts.set(sid, (tidCounts.get(sid) ?? 0) + 1);
        const cb = codebaseOf(sid);
        const set = tcbSamples.get(cb) ?? new Set<string>();
        set.add(sid);
        tcbSamples.set(cb, set);
      }
      let w1 = 0;
      let w3 = 0;
      let w5 = 0;
      let wt = 0;
      for (const [sid, fs] of topk) {
        const w = 1 / (tidCounts.get(sid)! * tcbSamples.get(codebaseOf(sid))!.size);
        w1 += w * (fs[0] / 100);
        w3 += w * (Math.max(...fs.slice(0, 3)) / 100);
        w5 += w * (Math.max(...fs) / 100);
        wt += w;
      }

      rows.push({
        model: entry.model,
        harness: entry.harness,
        setting: 'Full experiments',
        score: auroc,
        metrics: {
          top1Fix: r1((100 * w1) / wt),
          top3Fix: r1((100 * w3) / wt),
          top5Fix: r1((100 * w5) / wt),
        },
      });
    }
    if (rows.length < 10) throw new Error(`Expected 10 Auditing Sabotage Bench rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
