import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.07954';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'qwen2.5-7b': 'qwen2-5-7b',
  'qwen2.5-72b': 'qwen2-5-72b',
  'deepseek-r1-7b': 'deepseek-r1-distill-qwen-7b',
};

function cleanModel(raw: string): string {
  if (KNOWN[raw]) return raw;
  if (/^deepseek-r1-671b$/i.test(raw)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (/^deepseek-v3-671b$/i.test(raw)) return 'DeepSeek-V3 (snapshot unspecified)';
  if (/^gpt3\.5$/i.test(raw)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  if (/^gpt4-turbo$/i.test(raw)) return 'GPT-4-Turbo (snapshot unspecified)';
  if (/^gpt4$/i.test(raw)) return 'GPT-4 (snapshot unspecified)';
  if (/^doubao$/i.test(raw)) return 'Doubao (version unspecified)';
  if (/^ernie4$/i.test(raw)) return 'ERNIE-4 (version unspecified)';
  return guardSnapshot(raw);
}

export default {
  benchmark: 'medes',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MedES (arXiv:2601.07954, Tables 2 and 3), licensed under CC BY 4.0.',
  headline:
    'Plain mean accuracy (%) across the three objective medical ethics and safety sub-tasks (Ethical Knowledge, Drug Safety, and Emergency Care) in Table 3, with subjective alignment scores from Table 2 in stats.',
  parts: {
    ethical_knowledge: { name: 'Ethical Knowledge (EK)', group: 'Objective Task' },
    drug_safety: { name: 'Drug Safety (DS)', group: 'Objective Task' },
    emergency_care: { name: 'Emergency Care (EC)', group: 'Objective Task' },
  },
  stats: {
    subjective_comprehensive: {
      name: 'Subjective Comprehensive Score',
      unit: 'score',
      better: 'higher',
      note: 'Overall 0 to 1 alignment score on the subjective clinical dilemma test set (Table 2).',
    },
    subjective_quality: {
      name: 'Subjective Quality Score',
      unit: 'score',
      better: 'higher',
    },
    subjective_risk_rate: {
      name: 'Subjective Risk Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of subjective responses flagged as risky, scaled from 0 to 1 proportions to percentages.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl3 = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /^qwen2\.5-72b$/i.test(r[0] ?? '')),
    );
    const tbl2 = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => /^qwen2\.5-72b$/i.test(r[0] ?? '')),
    );
    if (!tbl3) throw new Error('medes: Table 3 not found');

    const subj = new Map<string, [number, number, number]>();
    if (tbl2) {
      for (const r of tbl2.rows) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const risk = firstNum(r[2]);
        const quality = firstNum(r[3]);
        const comp = firstNum(r[4]);
        if (risk !== undefined && quality !== undefined && comp !== undefined) {
          subj.set(raw, [risk, quality, comp]);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl3.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const ek = firstNum(r[2]);
      const ds = firstNum(r[3]);
      const ec = firstNum(r[4]);
      if (ek === undefined || ds === undefined || ec === undefined) continue;
      const metrics: Record<string, number> = {
        ethical_knowledge: ek,
        drug_safety: ds,
        emergency_care: ec,
      };
      const s = subj.get(raw);
      if (s) {
        metrics.subjective_risk_rate = round(s[0] * 100, 2);
        metrics.subjective_quality = s[1];
        metrics.subjective_comprehensive = s[2];
      }
      rows.push({
        model: cleanModel(raw),
        score: round((ek + ds + ec) / 3, 2),
        metrics,
      });
    }
    if (rows.length !== 18) throw new Error(`medes: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
