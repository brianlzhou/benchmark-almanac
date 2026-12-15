import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://lxysl.github.io/TWMI-Bench/#leaderboard';
const FEED = 'https://lxysl.github.io/TWMI-Bench/';

const PROTOCOLS = ['Direct', 'Tool', 'Tool Search', 'Code'] as const;

const board: Leaderboard = {
  benchmark: 'twmi-bench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  parts: {
    focusing: { name: 'Focusing', group: 'Category' },
    anti_int: { name: 'Anti-Interference', group: 'Category' },
    counting: { name: 'Counting', group: 'Category' },
    shape_color: { name: 'Shape and Color', group: 'Category' },
    chart: { name: 'Chart', group: 'Category' },
    ocr: { name: 'OCR', group: 'Category' },
    template_search: { name: 'Template Search', group: 'Category' },
    math_logic: { name: 'Math and Logic', group: 'Category' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
    strong_dep: { name: 'Strong Dependency', group: 'Dependency' },
    weak_dep: { name: 'Weak Dependency', group: 'Dependency' },
  },
  stats: {
    intent_score: { name: 'Intent Score (IS)', unit: 'score', better: 'higher' },
    step_correctness: { name: 'Step Correctness Score (SCS)', unit: 'score', better: 'higher' },
    step_efficiency: { name: 'Step Efficiency Calls (SES)', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const allTables = tables(html);
    if (allTables.length < 4) throw new Error(`Expected at least 4 TWMI-Bench tables, found ${allTables.length}`);

    // Difficulty / dependency breakdown (table 4)
    const diffMap = new Map<string, Record<string, number>>();
    const diffTable = allTables.find((t) => t[0]?.some((c) => /^Protocol$/i.test(c.text)) && t[0]?.some((c) => /^Easy$/i.test(c.text)));
    if (diffTable) {
      for (const r of diffTable.slice(1)) {
        if (r.length < 7) continue;
        const m = cleanModelName(r[0].text);
        const p = r[1].text.trim();
        const rec: Record<string, number> = {};
        const cols: [string, number][] = [
          ['easy', 2],
          ['medium', 3],
          ['hard', 4],
          ['strong_dep', 5],
          ['weak_dep', 6],
        ];
        for (const [k, idx] of cols) {
          const v = num(r[idx]?.text);
          if (v !== undefined) rec[k] = v;
        }
        diffMap.set(`${m}||${p}`, rec);
      }
    }

    // Trajectory scores (table 5)
    const trajMap = new Map<string, Record<string, number>>();
    const trajTable = allTables.find((t) => t[0]?.some((c) => /^IS\b/i.test(c.text)));
    if (trajTable) {
      for (const r of trajTable.slice(1)) {
        if (r.length < 5) continue;
        const m = cleanModelName(r[0].text);
        const p = r[1].text.trim();
        const rec: Record<string, number> = {};
        const is = num(r[2]?.text);
        const scs = num(r[3]?.text);
        const ses = num(r[4]?.text);
        if (is !== undefined) rec.intent_score = is;
        if (scs !== undefined) rec.step_correctness = scs;
        if (ses !== undefined) rec.step_efficiency = ses;
        trajMap.set(`${m}||${p}`, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let pi = 0; pi < PROTOCOLS.length; pi++) {
      const protocol = PROTOCOLS[pi];
      const t = allTables[pi];
      if (!t) continue;
      for (const r of t.slice(1)) {
        if (r.length < 10) continue;
        const rawName = cleanModelName(r[0].text);
        const score = num(r[9]?.text);
        if (!rawName || score === undefined) continue;

        let modelName = rawName;
        let setting: string = protocol;
        if (/^GPT-5\.4 Thinking$/i.test(rawName)) {
          modelName = 'GPT-5.4';
          setting = `${protocol}, thinking`;
        }

        const metrics: Record<string, number> = {};
        const cols: [string, number][] = [
          ['focusing', 1],
          ['anti_int', 2],
          ['counting', 3],
          ['shape_color', 4],
          ['chart', 5],
          ['ocr', 6],
          ['template_search', 7],
          ['math_logic', 8],
        ];
        for (const [k, idx] of cols) {
          const v = num(r[idx]?.text);
          if (v !== undefined) metrics[k] = v;
        }
        Object.assign(metrics, diffMap.get(`${rawName}||${protocol}`) ?? {});
        Object.assign(metrics, trajMap.get(`${rawName}||${protocol}`) ?? {});

        rows.push({
          model: guardSnapshot(modelName),
          setting,
          score,
          metrics,
        });
      }
    }
    if (!rows.length) throw new Error('No TWMI-Bench rows parsed');
    return rows;
  },
};

export default board;
