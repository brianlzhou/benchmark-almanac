import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables, text } from '../html.ts';
import { notModel } from '../not-models.ts';
import { bodyHooks, fetchText } from '../util.ts';

const feed = 'https://wilds.stanford.edu/leaderboard/';
const protocols = ['Without unlabeled data', 'With unlabeled data'];
type Column = readonly [key: string, label: string, name: string];
interface Dataset {
  name: string;
  headline: string;
  minimum: readonly [number, number];
  comparable: readonly [number, number];
  columns: readonly Column[];
}
const datasets = {
  iwildcam: {
    name: 'iWildCam', minimum: [22, 10], comparable: [15, 9],
    headline: 'Macro F1 on photos from unseen camera sites.',
    columns: [
      ['idF1', 'Test ID Macro F1', 'In-distribution test macro F1'],
      ['idAccuracy', 'Test ID Avg Acc', 'In-distribution test accuracy'],
      ['score', 'Test OOD Macro F1 ▼', 'Out-of-distribution test macro F1'],
      ['oodAccuracy', 'Test OOD Avg Acc', 'Out-of-distribution test accuracy'],
    ],
  },
  camelyon17: {
    name: 'Camelyon17', minimum: [18, 9], comparable: [13, 9],
    headline: 'Test accuracy on tissue images from a hospital outside the training set.',
    columns: [['val', 'Val Acc', 'Validation accuracy'], ['score', 'Test Acc ▼', 'Test accuracy']],
  },
  'ogb-molpcba': {
    name: 'OGB-MolPCBA', minimum: [5, 6], comparable: [5, 6],
    headline: 'Average precision on test molecules with previously unseen scaffolds.',
    columns: [['val', 'Val Avg Precision', 'Validation average precision'], ['score', 'Test Avg Precision ▼', 'Test average precision']],
  },
  globalwheat: {
    name: 'GlobalWheat', minimum: [3, 3], comparable: [3, 3],
    headline: 'Mean detection accuracy across test domains from new image collection sessions.',
    columns: [
      ['valID', 'Val ID Acc', 'In-distribution validation accuracy'],
      ['val', 'Val Acc', 'Validation accuracy'],
      ['testID', 'Test ID Acc', 'In-distribution test accuracy'],
      ['score', 'Test Acc ▼', 'Test accuracy'],
    ],
  },
  fmow: {
    name: 'FMoW', minimum: [21, 8], comparable: [14, 8],
    headline: 'Test accuracy in the lowest-scoring geographic region.',
    columns: [
      ['valAvg', 'Val Avg Acc', 'Validation average accuracy'],
      ['testAvg', 'Test Avg Acc', 'Test average accuracy'],
      ['valWorst', 'Val Worst-region Acc', 'Validation worst-region accuracy'],
      ['score', 'Test Worst-region Acc ▼', 'Test worst-region accuracy'],
    ],
  },
  povertymap: {
    name: 'PovertyMap', minimum: [11, 9], comparable: [10, 9],
    headline: 'Lower of the urban and rural Pearson correlations on the test set.',
    columns: [
      ['val', 'Val Pearson r', 'Validation Pearson correlation'],
      ['test', 'Test Pearson r', 'Test Pearson correlation'],
      ['valWorst', 'Val Worst-U/R Pearson r', 'Lower urban or rural validation correlation'],
      ['score', 'Test Worst-U/R Pearson r ▼', 'Lower urban or rural test correlation'],
    ],
  },
  amazon: {
    name: 'Amazon', minimum: [8, 6], comparable: [8, 6],
    headline: 'Test accuracy at the 10th percentile across reviewers.',
    columns: [
      ['valAvg', 'Val Avg Acc', 'Validation average accuracy'],
      ['testAvg', 'Test Avg Acc', 'Test average accuracy'],
      ['valTail', 'Val 10% Acc', 'Validation 10th percentile accuracy'],
      ['score', 'Test 10% Acc ▼', 'Test 10th percentile accuracy'],
    ],
  },
} as const satisfies Record<string, Dataset>;
type Key = keyof typeof datasets;

function dateOf(value: string) {
  const parts = /^([A-Z][a-z]+) (\d{2}), (20\d{2})$/.exec(value);
  const months = 'January February March April May June July August September October November December'.split(' ');
  if (!parts || !months.includes(parts[1])) throw new Error('Missing WILDS date');
  const day = parts[3] + '-' + String(1 + months.indexOf(parts[1])).padStart(2, '0') + '-' + parts[2];
  if (new Date(day).toISOString().slice(0, 10) !== day) throw new Error('Invalid WILDS date');
  return day;
}

function statsOf(id: Key) {
  const unit = id === 'povertymap' ? 'score' : '%';
  const stats: Record<string, BoardStat> = {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'Rank within the original training protocol, including entries marked with an asterisk.' },
  };
  for (const [key, , name] of datasets[id].columns) {
    if (key !== 'score') stats[key] = { name, unit, better: 'higher' };
    stats[key + 'Std'] = { name: name + ' standard deviation', unit, note: 'Corrected sample standard deviation across random replicates.' };
  }
  return stats;
}

