// The online ranking compares five skills on a blind test. Table 2 in the
// TReB paper also tests general language understanding and separates modes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

const PAGE = 'https://jt-lm.github.io/jiutian-treb/';
const fields = [
  ['tu', 'Table Understanding (TU)'],
  ['tbo', 'Table Basic Operation (TBO)'],
  ['tco', 'Table Computational Operation (TCO)'],
  ['da', 'Data Analysis (DA)'],
  ['ada', 'Advanced Data Analysis (ADA)'],
];
const dates = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parseDate = (s: string) => {
  const m = s.match(/^([A-Z][a-z]{2,8}) (\d{1,2}), (20\d\d)$/);
  if (!m) throw new Error('Missing TReB date');
  const index = dates.findIndex(v => m[1] === v || m[1] === v.slice(0, 3));
  if (index < 0) throw new Error('Missing TReB date');
  const iso = m[3] + '-' + String(1 + index).padStart(2, '0') + '-' + m[2].padStart(2, '0');
  if (new Date(iso).toISOString().slice(0, 10) !== iso) throw new Error('Invalid TReB date');
  return iso;
};
export default {
  benchmark: 'treb-blind-test',
  url: PAGE + '#ex-table',
  feed: PAGE,
  terms: 'The TReB team publishes this ranking on its project site and invites submissions.',
  headline: 'The authors use a language model to judge answers on the blind test. Their standard evaluation takes the best of TCoT, PoT and ICoT. The overall score averages five table skills. The paper reports a separate evaluation with six skills.',
  exactMetrics: fields.map(([key]) => key),
  parts: Object.fromEntries(fields.map(([key, name]) => [key, { name, unit: '%', better: 'higher' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(PAGE)).replace(/<!--[\s\S]*?-->/g, '');
    const content = text(html);
    const tab = tables(html).find(t => t[0]?.map(c => c.text).join('|') ===
      ['', 'Model', ...fields.map(([, label]) => label), 'Overall Score'].join('|'));
    if (!tab || tab.length < 35 || !content.includes('Leaderboard (LLM-as-a-judge)') ||
        !content.includes('taking the highest score among the three modes: TCoT, PoT, and ICoT')) {
      throw new Error('TReB scoring scheme or leaderboard changed');
    }
    const seen = new Set<string>();
    return tab.slice(1).map(cells => {
      if (cells.length !== 8) throw new Error('Incomplete TReB row');
      const date = parseDate(cells[0].text);
      const label = cells[1].html.match(/^\s*([^<>]+)\s*<br\s*\/?>\s*<span class="affiliation">([^<>]+)<\/span>\s*$/i);
      if (!label || !label[2].trim()) throw new Error('TReB model name or attribution missing');
      const name = text(label[1]);
      // The secondary label is the model affiliation. The authors do not say who ran it.
      const model = /^gpt-4o-128k$/i.test(name) ? name + ' (snapshot unspecified)' :
        guardSnapshot(name, { postAug2026: date >= '2026-09-01' });
      if (!model || seen.has(model)) throw new Error('Missing or duplicate TReB model');
      seen.add(model);
      const vals = cells.slice(2).map(c => {
        if (!/^\d+(?:\.\d+)?$/.test(c.text) || Number(c.text) > 100) throw new Error('Invalid TReB score');
        return Number(c.text);
      });
      const score = vals[5];
      if (Math.abs(vals.slice(0, 5).reduce((s, n) => s + n, 0) / 5 - score) > 0.0050001) {
        throw new Error('TReB overall score and components disagree');
      }
      const row: LeaderboardRow = { model, score, date, metrics: Object.fromEntries(fields.map(([k], i) => [k, vals[i]])) };
      const size = name.match(/-(\d+(?:\.\d+)?)B(?:-|$)/i);
      if (size) row.params = Number(size[1]);
      return row;
    });
  },
} satisfies Leaderboard;
