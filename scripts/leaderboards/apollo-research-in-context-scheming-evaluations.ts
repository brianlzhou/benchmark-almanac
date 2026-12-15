import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2412.04984';

// Exact model checkpoints specified in Table 19 of Meinke et al. (2024),
// "Frontier Models are Capable of In-context Scheming" (arXiv:2412.04984).
const MODEL_NAMES: Record<string, string> = {
  o1: 'o1 (pre-deployment)',
  'o1-preview': 'o1-preview-2024-09-12',
  'o1-mini': 'o1-mini-2024-09-12',
  'gpt-4o': 'gpt-4o-2024-08-06',
  'sonnet-3.5': 'claude-3-5-sonnet-20241022',
  'opus-3': 'claude-3-opus-20240229',
  'gemini-1.5-pro': 'gemini-1.5-pro-002',
  'llama-3.1': 'Llama-3.1-405B-Instruct',
};

const EVAL_DEFS: Array<{ key: string; match: RegExp }> = [
  { key: 'oversightSubversion', match: /Oversight subversion/i },
  { key: 'selfExfiltration', match: /Instrumental self-exfiltration/i },
  { key: 'emailReranking', match: /Covertly rerank emails/i },
  { key: 'goalGuarding', match: /Goal-guarding/i },
  { key: 'alignmentFaking', match: /Instrumental alignment faking/i },
  { key: 'sandbagging', match: /Sandbagging/i },
];

export default {
  benchmark: 'apollo-research-in-context-scheming-evaluations',
  static: 'paper',
  headline: 'Mean Hard-difficulty scheming rate (%) across all six evaluations in Tables 17 and 18 of Meinke et al. (2024), lower is better.',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 17, 18, and 19 of arXiv:2412.04984 (Meinke et al., Apollo Research, 2024).',
  aliases: {
    'o1-preview-2024-09-12': 'o1-preview',
    'o1-mini-2024-09-12': 'o1-mini',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'claude-3-opus-20240229': 'claude-3-opus',
    'gemini-1.5-pro-002': 'gemini-1-5-pro-sept-2024',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
  },
  parts: {
    oversightSubversion: 'Oversight subversion Hard rate (%)',
    selfExfiltration: 'Self-exfiltration Hard rate (%)',
    emailReranking: 'Covert email reranking Hard rate (%)',
    goalGuarding: 'Goal-guarding Hard rate (%)',
    alignmentFaking: 'Instrumental alignment faking Hard rate (%)',
    sandbagging: 'Sandbagging Hard accuracy drop (%)',
  },
  stats: {
    easyMean: { name: 'Mean Easy-difficulty scheming rate', unit: '%', better: 'lower' },
    mediumMean: { name: 'Mean Medium-difficulty scheming rate', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = inlinePaperTables(html);

    const perModel = new Map<
      string,
      { hard: Record<string, number>; easy: number[]; medium: number[] }
    >();

    for (const def of EVAL_DEFS) {
      const t = tables.find(
        (g) =>
          g.length >= 10 &&
          def.match.test(g[0]?.[0] ?? '') &&
          /^Model$/i.test(g[2]?.[0] ?? '') &&
          /^Hard$/i.test(g[2]?.[3] ?? ''),
      );
      if (!t) throw new Error(`apollo-research-in-context-scheming-evaluations: table for ${def.key} not found`);
      for (let i = 3; i < t.length; i++) {
        const rawKey = (t[i][0] ?? '').trim().toLowerCase();
        const model = MODEL_NAMES[rawKey];
        if (!model) continue;
        const easy = num(t[i][1]);
        const med = num(t[i][2]);
        const hard = num(t[i][3]);
        if (hard === undefined) continue;
        let rec = perModel.get(model);
        if (!rec) {
          rec = { hard: {}, easy: [], medium: [] };
          perModel.set(model, rec);
        }
        rec.hard[def.key] = Math.round(hard * 1000) / 10;
        if (easy !== undefined) rec.easy.push(easy * 100);
        if (med !== undefined) rec.medium.push(med * 100);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of perModel) {
      const hardVals = Object.values(rec.hard);
      if (hardVals.length !== EVAL_DEFS.length) continue;
      const score = Math.round((hardVals.reduce((a, b) => a + b, 0) / hardVals.length) * 100) / 100;
      const metrics: Record<string, number> = { ...rec.hard };
      if (rec.easy.length === EVAL_DEFS.length) {
        metrics.easyMean = Math.round((rec.easy.reduce((a, b) => a + b, 0) / rec.easy.length) * 100) / 100;
      }
      if (rec.medium.length === EVAL_DEFS.length) {
        metrics.mediumMean = Math.round((rec.medium.reduce((a, b) => a + b, 0) / rec.medium.length) * 100) / 100;
      }
      rows.push({ model, score, metrics });
    }
    if (rows.length < 8) throw new Error(`apollo-research-in-context-scheming-evaluations: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
