// RefMVP-Eval evaluates referring point localization and cross-view tracking across 1,132 multi-view examples.
// Table 4 reports a chance-centered score for 15 models. Table 38 also pools views for six of them.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import {
  MOLMO3_ALIASES,
  MOLMO3_FEED,
  MOLMO3_SITE,
  MOLMO3_TERMS,
  molmo3Page,
  molmo3Paper,
  parseMolmo3Table,
} from '../lib/boards/pb-na-molmo3.ts';

const board: Leaderboard = {
  benchmark: 'refmvp-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  headline:
    'Joint Localized J, averaged over sources. Zero represents chance. The pooled scores give each view the same weight.',
  stats: {
    pooledJ: { name: 'Joint Localized J over views', unit: 'score', better: 'higher' },
    pooledAJ: { name: 'Joint average Jaccard over views', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 4 Mid-level results').split('Table 4 Mid-level results')[0];
    const parsed = parseMolmo3Table(block, 8);
    const caption = 'Table 38 Molmo3-RefMVP-Eval (1,132 rows)';
    const detail = molmo3Page(paper, caption).split(caption)[0];
    if (!/Joint Localized J\s+Joint AJ\s+Model\s+pooled\s+per source\s+pooled/.test(detail))
      throw new Error('RefMVP-Eval: missing pooled scores');
    const pooled = new Map<string, Record<string, number>>();
    for (const {
      model,
      setting,
      cells: [pooledJ, perSource, pooledAJ],
    } of parseMolmo3Table(detail, 3)) {
      const match = parsed.filter((r) => r.model === model && r.setting === setting);
      if (
        setting ||
        pooled.has(model) ||
        match.length !== 1 ||
        perSource === null ||
        perSource !== match[0].cells[5] ||
        pooledJ === null ||
        pooledAJ === null
      )
        throw new Error('RefMVP-Eval: tables disagree for ' + model);
      pooled.set(model, { pooledJ, pooledAJ });
    }
    if (pooled.size !== 6) throw new Error('RefMVP-Eval: incomplete Table 38');
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.cells[5] === null) continue;
      rows.push({
        model: r.model,
        score: r.cells[5],
        metrics: pooled.get(r.model),
        ...(r.setting ? { setting: r.setting } : {}),
      });
    }
    return checked(rows, 15);
  },
};

export default board;
