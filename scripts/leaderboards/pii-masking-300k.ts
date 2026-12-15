// PII-Masking-300k: zero-shot English span F1 comparison on AI4Privacy (n=2,000) from arXiv:2608.02616v2 (Table 2).
// Tables 7 and 8 supply the OPF date-class span F1, precision and recall.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://arxiv.org/abs/2608.02616';
const FEED = 'https://arxiv.org/html/2608.02616v2';

const NAME_MAP: Record<string, { model: string; setting?: string }> = {
  OPF: { model: 'OpenAI Privacy Filter' },
  Presidio: { model: 'Microsoft Presidio' },
  XLMR: { model: 'XLM-RoBERTa', setting: 'domain-transferred' },
  GLiNER: { model: 'GLiNER' },
  'GPT-4o': { model: guardSnapshot('GPT-4o') },
};

const board: Leaderboard = {
  benchmark: 'pii-masking-300k',
  static: 'paper',
  url: PAGE,
  feed: `${FEED} (Table 2)`,
  headline: 'English zero-shot span F1 (0–1) on AI4Privacy PII-Masking-300k (n=2,000)',
  terms: 'Published on arXiv (2608.02616v2); paper license and citation terms apply.',
  parts: {
    dateF1: { name: 'Date span F1', group: 'PII class', unit: 'score', better: 'higher', note: 'Section 4.4 reports per-class span F1 for OpenAI Privacy Filter on the 0 to 1 scale.' },
  },
  stats: {
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const allTables = tables(html);

    const t2 = allTables.find(
      (t) => t[0]?.[0]?.text === 'Dataset' && t[0]?.some((c) => /^OPF$/i.test(c.text)) && t.some((r) => r[0]?.text === 'ai4privacy'),
    );
    if (!t2) throw new Error('arXiv:2608.02616v2 Table 2 (ai4privacy) not found');

    // Table 7 abbreviates ai4privacy as ai4priv. Section 4.4 identifies OPF.
    const classes = allTables.find((t) => t[0]?.[0]?.text === 'Data' && t[0]?.[6]?.text === 'date');
    const dateCell = classes?.find((r) => r[0]?.text === 'ai4priv')?.[6]?.text;
    if (!dateCell || !/^0[.]\d+$/.test(dateCell)) throw new Error('PII-Masking: Table 7 date F1 missing');

    // Optional Table 8 precision/recall for OPF on ai4privacy.
    const t8 = allTables.find(
      (t) =>
        t[0]?.[0]?.text === 'Dataset' &&
        t[0]?.some((c) => /^Precision$/i.test(c.text)) &&
        t.some((r) => r[0]?.text === 'ai4privacy'),
    );
    const opfPrRow = t8?.find((r) => r[0]?.text === 'ai4privacy');
    const opfPrec = num(opfPrRow?.[1]?.text);
    const opfRec = num(opfPrRow?.[2]?.text);

    const headers = t2[0].map((c) => c.text.replace(/[†‡§*]+/g, '').trim());
    const dataRow = t2.find((r) => r[0]?.text === 'ai4privacy')!;

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < headers.length; i++) {
      const score = num(dataRow[i]?.text);
      if (score === undefined) continue;
      const mapped = NAME_MAP[headers[i]] ?? { model: guardSnapshot(headers[i]) };
      const metrics: Record<string, number> = {};
      if (headers[i] === 'OPF') {
        metrics.dateF1 = Number(dateCell);
        if (opfPrec !== undefined) metrics.precision = opfPrec;
        if (opfRec !== undefined) metrics.recall = opfRec;
      }
      rows.push({
        model: mapped.model,
        score,
        setting: mapped.setting,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
