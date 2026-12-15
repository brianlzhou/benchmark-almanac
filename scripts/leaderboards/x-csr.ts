// The two X-CSR tasks use the same 16 languages and list the same submissions.
// Each AVG averages 16 accuracies. Their mean weights both tasks and all languages equally.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://inklab.usc.edu/XCSR/leaderboard';
const languages = 'en de it es fr nl ru vi zh hi pl ar ja pt sw ur'.split(' ');
const display = new Intl.DisplayNames('en', { type: 'language' });
const tasks = { codah: 'X-CODAH', csqa: 'X-CSQA' };
const parts: Record<string, BoardPart> = {};
for (const [task, group] of Object.entries(tasks)) {
  parts[task] = { name: group, group: 'Task' };
  for (const code of languages) parts[task + '_' + code] = { name: display.of(code) ?? code, group };
}

const board: Leaderboard = {
  benchmark: 'x-csr', url, feed: url, parts,
  terms: 'USC INK publishes both X-CSR results tables on its public site, with no robots.txt restriction on the page.',
  headline: 'We average the X-CODAH and X-CSQA scores. Each task averages accuracy across 16 languages.',
  async fetch() {
    const html = (await fetchText(url)).replace(/<!--[\s\S]*?-->/g, '');
    const results = tables(html);
    if (results.length !== 2 || !/X-CODAH Results[\s\S]+?X-CSQA Results/.test(text(html))) throw new Error('X-CSR: task order changed');
    const rows = new Map<string, LeaderboardRow>();
    for (const [i, [header, ...body]] of results.entries()) {
      const task = Object.keys(tasks)[i];
      if (header.map((c) => c.text).join('|') !== ['Model','Participant','Date','AVG',...languages].join('|')) {
        throw new Error('X-CSR: languages changed');
      }
      const seen = new Set<string>();
      for (const [name, participant, , average, ...cells] of body) {
        const model = name.text;
        const submitter = text(participant.html.split('<span')[0]);
        const date = participant.text.match(/\d{4}-\d\d-\d\d$/)?.[0];
        const link = participant.html.match(/href="(https?:\/\/[^"]+)"/)?.[1];
        if (!date || seen.has(model) || cells.length !== 16 ||
            [average, ...cells].some((c) => !c.text || !(+c.text >= 0 && +c.text <= 100)) ||
            Math.abs(+average.text - cells.reduce((s, c) => s + Number(c.text), 0) / 16) > 0.1) {
          throw new Error('X-CSR: invalid result for ' + model);
        }
        seen.add(model);
        const prev = rows.get(model);
        if (i && (prev?.date !== date || prev.submitter !== submitter)) throw new Error('X-CSR: inconsistent entry ' + model);
        const metrics = { ...prev?.metrics, [task]: +average.text };
        languages.forEach((lang, j) => { metrics[task + '_' + lang] = +cells[j].text; });
        rows.set(model, { model, submitter, date, link, metrics, score: ((prev?.score ?? 0) + Number(average.text) / 2) });
      }
      if (seen.size !== rows.size) throw new Error('X-CSR: missing one or more submissions');
    }
    return verifyRows([...rows.values()], 7, 'X-CSR');
  },
};
export default board;
