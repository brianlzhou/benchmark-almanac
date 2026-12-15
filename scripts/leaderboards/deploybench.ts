import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.3-Codex': 'GPT-5.3 Codex',
  'DeepSeek-V4-Pro': 'DeepSeek-V4-Pro',
  'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
  'Grok-4.20': 'Grok 4.20',
  'GPT-5.4-Mini': 'GPT-5.4 Mini',
};

const ROW_KEY_MAP: [RegExp, string][] = [
  [/All tasks/i, 'overall'],
  [/AI\/ML/i, 'aiMl'],
  [/Sci\.\s*Computing/i, 'sciComputing'],
  [/Systems/i, 'systems'],
  [/Easy/i, 'easy'],
  [/Medium/i, 'medium'],
  [/Hard/i, 'hard'],
  [/Legacy/i, 'legacy'],
  [/Recent/i, 'recent'],
];

const board: Leaderboard = {
  benchmark: 'deploybench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.707/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.707.pdf',
  terms: 'Tables 2 and 3 from the DeployBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall task success rate across all 51 research artifact deployment tasks under the OpenHands agent scaffold on DeployBench.',
  reference: ['OpenHands'],
  parts: {
    aiMl: { name: 'AI/ML', group: 'Category' },
    sciComputing: { name: 'Sci. Computing', group: 'Category' },
    systems: { name: 'Systems', group: 'Category' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
    legacy: { name: 'Legacy (<2020)', group: 'Repository age' },
    recent: { name: 'Recent (>=2020)', group: 'Repository age' },
  },
  stats: {
    steps: { name: 'Mean Steps', unit: 'count', better: 'lower' },
    totalTokens: { name: 'Mean Total Tokens', unit: 'millions', better: 'lower' },
    runtime: { name: 'Mean Runtime', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec2 = sliceBetween(text, /Breakdown\s+Group\s+#\s*Tasks/, /Table\s+2:\s*Task success rates/, 3000);
    const sec3 = sliceBetween(text, /Model\s+Success rate\s+Steps/, /Table\s+3:\s*Per-task token usage/, 3000);

    const headerLine = sec2.split(/\r?\n/)[0];
    const modelCols = ['GPT-5.3-Codex', 'DeepSeek-V4-Pro', 'Gemini-3.1-Pro', 'Grok-4.20', 'GPT-5.4-Mini'];
    for (const m of modelCols) {
      if (!headerLine.includes(m)) throw new Error(`DeployBench Table 2 missing column ${m}`);
    }

    const perModel: Record<string, Record<string, number>> = {};
    for (const m of modelCols) perModel[m] = {};

    for (const line of sec2.split(/\r?\n/)) {
      const pcts = [...line.matchAll(/(\d+\.\d+)%/g)].map((x) => Number(x[1]));
      if (pcts.length !== 5) continue;
      const entry = ROW_KEY_MAP.find(([re]) => re.test(line));
      if (!entry) continue;
      modelCols.forEach((m, i) => {
        perModel[m][entry[1]] = pcts[i];
      });
    }

    const extraStats = new Map<string, { steps: number; totalTokens: number; outputTokens: number; runtime: number }>();
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.-]+)\s+\d+\.\d+%\s+(\d+\.\d+)\s+(\d+\.\d+)M\s+\d+\.\d+M\s+(\d+\.\d+)K\s+\d+\.\d+M\s+\d+\.\d+M\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      extraStats.set(cleanCell(m[1]), {
        steps: Number(m[2]),
        totalTokens: Number(m[3]),
        outputTokens: Math.round(Number(m[4]) * 1000),
        runtime: Number(m[5]),
      });
    }

    return modelCols.map((raw) => {
      const vals = perModel[raw];
      if (vals.overall === undefined) throw new Error(`DeployBench missing overall score for ${raw}`);
      const metrics: Record<string, number> = {
        aiMl: vals.aiMl,
        sciComputing: vals.sciComputing,
        systems: vals.systems,
        easy: vals.easy,
        medium: vals.medium,
        hard: vals.hard,
        legacy: vals.legacy,
        recent: vals.recent,
      };
      const st = extraStats.get(raw);
      const row: LeaderboardRow = {
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        harness: 'OpenHands',
        score: vals.overall,
        metrics,
      };
      if (st) {
        row.tokens = st.outputTokens;
        metrics.steps = st.steps;
        metrics.totalTokens = st.totalTokens;
        metrics.runtime = st.runtime;
      }
      return row;
    });
  },
};

export default board;
