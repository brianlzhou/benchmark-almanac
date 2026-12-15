// DCASE ranks its five language-queried audio separation finalists by the average listening-test rating.
// The results page gives audio quality, relevance and objective measurements for the same submissions.
import type { Leaderboard } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://dcase.community/challenge2024/task-language-queried-audio-source-separation-results";
const board: Leaderboard = {
  benchmark: "dcase-2024-language-queried-audio-source-separation",
  url: "https://dcase.community/challenge2024/task-language-queried-audio-source-separation-results",
  feed,
  verified: 'official DCASE challenge ranking',
  terms: "The evaluation dataset lists CC BY 4.0. The results page gives no separate score license. The site's robots.txt allows the results page.",
  stats: { ovl: { name: 'Overall quality', unit: 'score', better: 'higher' }, rel: { name: 'Relevance', unit: 'score', better: 'higher' }, sdr: { name: 'Source to distortion ratio', unit: 'score', better: 'higher' }, sdri: { name: 'Source to distortion ratio improvement', unit: 'score', better: 'higher' }, siSdr: { name: 'Scale-invariant source to distortion ratio', unit: 'score', better: 'higher' }, devSdr: { name: 'Development source to distortion ratio', unit: 'score', better: 'higher' }, devSdri: { name: 'Development source to distortion ratio improvement', unit: 'score', better: 'higher' }, devSiSdr: { name: 'Development scale-invariant source to distortion ratio', unit: 'score', better: 'higher' } },
  async fetch() {
    const html = await fetchText(feed);
    const reports = new Map<string, string>();
    // The table carries a report key. The panel with that heading ID holds the PDF.
    for (const panel of html.split(/(?=<div\b[^>]*\bid="heading-)/i)) {
      const key = panel.match(/^<div\b[^>]*\bid="heading-([^"]+)"/i)?.[1];
      const pdf = panel.match(/href="(\.\.\/documents\/challenge2024\/technical_reports\/[^"]+\.pdf)"/i)?.[1];
      if (key && pdf) reports.set(key, new URL(pdf, feed).href);
    }
    const data = tables(html);
    const systems = data.find(t => t[0]?.[7]?.text.replace(/\s/g, '') === 'Totalparameters');
    const subjective = data.find(t => t[1]?.slice(-3).map(c => c.text).join('|') === 'Average Score|OVL Score|REL Score');
    const objective = data.find(t => t[1]?.some(c => c.text === 'SDR Rank'));
    if (!subjective || subjective.length < 7 || !objective) throw new Error('Missing DCASE results');
    return subjective.slice(2).map(c => {
      const model = c[1].text;
      const obj = objective.slice(2).find(r => r[1].text === model);
      const href = c[2].html.match(/href="([^"]+)"/)?.[1] ?? reports.get(c[2].text);
      const parameters = systems?.slice(1).find(r => r[0]?.text === model && r[1]?.text === c[2].text)?.[7]?.text.match(/^(\d+(?:\.\d+)?)M$/);
      const params = parameters ? Number(parameters[1]) / 1000 : undefined;
      const values = [...c.slice(4, 7), ...(obj?.slice(4, 10) ?? [])].map(cell => cell.text ? Number(cell.text) : NaN);
      if (!model || values.length !== 9 || !values.every(Number.isFinite)) throw new Error('Incomplete DCASE finalist');
      const [score, ovl, rel, sdr, sdri, siSdr, devSdr, devSdri, devSiSdr] = values;
      return { model, score, params, link: href ? new URL(href, feed).href : undefined, verified: true, metrics: { ovl, rel, sdr, sdri, siSdr, devSdr, devSdri, devSiSdr } };
    });
  },
};
export default board;
