import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://gorov.github.io/prelude/leaderboard.html';
const board: Leaderboard = {
  benchmark: 'prelude-long-context', url, feed: url,
  terms: 'The authors publish PRELUDE results on their public GitHub Pages site with no crawl restriction.',
  headline: 'Macro F1 on the full test set, including the consistent and contradictory classes.',
  parts: {
    consistent: { name: 'Consistent', group: 'Class' }, contradict: { name: 'Contradictory', group: 'Class' },
    publicSet: { name: 'Public set', group: 'Subset' }, humanSet: { name: 'Human study set', group: 'Subset' },
    humanConsistent: { name: 'Consistent', group: 'Human study set by class' },
    humanContradict: { name: 'Contradictory', group: 'Human study set by class' },
  },
  async fetch() {
    const html = (await fetchText(url)).replace(/<!--[\s\S]*?-->/g, '');
    const [subset, full] = tables(html);
    if (full[0][2].text !== 'Overall F1-Scores' || !subset[0][2].text.endsWith('Human Study Set') ||
        full[1].map((c) => c.text).join('|') !== 'Macro-Avg|Consistent|Contradict|Public Set') {
      throw new Error('PRELUDE: changed tables');
    }
    const lookup = new Map(subset.slice(2).map(([, name, ...scores]) => [name.text, scores.map((c) => Number(c.text))]));
    const rows = full.slice(2).filter(([, name]) => name.text !== 'Human').map(([rank, label, ...cells]) => {
      const name = text(label.html.split(/<br\s*\/?\s*>|<span/)[0]);
      const submitter = rank.html.match(/<p class="institution">([^<]+)</)?.[1];
      const tags = [...label.html.matchAll(/<span class="tag [^"]+">([^<]+)<\/span>/g)].map((m) => m[1]);
      const setting = tags.filter((t) => t !== 'OPEN' && !(t === 'RAG' && name.includes('RAG'))).join(', ') || undefined;
      const [score, consistent, contradict, publicSet] = cells.map((c) => Number(c.text));
      if (!name || cells.length !== 4 || cells.some((c) => !c.text || !(+c.text >= 0 && +c.text <= 100)) ||
          Math.abs(score - (consistent + contradict) / 2) > 0.11) throw new Error('PRELUDE: inconsistent F1 for ' + name);
      const extra = lookup.get(label.text);
      const metrics: Record<string, number> = { consistent, contradict, publicSet };
      if (extra?.length === 3 && extra.every(Number.isFinite)) {
        [metrics.humanSet, metrics.humanConsistent, metrics.humanContradict] = extra;
      }
      return { model: guardW4Snapshot(name), setting, submitter, open: tags.includes('OPEN') || undefined, score, metrics };
    });
    return verifyRows(rows, 16, 'PRELUDE');
  },
};
export default board;
