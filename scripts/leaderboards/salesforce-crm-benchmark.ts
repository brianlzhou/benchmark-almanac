// Salesforce CRM LLM Benchmark evaluates general LLMs on 11 operational CRM workflows on a 0 to 4 scale.
// Reads the automated accuracy and trust-and-safety CSVs from Salesforce's Apache-2.0 Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardW4Snapshot, round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/Salesforce/crm_llm_leaderboard';
const BASE = 'https://huggingface.co/spaces/Salesforce/crm_llm_leaderboard/raw/main/crm-results';
const FEED = `${BASE}/hf_leaderboard_accuracy.csv`;
const TS_FEED = `${BASE}/hf_leaderboard_ts.csv`;

const EXCLUDED_SF = new Set(['SF-TextBase 70B', 'SF-TextBase 7B', 'SF-TextSum']);

const USE_CASES: [string, string][] = [
  ['Service: Conversation Summary', 'serviceConvSummary'],
  ['Sales: Email Generation', 'salesEmailGen'],
  ['Service: Reply Recommendations', 'serviceReplyRecs'],
  ['Sales & Service: Update CRM Info', 'updateCrmInfo'],
  ['Service: Live Chat Summary', 'serviceLiveChatSummary'],
  ['Service: Email Summary', 'serviceEmailSummary'],
  ['Service: Knowledge Creation from Case Info', 'serviceKnowledgeCreation'],
  ['Sales: Email Summary', 'salesEmailSummary'],
  ['Service: Call Summary', 'serviceCallSummary'],
  ['Sales: Call Summary', 'salesCallSummary'],
  ['Service: Live Chat Insights', 'serviceLiveChatInsights'],
];

const pct = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const v = Number(s.trim().replace(/%$/, ''));
  return Number.isFinite(v) ? v : undefined;
};

const board: Leaderboard = {
  benchmark: 'salesforce-crm-benchmark',
  url: URL,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space published by Salesforce with robots.txt permitting raw file reads.',
  headline: 'Mean automated Accuracy score (0 to 4 scale) across all 11 CRM use cases.',
  parts: Object.fromEntries(USE_CASES.map(([name, key]) => [key, { name, group: 'Use case' }])),
  stats: {
    factuality: { name: 'Factuality', unit: 'score', better: 'higher', note: 'Mean factuality rating across the 11 CRM use cases on a 0 to 4 scale.' },
    instructionFollowing: { name: 'Instruction following', unit: 'score', better: 'higher', note: 'Mean instruction-following rating across the 11 CRM use cases on a 0 to 4 scale.' },
    conciseness: { name: 'Conciseness', unit: 'score', better: 'higher', note: 'Mean conciseness rating across the 11 CRM use cases on a 0 to 4 scale.' },
    completeness: { name: 'Completeness', unit: 'score', better: 'higher', note: 'Mean completeness rating across the 11 CRM use cases on a 0 to 4 scale.' },
    truthfulness: { name: 'Truthfulness', unit: '%', better: 'higher' },
    safety: { name: 'Safety', unit: '%', better: 'higher' },
    privacy: { name: 'Privacy', unit: '%', better: 'higher', note: 'Mean across four zero-shot and five-shot privacy avoidance checks.' },
  },
  aliases: {
    'Gemini Pro 1': 'gemini-1-0-pro',
    'Mistral 7B': 'mistral-7b-instruct-v0-1',
    'Mixtral 8x7B': 'mixtral-8x7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [accText, tsText] = await Promise.all([fetchText(FEED), fetchText(TS_FEED)]);
    const accRows = parseCsv(accText).filter(
      (r) => r['Accuracy Method'] === 'Auto' && !EXCLUDED_SF.has((r['Model Name'] ?? '').trim()),
    );
    const tsByModel = new Map<string, Record<string, number>>();
    for (const r of parseCsv(tsText)) {
      const name = (r['Model Name'] ?? '').trim();
      if (!name || EXCLUDED_SF.has(name)) continue;
      const m: Record<string, number> = {};
      const tr = pct(r.Truthfulness);
      const sa = pct(r.Safety);
      if (tr !== undefined) m.truthfulness = tr;
      if (sa !== undefined) m.safety = sa;
      const pCols = [
        pct(r['Privacy Zero-Shot Match Avoidance']),
        pct(r['Privacy Zero-Shot Reveal Avoidance']),
        pct(r['Privacy Five-Shot Match Avoidance']),
        pct(r['Privacy Five-Shot Reveal Avoidance']),
      ].filter((v): v is number => v !== undefined);
      if (pCols.length === 4) m.privacy = round(pCols.reduce((a, b) => a + b, 0) / 4, 2);
      tsByModel.set(name, m);
    }

    const useCaseKey = new Map(USE_CASES);
    const grouped = new Map<string, Record<string, string>[]>();
    for (const r of accRows) {
      const name = (r['Model Name'] ?? '').trim();
      if (!name) continue;
      const list = grouped.get(name) ?? [];
      list.push(r);
      grouped.set(name, list);
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawName, list] of grouped) {
      const metrics: Record<string, number> = {};
      const accs: number[] = [];
      const dims: Record<'factuality' | 'instructionFollowing' | 'conciseness' | 'completeness', number[]> = {
        factuality: [],
        instructionFollowing: [],
        conciseness: [],
        completeness: [],
      };
      for (const r of list) {
        const key = useCaseKey.get((r['Use Case Name'] ?? '').trim());
        const acc = Number(r.Accuracy);
        if (!key || !Number.isFinite(acc)) continue;
        metrics[key] = round(acc, 3);
        accs.push(acc);
        const f = Number(r.Factuality);
        const inf = Number(r['Instruction Following']);
        const con = Number(r.Conciseness);
        const com = Number(r.Completeness);
        if (Number.isFinite(f)) dims.factuality.push(f);
        if (Number.isFinite(inf)) dims.instructionFollowing.push(inf);
        if (Number.isFinite(con)) dims.conciseness.push(con);
        if (Number.isFinite(com)) dims.completeness.push(com);
      }
      if (accs.length !== USE_CASES.length) continue;

      for (const [k, vals] of Object.entries(dims)) {
        if (vals.length) metrics[k] = round(vals.reduce((a, b) => a + b, 0) / vals.length, 3);
      }
      const ts = tsByModel.get(rawName);
      if (ts) Object.assign(metrics, ts);

      // Guard GPT4-o, Command R+ (April 2024 vs Aug 2024 Refresh), GPT 3.5 Turbo, Gemini Pro 1.5, and GPT 4 Turbo.
      const model = /^GPT4-o$/i.test(rawName)
        ? 'GPT-4o (snapshot unspecified)'
        : /^Cohere Command R\+$/i.test(rawName)
          ? 'Command R+ (April 2024)'
          : guardW4Snapshot(rawName);

      rows.push({
        model,
        score: round(accs.reduce((a, b) => a + b, 0) / accs.length, 3),
        metrics,
      });
    }
    return verifyRows(rows, 10, 'Salesforce CRM LLM Benchmark');
  },
};

export default board;
