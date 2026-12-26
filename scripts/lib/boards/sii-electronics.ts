import { aggregates, fixedTables, terms } from './sii.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { text, type Cell } from '../html.ts';
import { bodyHooks } from '../util.ts';

type Page = 'eda' | 'pcb';
type Profiles = Record<string, [id: string, harness: string, setting: string, mean?: number, coremean?: number]>;
export const part = (name: string, group = 'Task family'): BoardPart =>
  ({ name, group, unit: 'score', better: 'higher', note: 'Number of tasks solved. The name gives the number of tasks in this group.' });

// These two report editions bind website scores to paper-only profiles and means.
export function electronicsRows(page: Page, profiles: Profiles, primary: Cell[][], losses: Cell[][]): LeaderboardRow[] {
  const seen = new Set<string>();
  const rows = primary.slice(1).map(([rank, label, solved, ...parts], i): LeaderboardRow => {
    const model = text(label.html.match(/<span class="model">([^<]+)<\/span>/)?.[1] ?? '').replace(/†$/, '');
    if (!Object.hasOwn(profiles, model) || seen.has(model) || Number(rank.text) !== i + 1 || parts.length !== 4)
      throw new Error('SII: review model identity or row layout');
    seen.add(model);
    const [, harness, setting, mean, coremean] = profiles[model];
    const score = Number(solved.text);
    const [a, b, c, d] = parts.map(x => Number(x.text.replace(/%$/, '')));
    const lost = page === 'eda' ? losses.at(-1)?.[i + 1]?.text : losses[1]?.[i + 1]?.text.match(/ (\d+) lost$/)?.[1];
    if (Number(lost) + score !== 100 || Number(solved.html.match(/--w:([\d.]+)%/)?.[1]) !== score)
      throw new Error('SII: score, bar and loss total disagree');
    const row = { model, score, setting, harness, trials: 1 };
    if (page === 'eda') {
      // The three groups omit design tools and accelerators. The headline includes all 100.
      if (score < b + c + d || score > b + c + d + 17) throw new Error('SII: inconsistent EDA groups');
      return { ...row, metrics: { mean: a, chip: b, generators: c, libraries: d } };
    }
    if (a + b + c !== score || d > 51 || mean === undefined || coremean === undefined)
      throw new Error('SII: inconsistent PCBA groups or missing paper means');
    return { ...row, metrics: { brief: a, add: b, change: c, core: d, mean, coremean } };
  });
  if (seen.size !== Object.keys(profiles).length) throw new Error('SII: incomplete edition');
  return rows;
}

export function electronicsBoard(page: Page, edition: string, profiles: Profiles,
  metadata: Pick<Leaderboard, 'benchmark' | 'headline' | 'parts' | 'stats'>): Leaderboard {
  const url = 'https://scienceintelligence.org/' + page;
  return {
    ...metadata, url, feed: url, terms, static: 'paper', harnesses: 'system', aliasesOnly: true,
    aliases: Object.fromEntries(Object.entries(profiles).map(([name, [id]]) => [name, id])),
    async fetch() {
      const report = await aggregates(url, 'electronics');
      const cells = fixedTables(report, edition);
      const rows = electronicsRows(page, profiles, cells[0], cells[1]);
      for (const hook of bodyHooks) hook(url, report);
      return rows;
    },
  };
}
