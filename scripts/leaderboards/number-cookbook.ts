// Number Cookbook (NUPA) evaluates numerical understanding and processing across 43 tasks covering integers, floats, fractions, and scientific notation.
// Reads the per-model *_statistics.txt JSON files from KangShijia/NUPA-Leaderboard and averages exact-match accuracy across all 43 tasks and both S&M and L&XL ranges.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { mapLimit, round, type HfTreeEntry } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/KangShijia/NUPA-Leaderboard';
const TREE_FEED = 'https://huggingface.co/api/spaces/KangShijia/NUPA-Leaderboard/tree/main/test_results_report';

interface RangeStats {
  in_domain?: number;
  out_domain?: number;
  short_range?: number;
  medium_range?: number;
  long_range?: number;
  very_long_range?: number;
}
interface StatFile {
  exact_match: Record<string, RangeStats>;
  digit_match?: Record<string, RangeStats>;
}

const mean = (vals: number[]): number | undefined =>
  vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;

const board: Leaderboard = {
  benchmark: 'number-cookbook',
  url: SPACE,
  feed: TREE_FEED,
  terms: 'Public Hugging Face Space statistics files, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Mean exact-match accuracy (%) across all 43 NUPA tasks averaged over in-domain (S and M) and out-of-domain (L and XL) digit ranges, with per-range and digit-match scores in metrics.',
  aliases: {
    'Llama-2-7b-hf': 'llama-2-7b',
  },
  parts: {
    inDomain: { name: 'In-domain (S and M)', group: 'Digit range' },
    outDomain: { name: 'Out-of-domain (L and XL)', group: 'Digit range' },
    shortRange: { name: 'Short (S)', group: 'Digit range' },
    mediumRange: { name: 'Medium (M)', group: 'Digit range' },
    longRange: { name: 'Long (L)', group: 'Digit range' },
    veryLongRange: { name: 'Very long (XL)', group: 'Digit range' },
  },
  stats: {
    digitMatch: { name: 'Digit-match accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const entries = await fetchJson<HfTreeEntry[]>(TREE_FEED);
    const files = entries.filter((e) => e.type === 'file' && e.path.endsWith('_statistics.txt')).map((e) => e.path).sort();

    const loaded = await mapLimit(files, 6, async (path) => {
      const data = await fetchJson<StatFile>(`${SPACE}/raw/main/${path}`);
      return { path, data };
    });

    const rows: LeaderboardRow[] = [];
    for (const { path, data } of loaded) {
      const rawModel = path.replace(/^test_results_report\//, '').replace(/_statistics\.txt$/, '');
      const tasks = Object.values(data.exact_match ?? {});
      if (tasks.length < 40) continue;

      const avgField = (list: RangeStats[], field: keyof RangeStats) =>
        mean(list.map((t) => t[field]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)));

      const inDom = avgField(tasks, 'in_domain');
      const outDom = avgField(tasks, 'out_domain');
      if (inDom === undefined || outDom === undefined) continue;

      const overall = (inDom + outDom) / 2;
      const metrics: Record<string, number> = {
        inDomain: round(inDom * 100, 2),
        outDomain: round(outDom * 100, 2),
      };
      const addPart = (key: string, field: keyof RangeStats) => {
        const v = avgField(tasks, field);
        if (v !== undefined) metrics[key] = round(v * 100, 2);
      };
      addPart('shortRange', 'short_range');
      addPart('mediumRange', 'medium_range');
      addPart('longRange', 'long_range');
      addPart('veryLongRange', 'very_long_range');

      const dmTasks = Object.values(data.digit_match ?? {});
      const dmIn = avgField(dmTasks, 'in_domain');
      const dmOut = avgField(dmTasks, 'out_domain');
      if (dmIn !== undefined && dmOut !== undefined) {
        metrics.digitMatch = round(((dmIn + dmOut) / 2) * 100, 2);
      }

      // Keep fine-tuned checkpoint distinct from stock Llama 3.1 8B.
      const model = /finetuned/i.test(rawModel) ? `${rawModel} (NUPA)` : rawModel;

      rows.push({
        model,
        score: round(overall * 100, 2),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`Number Cookbook row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
