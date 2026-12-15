// InfoSearch: official leaderboard JSON at zzzyyyll.github.io/infosearch-learderboard/static/data/table_data.json.
// Headline score is WISE (Weighted Instruction Sensitivity Evaluation, sorted descending by default on the board).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://zzzyyyll.github.io/infosearch-learderboard';
const FEED = 'https://zzzyyyll.github.io/infosearch-learderboard/static/data/table_data.json';

interface AttrScores {
  wise?: number;
}
interface InfoSearchEntry {
  model_name: string;
  type?: string;
  wise?: number;
  sicr?: number;
  p_mrr?: number;
  ndcg_ori?: number;
  ndcg_ins?: number;
  ndcg_rev?: number;
  model_url?: string;
  Audience?: AttrScores;
  Keywords?: AttrScores;
  Format?: AttrScores;
  Language?: AttrScores;
  Length?: AttrScores;
  Source?: AttrScores;
}

const board: Leaderboard = {
  benchmark: 'infosearch-retrieval',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the InfoSearch authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    audience: { name: 'Audience', group: 'Attribute' },
    keywords: { name: 'Keywords', group: 'Attribute' },
    format: { name: 'Format', group: 'Attribute' },
    language: { name: 'Language', group: 'Attribute' },
    length: { name: 'Length', group: 'Attribute' },
    source: { name: 'Source', group: 'Attribute' },
  },
  stats: {
    sicr: { name: 'Strict instruction compliance ratio', unit: '%', better: 'higher' },
    p_mrr: { name: 'p-MRR', unit: 'score', better: 'higher' },
    ndcg_ori: { name: 'Original nDCG@10', unit: 'score', better: 'higher' },
    ndcg_ins: { name: 'Instructed nDCG@10', unit: 'score', better: 'higher' },
    ndcg_rev: { name: 'Reversed nDCG@10', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<InfoSearchEntry[]>(FEED);
    if (!Array.isArray(data) || !data.length) throw new Error('InfoSearch: empty table_data.json');

    const attrs: [keyof InfoSearchEntry, string][] = [
      ['Audience', 'audience'],
      ['Keywords', 'keywords'],
      ['Format', 'format'],
      ['Language', 'language'],
      ['Length', 'length'],
      ['Source', 'source'],
    ];

    const rows: LeaderboardRow[] = [];
    for (const e of data) {
      if (!e.model_name || typeof e.wise !== 'number') continue;
      const metrics: Record<string, number> = {};
      for (const [src, dst] of attrs) {
        const sub = e[src] as AttrScores | undefined;
        if (typeof sub?.wise === 'number') metrics[dst] = sub.wise;
      }
      if (typeof e.sicr === 'number') metrics.sicr = e.sicr;
      if (typeof e.p_mrr === 'number') metrics.p_mrr = e.p_mrr;
      if (typeof e.ndcg_ori === 'number') metrics.ndcg_ori = e.ndcg_ori;
      if (typeof e.ndcg_ins === 'number') metrics.ndcg_ins = e.ndcg_ins;
      if (typeof e.ndcg_rev === 'number') metrics.ndcg_rev = e.ndcg_rev;
      rows.push({
        model: guardSnapshot(e.model_name),
        ...(e.type ? { setting: e.type } : {}),
        score: e.wise,
        metrics,
      });
    }
    if (!rows.length) throw new Error('InfoSearch: no valid rows');
    return rows;
  },
};

export default board;
