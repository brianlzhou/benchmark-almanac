import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { tables, text } from '../html.ts';

// All three tables come from a single leaderboard snapshot per sync.
let snapshot: Promise<string> | undefined;
export function bopRefer(metric: 'AP IoU2D' | 'AP IoU3D' | 'AP NCD'): Leaderboard {
  const datasets = ['HOT3D', 'HANDAL', 'HOPEv2', 'YCB-V', 'LM', 'HB', 'T-LESS', 'ITODD', 'IPD'];
  const board: Leaderboard & { exactMetrics: string[] } = {
    benchmark: 'bop-refer-' + metric.toLowerCase().replace(' ', '-'),
    url: 'https://bop.felk.cvut.cz/refer/leaderboards/',
    feed: 'https://bop.felk.cvut.cz/refer/leaderboards/',
    terms: 'BOP-Refer publishes these test scores and submission statistics on its public leaderboard.',
    headline:
      'The score averages ' +
      metric +
      ' across nine test datasets. The board reports standard deviations for repeated submissions.',
    parts: {
      HOT3D: { name: 'HOT3D', unit: '%', better: 'higher' },
      HANDAL: { name: 'HANDAL', unit: '%', better: 'higher' },
      HOPEv2: { name: 'HOPEv2', unit: '%', better: 'higher' },
      'YCB-V': { name: 'YCB-V', unit: '%', better: 'higher' },
      LM: { name: 'LM', unit: '%', better: 'higher' },
      HB: { name: 'HB', unit: '%', better: 'higher' },
      'T-LESS': { name: 'T-LESS', unit: '%', better: 'higher' },
      ITODD: { name: 'ITODD', unit: '%', better: 'higher' },
      IPD: { name: 'IPD', unit: '%', better: 'higher' },
    },
    stats: {
      overallSD: { name: 'Overall standard deviation', unit: '%' },
      HOT3DSD: { name: 'HOT3D standard deviation', unit: '%' },
      HANDALSD: { name: 'HANDAL standard deviation', unit: '%' },
      HOPEv2SD: { name: 'HOPEv2 standard deviation', unit: '%' },
      'YCB-VSD': { name: 'YCB-V standard deviation', unit: '%' },
      LMSD: { name: 'LM standard deviation', unit: '%' },
      HBSD: { name: 'HB standard deviation', unit: '%' },
      'T-LESSSD': { name: 'T-LESS standard deviation', unit: '%' },
      ITODDSD: { name: 'ITODD standard deviation', unit: '%' },
      IPDSD: { name: 'IPD standard deviation', unit: '%' },
      rank: { name: 'Published rank', unit: 'count', better: 'lower' },
      meanAP: { name: 'Mean average precision at source precision', unit: '%', better: 'higher' },
      submissions: { name: 'Submissions averaged', unit: 'count' },
    },
    exactMetrics: [...datasets, ...datasets.map((k) => k + 'SD'), 'overallSD', 'meanAP'],
    async fetch() {
      const page = await (snapshot ??= fetchText(board.feed));
      if (!text(page).includes('Scores are on the test split, in percent'))
        throw new Error('Check BOP-Refer split or unit');
      const found = tables(page).filter((tab) => tab[0]?.[2]?.text === 'Per-dataset ' + metric);
      if (found.length !== 1) throw new Error('Missing or duplicate BOP-Refer leaderboard');
      const [, columns, ...body] = found[0];
      const wanted = ['#', 'Date', 'Method', metric, ...datasets];
      if (
        body.length < (metric === 'AP IoU2D' ? 19 : 25) ||
        columns.length !== wanted.length ||
        columns.some((v, j) => v.text !== wanted[j])
      )
        throw new Error('BOP-Refer columns changed');
      const seen = new Set<string>();
      return body.map((row, j): LeaderboardRow => {
        if (row.length !== 13 || row[0].text !== String(j + 1) || !/^\d{4}-\d\d-\d\d$/.test(row[1].text))
          throw new Error('Missing rank, date or column');
        const method = row[2].attrs.title;
        const anchors = [...row[2].html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
        if (
          !method ||
          seen.has(method) ||
          anchors.length !== 2 ||
          !/^\/refer\/method_info\/\d+\/$/.test(anchors[0][1]) ||
          text(anchors[0][2]) !== method ||
          !text(anchors[1][2])
        )
          throw new Error('Check method and submitter');
        seen.add(method);
        const result = method.match(/^(.+) \((high|medium|thinking on|thinking off|OpenRouter defaults)(, modal)?\)$/);
        const model = result?.[1] ?? method;
        const setting = result ? result[2] + (result[3] ?? '') : undefined;
        const metrics: Record<string, number> = { rank: j + 1 };
        let repeats = -1,
          sum = 0;
        for (const [k, cell] of row.slice(3).entries()) {
          const value = /^(\d+(?:\.\d+)?)(?: ± (\d+\.\d+) \(mean ± std of (\d+) submissions\))?$/.exec(
            cell.attrs.title,
          );
          const label = /^(\d+\.\d)(?: ±(\d+\.\d))?$/.exec(cell.text);
          const score = Number(cell.attrs['data-sort']) * 100;
          if (
            !value ||
            !label ||
            !cell.attrs['data-sort'] ||
            !Number.isFinite(score) ||
            score < 0 ||
            score > 100 ||
            Math.abs(score - Number(value[1])) > 0.000051 ||
            Math.abs(score - Number(label[1])) > 0.050001
          )
            throw new Error('Inconsistent BOP-Refer score');
          const count = Number(value[3] ?? 0);
          if ((repeats !== -1 && repeats !== count) || !!label[2] !== !!count)
            throw new Error('Mixed submission counts');
          repeats = count;
          const key = k ? datasets[k - 1] : 'overall';
          if (count) {
            if (count < 2 || Math.abs(Number(value[2]) - Number(label[2])) > 0.0501)
              throw new Error('Unexpected deviation');
            metrics[key + 'SD'] = Number(value[2]);
            metrics.submissions = count;
          }
          metrics[k ? key : 'meanAP'] = Number(value[1]);
          if (k) sum += score;
        }
        if (Math.abs(sum / 9 - metrics.meanAP) > 0.000051)
          throw new Error('Mean is not the average across all nine datasets');
        return {
          model,
          ...(setting ? { setting } : {}),
          date: row[1].text,
          submitter: text(anchors[1][2]),
          link: new URL(anchors[0][1], board.feed).href,
          score: Number(row[3].text.split(' ')[0]),
          metrics,
        };
      });
    },
  };
  return board;
}
