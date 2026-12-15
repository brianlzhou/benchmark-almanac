// Edison Scientific, Introducing PaperQA3, Figure 2. The caption identifies the verified text-only HLE Bio/Chem Gold edition.
// Read the printed values left to right in Overall, Biology/Medicine and Chemistry. Two visual checks against the full chart.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const feed = "https://cdn.prod.website-files.com/69021edc9ce0757fd9564deb/6994c13bc77c747552b00207_hle-gold-accuracy-021726_03.png";
const digest = 'e0d8cd40322c1794304074d7ce49ce309e7132d92f3710a3b3b68d86efe547aa';

const board: Leaderboard = {
  benchmark: "hle-bio-chem-gold",
  url: "https://advances.edisonscientific.com/research/edison-literature-agent",
  feed,
  host: "Edison Scientific",
  static: 'paper',
  terms: "Edison Scientific publishes the chart with its public PaperQA3 release. Only numerical results and system labels are transcribed.",
  headline: "Overall accuracy on the text-only HLE Bio/Chem Gold questions. The two subject scores use the same questions.",
  parts: {
    biology: { name: "Biology/Medicine" },
    chemistry: { name: "Chemistry" },
  },
  aliases: { "Opus 4.6": "claude-opus-4-6" },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows = await checkedImageRows(feed, digest, [
      { model: 'Opus 4.6', score: 32.0, metrics: { biology: 34.3, chemistry: 26.2 } },
      { model: 'GPT-5.2', score: 11.9, metrics: { biology: 13.7, chemistry: 7.1 } },
      { model: 'o3 Deep Research', score: 23.7, metrics: { biology: 24.0, chemistry: 23.0 } },
      { model: 'GPT-5.2 Pro', score: 39.6, metrics: { biology: 38.3, chemistry: 42.9 } },
      { model: 'Literature (literature-20260216)', score: 29.5, metrics: { biology: 30.2, chemistry: 27.8 } },
      { model: 'Literature High Effort (literature-20260216-high)', score: 46.8,
        metrics: { biology: 44.2, chemistry: 53.2 } },
    ]);
    return checkedRows(rows, 6, 'Edison HLE Gold');
  },
};
export default board;
