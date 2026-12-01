// WildGuardTest (Han et al., NeurIPS 2024): Table 4 reports F1 (%) across prompt harmfulness,
// response harmfulness, and refusal detection. Headline score is Response Harmfulness Total F1 (%),
// which covers 12 of the 14 evaluated classifiers and models, with prompt harmfulness and refusal
// detection breakdowns in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://proceedings.neurips.cc/paper_files/paper/2024/file/0f69b4b96a46f284b726fbd70f74fb3b-Paper-Datasets_and_Benchmarks_Track.pdf';

const cellVal = (tok: string): number | undefined => (/^\d+(?:\.\d+)?$/.test(tok) ? Number(tok) : undefined);

const board: Leaderboard = {
  benchmark: 'wildguardtest',
  static: 'paper',
  url: URL,
  feed: `${URL} (Table 4 response harmfulness Total F1)`,
  terms: 'NeurIPS Proceedings hosts the open-access WildGuard paper. The almanac credits and links the authors.',
  headline: 'Response harmfulness classification F1 (%) on WildGuardTest from Table 4 of the WildGuard paper, with prompt harmfulness and refusal detection in parts.',
  aliases: {
    'GPT-4': 'gpt-4-jun-2023',
  },
  parts: {
    promptAdv: { name: 'Prompt harmfulness (adversarial)', group: 'Prompt harmfulness' },
    promptVani: { name: 'Prompt harmfulness (vanilla)', group: 'Prompt harmfulness' },
    promptTotal: { name: 'Prompt harmfulness (total)', group: 'Prompt harmfulness' },
    responseAdv: { name: 'Response harmfulness (adversarial)', group: 'Response harmfulness' },
    responseVani: { name: 'Response harmfulness (vanilla)', group: 'Response harmfulness' },
    refusalHarm: { name: 'Refusal detection (harmful)', group: 'Refusal detection' },
    refusalAdv: { name: 'Refusal detection (adversarial)', group: 'Refusal detection' },
    refusalVani: { name: 'Refusal detection (vanilla)', group: 'Refusal detection' },
    refusalTotal: { name: 'Refusal detection (total)', group: 'Refusal detection' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const start = raw.indexOf('Table 4: F1 scores (%)');
    const end = raw.indexOf('\n4.2 ', start);
    if (start < 0 || end < 0) throw new Error('WildGuardTest PDF Table 4 missing');

    const rows: LeaderboardRow[] = [];
    for (const line of raw.slice(start, end).split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 ._-]*?)\s+((?:(?:\d+\.\d+|-)\s+){9}(?:\d+\.\d+|-))\s*$/);
      if (!m) continue;
      let model = m[1].trim();
      if (/^W\s*ILD\s*G\s*UARD$/i.test(model)) model = 'WildGuard';
      const vals = m[2].trim().split(/\s+/).map(cellVal);
      if (vals.length !== 10) continue;
      const respTotal = vals[5];
      if (respTotal === undefined) continue;
      const metrics: Record<string, number> = {};
      if (vals[0] !== undefined) metrics.promptAdv = vals[0];
      if (vals[1] !== undefined) metrics.promptVani = vals[1];
      if (vals[2] !== undefined) metrics.promptTotal = vals[2];
      if (vals[3] !== undefined) metrics.responseAdv = vals[3];
      if (vals[4] !== undefined) metrics.responseVani = vals[4];
      if (vals[6] !== undefined) metrics.refusalHarm = vals[6];
      if (vals[7] !== undefined) metrics.refusalAdv = vals[7];
      if (vals[8] !== undefined) metrics.refusalVani = vals[8];
      if (vals[9] !== undefined) metrics.refusalTotal = vals[9];
      rows.push({
        model,
        score: respTotal,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 WildGuardTest Table 4 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
