// SeekerGym (arXiv:2604.17143, University of Pennsylvania, Curation Labs and Google DeepMind):
// interactive information-seeking benchmark covering 120 Wikipedia articles and 80 ML survey papers
// (200 documents total), evaluated over 3 seeds. Table 3 reports retrieval completeness (%) under
// raw trajectory (Traj.), deduplicated trajectory (Dedup.) and privileged oracle belief (excluded).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2604.17143';
const r2 = (v: number) => Math.round(v * 100) / 100;

function pct(raw: string): number {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)%$/);
  if (!m) throw new Error(`SeekerGym unexpected percentage: ${raw}`);
  return Number(m[1]);
}

const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B',
  'GPT-oss-120b': 'gpt-oss-120b',
  'GPT-oss-20b': 'gpt-oss-20b',
  'Nemotron-3-Nano-30B': 'Nemotron-3-Nano-30B-A3B',
  'Gemini-2.0-Flash': 'Gemini-2.0-Flash (snapshot unspecified)',
  'GPT-4o-mini': 'GPT-4o-mini',
};

const board: Leaderboard = {
  benchmark: 'seekergym',
  url: `${FEED}#S2.T3`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Document-weighted mean completeness (%) across the 120 Wikipedia articles and 80 ML survey papers in Table 3, averaged over 3 seeds (privileged oracle upper bound excluded).',
  parts: {
    wikipedia: { name: 'Wikipedia (120 articles)', unit: '%', better: 'higher', group: 'Corpus' },
    mlSurveys: { name: 'ML Surveys (80 papers)', unit: '%', better: 'higher', group: 'Corpus' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const parts = html.split('id="S2.T3"');
    if (parts.length !== 2) throw new Error('SeekerGym Table 3 not found');
    const ts = paperTables(parts[1].split('</figure>')[0]);
    if (!ts.length) throw new Error('SeekerGym Table 3 parse failed');
    const g = grid(ts[0]);
    if (g.length !== 8 || g[1].join('|') !== 'Model|Traj.|Dedup.|Oracle|Traj.|Dedup.|Oracle') {
      throw new Error(`SeekerGym Table 3 shape changed: rows=${g.length}, hdr=${g[1]?.join('|')}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of g.slice(2)) {
      const raw = r[0].replace(/[†*]/g, '').trim();
      const model = MODEL_MAP[raw];
      if (!model) throw new Error(`SeekerGym unexpected model: ${raw}`);
      const wikiTraj = pct(r[1]);
      const wikiDedup = pct(r[2]);
      const mlTraj = pct(r[4]);
      const mlDedup = pct(r[5]);
      rows.push({
        model,
        setting: 'Raw trajectory',
        trials: 3,
        score: r2((120 * wikiTraj + 80 * mlTraj) / 200),
        metrics: { wikipedia: wikiTraj, mlSurveys: mlTraj },
      });
      rows.push({
        model,
        setting: 'Deduplicated trajectory',
        trials: 3,
        score: r2((120 * wikiDedup + 80 * mlDedup) / 200),
        metrics: { wikipedia: wikiDedup, mlSurveys: mlDedup },
      });
    }
    return checked(rows, 12);
  },
};

export default board;
