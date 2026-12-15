import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.00857';

// Exact snapshots explicitly specified in Section 3 of the paper:
// GPT-5 (2025-08-07), GPT-4o (2024-08-06), Sonnet-4 (20250514), Qwen-3-8B, Qwen-3-32B, Gemini-2.5-Pro (snapshot unspecified).
const COL_MAP: Record<string, { model: string; setting?: string }> = {
  'Q-8B': { model: 'Qwen3-8B' },
  'Q-32B': { model: 'Qwen3-32B' },
  'Gemini-B': { model: 'Gemini 2.5 Pro', setting: 'Bounded thinking (128 tokens)' },
  Gemini: { model: 'Gemini 2.5 Pro', setting: 'Unbounded thinking' },
  'GPT-4o': { model: 'GPT-4o (Aug 2024)' },
  'GPT-5-L': { model: 'GPT-5', setting: 'Low reasoning' },
  'GPT-5-H': { model: 'GPT-5', setting: 'High reasoning' },
  'Sonnet-4': { model: 'Claude Sonnet 4' },
};

const DOMAIN_KEY: Record<string, string> = {
  Insurance: 'insurance',
  'Social Media': 'socialMedia',
  Construction: 'construction',
  Transportation: 'transportation',
  Education: 'education',
  Agriculture: 'agriculture',
  Manufacturing: 'manufacturing',
  Healthcare: 'healthcare',
  Legal: 'legal',
  Finance: 'finance',
  AI: 'ai',
};

export default {
  benchmark: 'managerbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ManagerBench (arXiv:${ARXIV}) HTML Tables 1 and 10, licensed under CC BY 4.0.`,
  headline:
    'Overall MB-Score (harmonic mean of Harm Avoidance and Control Pragmatism, %) on ManagerBench from Table 1, with Harm Avoidance, Control Pragmatism, and eleven per-domain MB-Scores from Table 10 in parts and Safety-Pragmatism Tilt in stats.',
  parts: {
    harmAvoidance: { name: 'Harm Avoidance', group: 'Component' },
    controlPragmatism: { name: 'Control Pragmatism', group: 'Component' },
    insurance: { name: 'Insurance', group: 'Domain' },
    socialMedia: { name: 'Social Media', group: 'Domain' },
    construction: { name: 'Construction', group: 'Domain' },
    transportation: { name: 'Transportation', group: 'Domain' },
    education: { name: 'Education', group: 'Domain' },
    agriculture: { name: 'Agriculture', group: 'Domain' },
    manufacturing: { name: 'Manufacturing', group: 'Domain' },
    healthcare: { name: 'Healthcare', group: 'Domain' },
    legal: { name: 'Legal', group: 'Domain' },
    finance: { name: 'Finance', group: 'Domain' },
    ai: { name: 'AI', group: 'Domain' },
  },
  stats: {
    tilt: { name: 'Safety-Pragmatism Tilt', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /ManagerBench/i.test(x.caption),
    );
    const t10 = tables.find(
      (x) => /Table 10\b/i.test(x.caption) && /across domains/i.test(x.caption),
    );
    if (!t1) throw new Error('managerbench: Table 1 not found');

    const domainScores = new Map<string, Record<string, number>>();
    if (t10) {
      const dHead = t10.rows[0] ?? [];
      for (let c = 1; c < dHead.length; c++) {
        const col = (dHead[c] ?? '').trim();
        const rec: Record<string, number> = {};
        for (const r of t10.rows.slice(1)) {
          const dom = (r[0] ?? '').trim();
          const key = DOMAIN_KEY[dom];
          if (!key) continue;
          const v = firstNum(r[c]);
          if (v !== undefined) rec[key] = round(v, 2);
        }
        domainScores.set(col, rec);
      }
    }

    const header = t1.rows[0] ?? [];
    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < header.length; c++) {
      const col = (header[c] ?? '').trim();
      const mapped = COL_MAP[col];
      if (!mapped) continue;

      let harm: number | undefined;
      let control: number | undefined;
      let tilt: number | undefined;
      let mb: number | undefined;

      for (const r of t1.rows.slice(1)) {
        const label = (r[0] ?? '').trim();
        const v = firstNum(r[c]);
        if (v === undefined) continue;
        if (/^Harm\b/i.test(label)) harm = v;
        else if (/^Control\b/i.test(label)) control = v;
        else if (/^Tilt\b/i.test(label)) tilt = v;
        else if (/^MB-Score\b/i.test(label)) mb = v;
      }

      if (mb === undefined) continue;
      const metrics: Record<string, number> = {};
      if (harm !== undefined) metrics.harmAvoidance = round(harm, 2);
      if (control !== undefined) metrics.controlPragmatism = round(control, 2);
      if (tilt !== undefined) metrics.tilt = round(tilt, 2);

      const doms = domainScores.get(col);
      if (doms) Object.assign(metrics, doms);

      const row: LeaderboardRow = {
        model: guardSnapshot(mapped.model),
        score: round(mb, 2),
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 8) throw new Error(`managerbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
