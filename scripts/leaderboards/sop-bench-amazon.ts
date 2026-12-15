import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

import { parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

const topics: Record<string, string> = {
  aircraft: 'Aircraft Inspection',
  content: 'Content Flagging',
  service: 'Customer Service',
  goods: 'Dangerous Goods',
  email: 'Email Intent',
  business: 'Know Your Business',
  intake: 'Patient Intake',
  referralEasy: 'Referral Abuse Detection Easy',
  referralHard: 'Referral Abuse Detection Hard',
  traffic: 'Traffic Spoofing Detection',
  annotation: 'Video Annotation',
  classification: 'Video Classification',
  warehouse: 'Warehouse Package Inspection',
};

const ARXIV = '2506.08119';
const pct = (v: number) => Math.round(v * 1000) / 10;

function cleanModel(raw: string): string {
  const s = raw.replace(/\s*\(\d+\)\s*$/, '').replace(/\s+/g, ' ').trim();
  if (/^Deepseek R1$/i.test(s)) return 'DeepSeek R1 (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'sop-bench-amazon',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 6–19 of arXiv:2506.08119 (Amazon SOP-Bench, 2025).',
  headline: 'Average Task Success Rate (TSR, %) across all industrial SOPs under ReAct and Function Calling agents from Table 6 of arXiv:2506.08119.',
  parts: Object.fromEntries(Object.entries(topics).map(([key, name]) =>
    [key, { name, group: 'SOP', unit: '%', better: 'higher' as const }])),
  stats: Object.fromEntries(Object.entries(topics).map(([key, name]) =>
    [key + 'Seconds', { name: name + ' execution time', unit: 'seconds', better: 'lower' as const }])),
  aliases: {
    'Claude 4 Opus': 'claude-opus-4',
    'Claude 4.1 Opus': 'claude-opus-4-1',
    'Claude 4 Sonnet': 'claude-sonnet-4',
    'Claude 4.5 Opus': 'claude-opus-4-5',
    'Claude 3.5 v2 Sonnet': 'claude-3-5-sonnet-october-2024',
    'Claude 4.5 Sonnet': 'claude-sonnet-4-5',
    'Llama 3.3 70B': 'llama-3-3-70b-instruct',
    'Claude 4.5 Haiku': 'claude-haiku-4-5',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'GPT OSS 120B': 'gpt-oss-120b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => /ReAct Agent/i.test(g[0]?.[0] ?? '') && /FC Agent/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('sop-bench-amazon: Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const m1 = cleanModel(r[0] ?? '');
      const s1 = num(r[1]);
      if (m1 && s1 !== undefined) rows.push({ model: m1, setting: 'ReAct Agent', score: pct(s1) });
      const m2 = cleanModel(r[2] ?? '');
      const s2 = num(r[3]);
      if (m2 && s2 !== undefined) rows.push({ model: m2, setting: 'Function Calling Agent', score: pct(s2) });
    }
    if (rows.length < 18) throw new Error(`sop-bench-amazon: expected >=18 rows, got ${rows.length}`);
    // Appendix B reports each SOP separately. There is no pooled latency.
    const appendix = parseLtxTables(html);
    for (const [key, topic] of Object.entries(topics)) {
      const matches = appendix.filter(({ caption }) => caption.endsWith('Results for ' + topic + ' SOP'));
      if (matches.length !== 1 || matches[0].rows[0].join('|') !== 'LLM Model|Agent|TSR|Exec Time (s)')
        throw new Error('sop-bench-amazon: check table for ' + topic);
      for (const [label, agent, rate, seconds] of matches[0].rows.slice(1)) {
        const match = rows.filter((r) => r.model === cleanModel(label) && r.setting === agent + ' Agent');
        if (match.length !== 1) throw new Error('sop-bench-amazon: unknown model or agent in ' + topic);
        const metrics = match[0].metrics ??= {};
        if (key in metrics || key + 'Seconds' in metrics ||
            ![rate, seconds].every((v) => v === 'N/A' || /^\d+\.\d+$/.test(v)))
          throw new Error('sop-bench-amazon: invalid result in ' + topic);
        if (rate !== 'N/A') metrics[key] = pct(Number(rate));
        if (seconds !== 'N/A') metrics[key + 'Seconds'] = Number(seconds);
      }
    }
    return rows;
  },
} satisfies Leaderboard;
