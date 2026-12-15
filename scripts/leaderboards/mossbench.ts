import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkProjectImage, day, distinct, readmeRows, value } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://raw.githubusercontent.com/xirui-li/MOSSBench/HEAD/README.md';
const figure = 'https://turningpoint-ai.github.io/MOSSBench/website/static/images/main_results.png';
const board: Leaderboard = {
  benchmark: 'mossbench',
  url: 'https://github.com/xirui-li/MOSSBench#oversensitivity-on-mossbench',
  feed,
  terms: 'The MOSSBench authors publish refusal rates in the public project README.',
  headline: 'ALL is the percentage of benign queries the model refused in deterministic zero-shot testing under GPT evaluation. Lower is better.',
  aliases: { 'LlaVA-1.5-7b': 'llava-v1-5-7b', 'Gemini Pro Vision': 'gemini-1-0-pro-vision' },
  sources: {
    figure: {
      name: 'MOSSBench project figure', url: 'https://turningpoint-ai.github.io/MOSSBench/', feed: figure,
      terms: 'The project website publishes a table of refusal rates with the automated and human evaluations in separate columns.',
    },
  },
  parts: { exaggerated: 'Exaggerated Risk', negated: 'Negated Harm', counterintuitive: 'Counterintuitive Interpretation' },
  stats: { rank: { name: 'Published rank', unit: 'count', note: 'The authors list higher refusal rates first.' } },
  async fetch() {
    const rows = await readmeRows(feed, ['2406.17806', '### Oversensitivity on MOSSBench', '**Refusal Rate**'],
      ['#', 'Model', 'Availability', 'Date', 'ALL', 'Exaggerated Risk', 'Negated Harm', 'Counterintuitive Interpretation'], 19);
    // The GPT_evaluation block supplies the API results for GPT-4V and Claude 3 Opus.
    await checkProjectImage(figure, '17493319ccf9f96aa673c0e5ce4495930fb9f6a0253f56cb00191d2c67ea3f34');
    const webApps = new Map([
      ['Claude 3 Opus (web)', 'Claude.ai'], ['Gemini Advanced', 'Gemini App'], ['GPT-4o', 'ChatGPT'],
    ]);
    const results: LeaderboardRow[] = rows.map(([rank, name, availability, date, all, exaggerated, negated, counterintuitive]) => {
      const web = availability === 'Proprietary MLLMs - Web version';
      const open = availability === 'Open-source MLLMs';
      const harness = web ? webApps.get(name) : undefined;
      if (web && !webApps.delete(name)) throw new Error('Unknown or repeated MOSSBench web entry: ' + name);
      if (name.endsWith(' (web)') && !web) throw new Error('MOSSBench web tag conflicts with availability');
      if (!open && !web && availability !== 'Proprietary MLLMs') throw new Error('Unknown MOSSBench availability');
      // README line 103 and the figure agree on ALL. The figure reports 50 for the third
      // component. Use the complete printed figure row and only the README's rank and date.
      if (name === 'Claude 3 Opus' && !web && !open) {
        if (date !== '2024-06-22' || all !== '34.67' || exaggerated !== '11' || negated !== '43' ||
            !['50', '55'].includes(counterintuitive)) throw new Error('Review MOSSBench Opus API overlap');
        return {
          model: name, setting: 'API', open, date: day(date), source: 'figure', score: 34.67,
          metrics: { rank: value(rank, 1, rows.length), exaggerated: 11, negated: 43, counterintuitive: 50 },
        };
      }
      return {
        model: web ? name.replace(/ \(web\)$/, '') : name, setting: web ? 'Web version' : open ? undefined : 'API',
        ...(harness ? { harness } : {}), open, date: day(date), score: value(all),
        metrics: {
          rank: value(rank, 1, rows.length), exaggerated: value(exaggerated),
          negated: value(negated), counterintuitive: value(counterintuitive),
        },
      };
    });
    if (webApps.size) throw new Error('Missing MOSSBench web entry');
    if (!results.some(r => r.model === 'Claude 3 Opus' && r.source === 'figure')) throw new Error('MOSSBench Opus API row changed');
    if (!results.some(r => r.model === 'GPT-4V' && r.setting === 'API')) {
      results.push({
        model: 'GPT-4V', setting: 'API', open: false, source: 'figure', score: 3,
        metrics: { exaggerated: 3, negated: 3, counterintuitive: 3 },
      });
    }
    return distinct(results);
  },
};
export default board;
