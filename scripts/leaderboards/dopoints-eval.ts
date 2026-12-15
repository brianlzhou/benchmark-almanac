// DoPoints-Eval evaluates grounded step-by-step guides with points and motions across object photos and task frames.
// Reads Table 39 from the Molmo3 PDF; headline is the mean of Object guides SUS and Task guides SUS (matching Table 5).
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
  benchmark: 'dopoints-eval',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  parts: {
    objectGuides: { name: 'Object Guides SUS', unit: '%' },
    taskGuides: { name: 'Task Guides SUS', unit: '%' },
  },
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 39 DoPoints on').split('Table 39 DoPoints on')[0];
    const parsed = parseMolmo3Table(block, 12);
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const obj = r.cells[0]!;
      const task = r.cells[6]!;
      return {
        model: r.model,
        score: Math.round(((obj + task) / 2) * 10) / 10,
        ...(r.setting ? { setting: r.setting } : {}),
        metrics: {
          objectGuides: obj,
          taskGuides: task,
        },
      };
    });
    return checked(rows, 18);
  },
};

export default board;
