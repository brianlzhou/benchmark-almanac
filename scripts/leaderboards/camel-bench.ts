import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, fields, checked } from '../lib/boards/project-site-tables.ts';

const feed = 'https://mbzuai-oryx.github.io/Camel-Bench/';

const parts = {
  mm: 'MM understanding and reasoning', ocr: 'OCR and document understanding',
  charts: 'Charts and diagrams', video: 'Video understanding', culture: 'Cultural understanding',
  medical: 'Medical imaging', agro: 'Agro specific', remote: 'Remote sensing',
};

const board: Leaderboard = {
  benchmark: 'camel-bench', url: 'https://mbzuai-oryx.github.io/Camel-Bench/#leaderboard', feed, parts,
  terms: 'The authors publish this results table on their public project site. The site terms apply.',
  headline: 'The project leaderboard reports ALL across eight Arabic multimodal domains.',
  async fetch() {
    // The rank 2 row starts directly with <td> after rank 1. HTML parsers normally insert the missing <tr>.
    const html = (await fetchText(feed)).replace(/(<\/tr>\s*)(?=<td\b)/gi, '$1<tr>');
    const data = siteTable(html, '#|Model|Source|ALL|MM Understand. & Reasoning|OCR & Document Understanding|Charts & Diagrams Understanding|Video Understanding|Cultural Specific Understanding|Medical Imaging|Agro Specific|Remote Sensing');
    return checked(data.map(([rank, name, , all, ...scores], i) => {
      if (value(rank.text) !== i + 1) throw new Error('Nonconsecutive CAMEL-Bench ranks');
      const model = name.text.replace(/\s*[🥇🥈🥉]$/u, '');
      return { model, score: value(all.text), metrics: fields(Object.keys(parts), scores) };
    }), 0, 100);
  },
};
export default board;
