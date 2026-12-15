// JavaBench: official leaderboard JSON at java-bench.github.io/data/data_method.json.
// Headline score is test-wise Pass@1 (%, converted from 0-1) across Holistic, Independent, and Incremental generation methods.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://java-bench.github.io/leaderboard.html';
const FEED = 'https://java-bench.github.io/data/data_method.json';

interface JavaEntry {
  Context: string;
  Method: string;
  Model: string;
  Pass_at_1: number;
}
interface JavaFeed {
  completion?: JavaEntry[];
  compilation_class_wise?: JavaEntry[];
  compilation_test_wise?: JavaEntry[];
  pass_class_wise?: JavaEntry[];
  pass_test_wise?: JavaEntry[];
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const board: Leaderboard = {
  benchmark: 'javabench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the JavaBench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  stats: {
    pass_class_wise: { name: 'Class-wise Pass@1', unit: '%', better: 'higher' },
    compilation_test_wise: { name: 'Test-wise compilation', unit: '%', better: 'higher' },
    compilation_class_wise: { name: 'Class-wise compilation', unit: '%', better: 'higher' },
    completion: { name: 'Completion rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<JavaFeed>(FEED);
    const main = data.pass_test_wise ?? [];
    if (!main.length) throw new Error('JavaBench: empty pass_test_wise');

    const index = (arr?: JavaEntry[]) =>
      new Map((arr ?? []).map((x) => [`${x.Model}||${x.Method}||${x.Context}`, round(x.Pass_at_1 * 100)]));

    const passClass = index(data.pass_class_wise);
    const compTest = index(data.compilation_test_wise);
    const compClass = index(data.compilation_class_wise);
    const comp = index(data.completion);

    const rows: LeaderboardRow[] = [];
    for (const x of main) {
      if (!x.Model || typeof x.Pass_at_1 !== 'number') continue;
      const k = `${x.Model}||${x.Method}||${x.Context}`;
      const metrics: Record<string, number> = {};
      if (passClass.has(k)) metrics.pass_class_wise = passClass.get(k)!;
      if (compTest.has(k)) metrics.compilation_test_wise = compTest.get(k)!;
      if (compClass.has(k)) metrics.compilation_class_wise = compClass.get(k)!;
      if (comp.has(k)) metrics.completion = comp.get(k)!;
      rows.push({
        model: guardSnapshot(x.Model),
        setting: cap(x.Method),
        score: round(x.Pass_at_1 * 100),
        metrics,
      });
    }
    if (!rows.length) throw new Error('JavaBench: no valid rows');
    return rows;
  },
};

export default board;
