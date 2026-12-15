// The source reports no overall score. The headline is the plain mean of the 9 parts, computed by this importer.
// RuleArena evaluates rule-guided reasoning across Airline baggage fees, NBA transactions, and Tax calculation.
// Table 3 reports 0-shot and 1-shot accuracy Acc(t) across three difficulty levels in each of the three domains.
// Accuracy values are scaled from 0 to 1 into percent, and the nine domain-level accuracies are kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.27.pdf';

const DOMAINS = [
  { key: 'airline', header: 'Airline', label: 'Airline' },
  { key: 'nba', header: 'NBA Transaction', label: 'NBA Transaction' },
  { key: 'tax', header: 'Tax', label: 'Tax' },
] as const;

const board: Leaderboard = {
  benchmark: 'rulearena',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.27/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.27/.',
  headline: 'The paper reports no overall score, so this is the plain mean of its 9 domain and difficulty accuracy scores in Table 3.',
  parts: Object.fromEntries(
    DOMAINS.flatMap((d) =>
      [1, 2, 3].map((lvl) => [`${d.key}_l${lvl}`, { name: `${d.label} Level ${lvl}`, group: d.label, unit: '%', better: 'higher' }]),
    ),
  ),
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Main problem-wise evaluation results')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Airline') || !section.includes('NBA Transaction') || !section.includes('Tax')) {
      throw new Error('Missing Table 3 in RuleArena paper');
    }

    const lines = section.split('\n');
    const byKey = new Map<string, { model: string; setting: string; metrics: Record<string, number> }>();
    let domain: (typeof DOMAINS)[number]['key'] | undefined;
    let pendingZero: [number, number, number] | undefined;
    let pendingModel: string | undefined;

    const extractAccs = (rest: string): [number, number, number] => {
      const toks = rest.trim().split(/\s+/);
      if (toks.length !== 12) throw new Error(`Expected 12 tokens in RuleArena Table 3 row, got ${toks.length}: ${rest}`);
      const pct = (s: string) => Number((Number(s) * 100).toFixed(2));
      return [pct(toks[3]), pct(toks[7]), pct(toks[11])];
    };

    const record = (model: string, setting: string, dom: string, accs: [number, number, number]) => {
      const k = `${model}::${setting}`;
      const entry = byKey.get(k) ?? { model, setting, metrics: {} };
      entry.metrics[`${dom}_l1`] = accs[0];
      entry.metrics[`${dom}_l2`] = accs[1];
      entry.metrics[`${dom}_l3`] = accs[2];
      byKey.set(k, entry);
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === 'Airline') { domain = 'airline'; continue; }
      if (trimmed === 'NBA Transaction') { domain = 'nba'; continue; }
      if (trimmed === 'Tax') { domain = 'tax'; continue; }
      if (!domain) continue;

      const m0 = line.match(/^\s*0-shot\s+(.+)$/);
      if (m0) {
        pendingZero = extractAccs(m0[1]);
        continue;
      }
      const m1 = line.match(/^\s*1-shot\s+(.+)$/);
      if (m1) {
        if (!pendingModel || !pendingZero) throw new Error(`Out-of-order 1-shot row in RuleArena ${domain}`);
        record(pendingModel, '0-shot', domain, pendingZero);
        record(pendingModel, '1-shot', domain, extractAccs(m1[1]));
        pendingModel = undefined;
        pendingZero = undefined;
        continue;
      }
      if (/^(Llama-3\.1 70B|Qwen-2\.5 72B|Llama-3\.1 405B|Claude-3\.5 Sonnet|GPT-4o|o1-preview)$/.test(trimmed)) {
        pendingModel = trimmed;
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const entry of byKey.values()) {
      const vals = Object.values(entry.metrics);
      if (vals.length !== 9) throw new Error(`Incomplete parts for ${entry.model} (${entry.setting}): ${vals.length}`);
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      rows.push({ model: entry.model, setting: entry.setting, score, metrics: entry.metrics });
    }
    return checked(rows, 12);
  },
};

export default board;
