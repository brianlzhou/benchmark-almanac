// One OpenAI simulation. The earlier ten-contest GPT-4 exam and other labs' ratings use different protocols.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://arxiv.org/pdf/2502.06807v2';
export default {
  benchmark: 'codeforces-rating',
  url: 'https://arxiv.org/abs/2502.06807v2',
  feed,
  static: 'paper',
  host: 'OpenAI',
  terms: 'OpenAI publishes the simulation results in Figures 1, 3 and 5 of Competitive Programming with Large Reasoning Models.',
  headline: 'OpenAI estimated ratings on late 2023 and 2024 Division 1 contests. Other labs and contest windows use different simulations.',
  harnesses: 'system',
  stats: { percentile: { name: 'Percentile', unit: '%', better: 'higher' } },
  async fetch() {
    const text = await pdfText(feed);
    const pages = text.split('\f').map(p => p.replace(/\s+/g, ' '));
    const flat = pages.join(' ');
    if (!flat.includes('Competitive Programming with Large Reasoning Models') ||
        !flat.includes('arXiv:2502.06807v2') ||
        !flat.includes('We evaluate an early checkpoint of the o3 model') ||
        !flat.includes('we allow the model to make 10 independent submissions') ||
        !flat.includes('12 unseen test') ||
        !pages[1]?.includes('gpt4o o1-preview o1 Figure 1: Comparing reasoning LLMs') ||
        !pages[4]?.includes('o1 o1-ioi o1-ioi o1-ioi public test filtering full-test-time strategy Figure 3:') ||
        !pages[5]?.includes('o1 o1-ioi o3 Figure 5: Performance of OpenAI o3'))
      throw new Error('Review CodeForces edition or figure labels');

    // Poppler emits these bar labels in vertical order. The repeated anchor scores locate the panels.
    function panel(page: number, expected: string) {
      const pairs = [...pages[page - 1].matchAll(/\b(\d{3,4}) \/ (\d+(?:\.\d+)?)(?:st|nd|rd|th)\b/g)];
      if (pairs.map(m => m[0]).join('|') !== expected) throw new Error('Review CodeForces page ' + page);
      return pairs.map(m => ({ score: Number(m[1]), metrics: { percentile: Number(m[2]) } }));
    }
    const [o1, preview, gpt] = panel(2, '1673 / 89th|1258 / 62nd|808 / 11th');
    const [full, filtered, ioi] = panel(5, '2214 / 98th|2092 / 96th|1807 / 93rd|1673 / 89th');
    const [early] = panel(6, '2724 / 99.8th|2214 / 98th|1673 / 89th');
    // The paper does not name the GPT-4o snapshot. Neither o1-ioi nor early o3 is a released base model.
    const rows: LeaderboardRow[] = [
      { model: 'GPT-4o (checkpoint unspecified)', ...gpt },
      { model: 'o1-preview', ...preview },
      { model: 'o1', ...o1 },
      { model: 'o1-ioi', setting: 'No filtering', ...ioi },
      { model: 'o1-ioi', harness: 'Public test filtering', ...filtered },
      { model: 'o1-ioi', harness: 'Full test-time strategy', ...full },
      { model: 'o3 (early checkpoint)', ...early },
    ];
    return rows;
  },
} satisfies Leaderboard;