export function readWilds(id: Key, html: string): LeaderboardRow[] {
  const cfg = datasets[id];
  const headings = [...html.matchAll(/<h3\b([^>]*)>([\s\S]*?)<\/h3>/gi)];
  const section = headings.filter(h => h[1].includes('id="' + id + '"'));
  if (section.length !== 1 || text(section[0][2]) !== cfg.name) throw new Error('Missing WILDS dataset ' + id);
  const block = html.slice(section[0].index, headings[headings.indexOf(section[0]) + 1]?.index);
  const panels = [...block.matchAll(/<h5\b[^>]*>([\s\S]*?)<\/h5>/gi)];
  if (panels.length !== 2 || !panels.every((p, i) => text(p[1]) === protocols[i])) throw new Error('Check WILDS protocols ' + id);
  const keys = ['Rank', 'Algorithm', 'Model', ...cfg.columns.map(c => c[1]), 'Contact', 'References', 'Date', 'Notes'];
  const out: LeaderboardRow[] = [];
  const names = new Map<string, number>();
  for (const [i, heading] of panels.entries()) {
    const grids = tables(block.slice(heading.index, panels[i + 1]?.index));
    if (grids.length !== 1 || grids[0].length <= cfg.minimum[i] ||
        JSON.stringify(grids[0][0].map(c => c.text)) !== JSON.stringify(keys)) {
      throw new Error('Check WILDS columns or rows ' + id);
    }
    const seen = new Set<string>();
    const start = out.length;
    let previous = Infinity;
    for (const [j, cells] of grids[0].slice(1).entries()) {
      const [rank, algorithm, base] = cells.map(c => c.text);
      const label = algorithm + ' · ' + base;
      if (cells.length !== keys.length || rank !== String(j + 1) || !algorithm || !base || notModel(algorithm) || notModel(base) ||
          algorithm === '-' || base === '-' || seen.has(label)) throw new Error('Check WILDS rank or entry ' + id);
      seen.add(label);
      let score: number | undefined;
      const deviations = new Set<boolean>();
      const metrics: Record<string, number> = { publishedRank: Number(rank) };
      for (const [offset, [key]] of cfg.columns.entries()) {
        const value = cells[3 + offset].text;
        // The two in-distribution columns are empty for GlobalWheat.
        if (id === 'globalwheat' && (key === 'valID' || key === 'testID') && !value) continue;
        const m = /^(-?\d+(?:\.\d+)?) \((\d+(?:\.\d+)?)\)( \*)?$/.exec(value);
        if (!m) throw new Error('Missing WILDS mean or standard deviation ' + id);
        const mean = Number(m[1]);
        const std = Number(m[2]);
        const valid = id === 'povertymap' ? Math.abs(mean) <= 1 && std <= 2 : mean >= 0 && mean <= 100 && std <= 100;
        if (!valid) throw new Error('Out-of-range WILDS metric ' + id);
        if (key === 'score') score = mean;
        else metrics[key] = mean;
        metrics[key + 'Std'] = std;
        deviations.add(Boolean(m[3]));
      }
      if (score === undefined || score > previous || deviations.size !== 1) throw new Error('Check WILDS primary metric or deviations ' + id);
      previous = score;
      // Asterisks in the score cells mark a protocol deviation. Asterisks in
      // free-text notes can instead identify hyperparameters and are unrelated.
      if (deviations.has(true)) continue;
      const submitter = cells.at(-4)!.text;
      if (!submitter || submitter.includes('@')) throw new Error('Check WILDS public contact label ' + id);
      const code = cells.at(-3)!.html.match(/<a\b[^>]*href="(https:\/\/(?:github|gitlab)\.com\/[\w./-]+)"[^>]*>\s*Code\s*<\/a>/i)?.[1];
      const verified = [cells[1], cells[2]].some(c => /<(strong|b)\b/i.test(c.html));
      // The site explicitly reports corrected sample standard deviations.
      // The companion intervals.json entries identify these derived bounds.
      const spread = metrics.scoreStd;
      const bounds = spread === 0 ? {} : {
        low: Number((score - spread).toFixed(6)), high: Number((score + spread).toFixed(6)),
      };
      names.set(label, (names.get(label) ?? 0) + 1);
      out.push({ model: label, setting: protocols[i], score, metrics, date: dateOf(cells.at(-2)!.text),
        submitter, ...bounds, ...(code ? { link: code } : {}), ...(verified ? { verified: true } : {}) });
    }
    if (out.length - start < cfg.comparable[i]) throw new Error('Missing comparable WILDS results ' + id);
  }
  // Some algorithms share an architecture across protocols. Keep both trained systems visible.
  return out.map(row => names.get(row.model) === 1 ? row : { ...row, model: row.model + ' (' + row.setting + ')' });
}

// Share one successful archive read per sync. Let another dataset retry a failed read.
let page: Promise<string> | undefined;
export function wilds(id: Key): Leaderboard {
  const stats = statsOf(id);
  return {
    benchmark: id + '-wilds', url: feed + '#' + id, feed,
    terms: 'The WILDS team publishes these dataset results on its archived leaderboard. Submissions closed in November 2026.',
    headline: datasets[id].headline + ' WILDS kept the labeled test and scoring metric unchanged in version 2.0. The table identifies both training protocols and excludes entries marked for protocol deviations.',
    verified: 'The original paper authors submitted this implementation.',
    stats,
    exactMetrics: Object.keys(stats),
    async fetch() {
      const cached = Boolean(page);
      page ??= fetchText(feed).catch(error => { page = undefined; throw error; });
      const html = await page;
      // The sync resets its field inventory for every board.
      if (cached) for (const observe of bodyHooks) observe(feed, html);
      return readWilds(id, html);
    },
  };
}
