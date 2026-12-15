// PixMoPoints-Eval2 evaluates free-form object pointing against human-annotated masks, scored by F1.
// Reads Table 42 (PixMoPoints-Eval2 F1 column across API, specialist, open-weight, and Molmo models) from the Molmo3 PDF.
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
  benchmark: 'pixmopoints-eval2',
  static: 'paper',
  url: MOLMO3_SITE,
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  async fetch() {
    const paper = await molmo3Paper();
    const block = molmo3Page(paper, 'Table 42 Pointing results').split('Table 42 Pointing results')[0];
    const parsed = parseMolmo3Table(block, 6);
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: r.model,
      score: r.cells[0]!,
      ...(r.setting ? { setting: r.setting } : {}),
    }));
    return checked(rows, 22);
  },
};

export default board;
