// Higgs-Multilingual: Boson AI's voice-cloning test in 110 languages. The repo README ranks each model by its
// capped word or character error rate over all languages. leaderboard/README.md gives each run's date and folder.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const REPO = 'https://github.com/boson-ai/Higgs-Multilingual-Eval';
const FEED = 'https://raw.githubusercontent.com/boson-ai/Higgs-Multilingual-Eval/HEAD/README.md';
const RUNS = 'https://raw.githubusercontent.com/boson-ai/Higgs-Multilingual-Eval/HEAD/leaderboard/README.md';

const board: Leaderboard = {
  benchmark: 'higgs-multilingual',
  url: `${REPO}#leaderboard`,
  feed: FEED,
  terms: 'Apache-2.0 code and CC-BY-SA-4.0 data. The README is public, and raw.githubusercontent.com has no robots.txt.',
  headline: 'Word or character error rate (%) averaged over all 110 languages, with each sample capped at 100%. Lower is better.',
  parts: {
    tier1: { name: 'Tier 1 languages', group: 'Language tier' },
    tier2: { name: 'Tier 2 languages', group: 'Language tier' },
  },
  stats: {
    sim: { name: 'Speaker similarity', unit: 'score', better: 'higher', note: 'Cosine similarity of WavLM-Large speaker embeddings, from 0 to 1.' },
    supported: { name: 'Languages supported', unit: 'count', note: 'Of the 110, how many the developer lists as supported.' },
  },
  async fetch() {
    const [readme, runs] = await Promise.all([fetchText(FEED), fetchText(RUNS)]);
    const table = markdownTables(readme).find((t) => t[0]?.[1] === 'Model' && t[0].some((c) => c.startsWith('WER/CER')));
    if (!table) throw new Error('Missing Higgs-Multilingual leaderboard table');
    const head = table[0];
    const col = (re: RegExp) => {
      const i = head.findIndex((c) => re.test(c));
      if (i < 0) throw new Error(`Missing column ${re}`);
      return i;
    };
    const [all, t1, t2, sim, langs] = [col(/^WER\/CER.*All/), col(/^Tier 1/), col(/^Tier 2/), col(/^SIM/), col(/^Langs supported/)];
    // Folder | Model | Version | Run | Settings
    const info = new Map<string, { folder: string; date?: string }>();
    const runTable = markdownTables(runs).find((t) => t[0]?.[0] === 'Folder' && t[0]?.[3] === 'Run');
    for (const [folder, model, , run] of runTable?.slice(1) ?? []) info.set(model, { folder, date: run?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] });
    const out: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const model = cells[1];
      const score = num(cells[all]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [key, i] of [['tier1', t1], ['tier2', t2], ['sim', sim], ['supported', langs]] as const) {
        const v = num(cells[i]);
        if (v !== undefined) metrics[key] = v;
      }
      const run = info.get(model);
      out.push({ model, score, metrics, date: run?.date, link: run ? `${REPO}/tree/main/leaderboard/${run.folder}` : undefined });
    }
    if (out.length < 8) throw new Error(`Only ${out.length} Higgs-Multilingual rows`);
    return out;
  },
};
export default board;
