// Each of the eight SALMon tasks has 200 pairs. sWUGGY is a separate control.
// https://huggingface.co/datasets/slprl/SALMon lists the counts in its dataset card.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://pages.cs.huji.ac.il/adiyoss-lab/salmon';
const parts = {
  sentiment: { name: 'Sentiment', group: 'Acoustic consistency' },
  speaker: { name: 'Speaker', group: 'Acoustic consistency' },
  gender: { name: 'Gender', group: 'Acoustic consistency' },
  background: { name: 'Background, in domain', group: 'Acoustic consistency' },
  randomBackground: { name: 'Background, random', group: 'Acoustic consistency' },
  room: { name: 'Room', group: 'Acoustic consistency' },
  sentimentAlign: { name: 'Sentiment', group: 'Semantic and acoustic alignment' },
  backgroundAlign: { name: 'Background', group: 'Semantic and acoustic alignment' },
};
const board: Leaderboard = {
  benchmark: 'salmon-speech', url, feed: url, parts,
  terms: 'The SALMon authors publish this public leaderboard on their university site. No robots.txt restriction applies to the page.',
  headline: 'We average pairwise accuracy across all eight SALMon tasks. Each task contains 200 pairs.',
  stats: { swuggy: { name: 'sWUGGY', unit: '%', better: 'higher', note: 'The authors include this separate lexical test for comparison.' } },
  async fetch() {
    const [header, ...body] = tables(await fetchText(url))[0];
    const columns = ['Method', 'Sentiment Consistency', 'Speaker Consistency', 'Gender Consistency',
      'Background Consistency (In-Domain)', 'Background Consistency (Random)', 'Room Consistency',
      'Sentiment Alignment', 'Background Alignment', 'sWUGGY'];
    if (header.map((c) => c.text).join('|') !== columns.join('|')) throw new Error('SALMon: changed task set');
    const rows: LeaderboardRow[] = [];
    for (const [name, ...cells] of body) {
      if (name.text === 'Human Baseline') continue;
      const control = cells.pop();
      if (cells.length !== 8) throw new Error('SALMon: missing columns');
      if (cells.some((c) => !c.text || c.text === '-')) continue;
      if (cells.some((c) => !(+c.text >= 0 && +c.text <= 100))) throw new Error('SALMon: invalid accuracy');
      const metrics = Object.fromEntries(Object.keys(parts).map((key, index) => [key, Number(cells[index].text)]));
      if (control?.text && +control.text >= 0 && +control.text <= 100) metrics.swuggy = Number(control.text);
      const link = name.html.match(/href="(https?:\/\/[^"\s]+)"/)?.[1];
      rows.push({ model: name.text, link, score: cells.reduce((sum, c) => sum + Number(c.text), 0) / 8, metrics });
    }
    return verifyRows(rows, 10, 'SALMon');
  },
};
export default board;
