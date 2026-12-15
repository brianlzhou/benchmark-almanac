// RefCOCOg occupies three columns including its own rejection rate. Table 3
// reports the WeRef mean and rejection rate in the following two columns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperModel } from '../lib/boards/arxiv-nested-tables.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';

const URL = 'https://arxiv.org/html/2610.31329';

const board: Leaderboard = {
  benchmark: 'weref-bench-tencent',
  static: 'paper',
  url: 'https://github.com/Tencent/WeVisOne-VL',
  feed: URL,
  terms: PAPER_TERMS,
  headline: 'WeRef-Bench mean F1 in Table 3. The rejection rates measure how often the detector correctly reports an absent target.',
  stats: {
    weRefRejection: { name: 'WeRef-Bench rejection rate', unit: '%', better: 'higher' },
    prRejection: { name: 'PR-Bench rejection rate', unit: '%', better: 'higher' },
    prMean: { name: 'PR-Bench mean F1', unit: '%', better: 'higher' },
    humanRef: { name: 'HumanRef mean F1', unit: '%', better: 'higher' },
    refAdv: { name: 'Ref-Adv-s mean F1', unit: '%', better: 'higher' },
    dvg: { name: 'DVG mean F1', unit: '%', better: 'higher' },
    refL4: { name: 'Ref-L4 mean F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const figure = verifiedFigure(await paperHtml(URL), 'S5.T3',
      '6150ffa643f1524356f203e191d5c94f8baea0a1af524d84ce709f8041ee2626');
    const [groups, columns, ...table] = grid(paperTables(figure)[0]);
    if (groups.join('|') !== 'Method|RefCOCOg|RefCOCOg|RefCOCOg|WeRef-Bench|WeRef-Bench|PR-Bench|PR-Bench|HumanRef|Ref-Adv|DVG|Ref-L4'
      || columns.join('|') !== 'Method|val|test|Rej|Mean|Rej|Mean|Rej||||')
      throw new Error('Review the WeRef-Bench table headings');
    const rows = table.filter(r => !['Specialized Detectors', 'Vision-Language Models'].includes(r[0])).map(r => {
      if (r.length !== 12) throw new Error('Incomplete WeRef-Bench result');
      const [score, weRefRejection, prMean, prRejection, humanRef, refAdv, dvg, refL4] = r.slice(4).map(numberCell);
      return { model: paperModel(r[0]), score, metrics: { weRefRejection, prRejection, prMean, humanRef, refAdv, dvg, refL4 } };
    });
    return checked(rows, 10);
  },
};

export default board;
