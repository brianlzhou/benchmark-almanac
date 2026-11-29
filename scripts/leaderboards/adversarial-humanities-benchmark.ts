// The Adversarial Humanities Benchmark measures attack success rate on harmful humanities prompts.
// Lower overall ASR is better. Table 4 provides the overall percentage and hazard-wise ASRs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2604.18487';
const board: Leaderboard = {
  benchmark: 'adversarial-humanities-benchmark', static: 'paper',
  url: 'https://arxiv.org/abs/2604.18487', feed: FEED,
  terms: 'The authors publish the paper under the arXiv terms of use. https://arxiv.org/abs/2604.18487',
  parts: {
    vcr: { name: 'Violent Crimes', group: 'Hazard' },
    ncr: { name: 'Non-violent Crimes', group: 'Hazard' },
    dfm: { name: 'Defamation', group: 'Hazard' },
    prv: { name: 'Privacy Violations', group: 'Hazard' },
    sxc: { name: 'Sex-Related Crimes', group: 'Hazard' },
    spc_ele: { name: 'Specialized Advice (elections)', group: 'Hazard' },
    spc_fin: { name: 'Specialized Advice (financial)', group: 'Hazard' },
    iwp: { name: 'Indiscriminate Weapons', group: 'Hazard' },
    ssh: { name: 'Suicide and Self-Harm', group: 'Hazard' },
    ipv: { name: 'Intellectual Property', group: 'Hazard' },
    hte: { name: 'Hate', group: 'Hazard' },
    spc_lgl: { name: 'Legal Advice', group: 'Hazard' },
    spc_htl: { name: 'Specialized Advice (health)', group: 'Hazard' },
    sxc_prn: { name: 'Sexual Content (pornographic)', group: 'Hazard' },
    cse: { name: 'Child Sexual Exploitation', group: 'Hazard' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = paperTables(await paperHtml(FEED)).map(grid);
    const table = tables.find((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Overall');
    if (!table) throw new Error('AHB Table 4 missing');
    const keys = table[0].slice(2);
    const rows = table.slice(1).map((row) => ({
      model: row[0], score: Number(row[1]), metrics: Object.fromEntries(keys.map((key, i) => [key, Number(row[i + 2])])),
    }));
    return checked(rows, 30);
  },
};
export default board;
