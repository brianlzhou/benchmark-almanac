import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked } from '../lib/boards/project-site-tables.ts';
import { text } from '../lib/html.ts';

const feed = 'https://xxyqwq.github.io/ComfyBench/';

const board: Leaderboard = {
  benchmark: 'comfybench', url: feed, feed,
  terms: 'The authors publish this results table on their public project site. The site terms apply.',
  headline: 'The leaderboard ranks agents by overall resolve rate on ComfyBench.',
  harnesses: 'system',
  async fetch() {
    const html = await fetchText(feed);
    if (!/overall resolve rate on ComfyBench/i.test(text(html))) throw new Error('Check ComfyBench score definition');
    const data = siteTable(html, 'Rank|Agent|Parameter|Score');
    return checked(data.map(([, agent, parameters, result]) => {
      const system = text(agent.html.split(/<br\b/i)[0]);
      const [model, ...methods] = system.split(/\s+\+\s+/);
      const setting = parameters.html.split(/<br\s*\/?>/i).map(text).filter(Boolean).join(', ');
      return { model, harness: methods.join(' + ') || undefined, setting, score: value(result.text) };
    }), 0, 100);
  },
};
export default board;
