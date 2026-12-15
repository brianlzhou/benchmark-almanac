import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2505.03733';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const HARNESS_MAP: Record<string, string> = {
  'bolt.diy': 'Bolt.diy',
  openhands: 'OpenHands',
  aider: 'Aider',
};

export default {
  benchmark: 'webgen-bench',
  static: 'paper',
  harnesses: 'system',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from WebGen-Bench (arXiv:2505.03733, Tables 3 and 4), licensed under CC BY-NC-SA 4.0.',
  parts: {
    yesRate: { name: 'Yes Rate', group: 'Test Cases', unit: '%', better: 'higher' },
    partialRate: { name: 'Partial Rate', group: 'Test Cases', unit: '%', better: 'higher' },
    noRate: { name: 'No Rate', group: 'Test Cases', unit: '%', better: 'lower' },
    startFailed: { name: 'Start Failed Rate', group: 'Test Cases', unit: '%', better: 'lower' },
    contentPresentation: { name: 'Content Presentation', group: 'Instruction Category', unit: '%', better: 'higher' },
    userInteraction: { name: 'User Interaction', group: 'Instruction Category', unit: '%', better: 'higher' },
    dataManagement: { name: 'Data Management', group: 'Instruction Category', unit: '%', better: 'higher' },
    functionalTesting: { name: 'Functional Testing', group: 'Test Category', unit: '%', better: 'higher' },
    dataDisplayTesting: { name: 'Data Display Testing', group: 'Test Category', unit: '%', better: 'higher' },
    designValidationTesting: { name: 'Design Validation Testing', group: 'Test Category', unit: '%', better: 'higher' },
  },
  stats: {
    appearanceScore: { name: 'Appearance Score (1 to 5)', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall UI-agent test accuracy (%) across 101 website-generation instructions and 667 test cases for three coding agent harnesses (Bolt.diy, OpenHands, and Aider) in Table 3 of WebGen-Bench (arXiv:2505.03733), with test-case pass rates and Table 4 category accuracies in parts and visual Appearance Score in stats. Higher is better. Undated Claude-3.5-Sonnet, DeepSeek-R1, DeepSeek-V3, and GPT-4o snapshots are guarded.',
  aliases: {
    'o3-mini': 'o3-mini',
    'Qwen2.5-Coder-32B': 'qwen2-5-coder-32b-instruct',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table 3:\s*Evaluation of three powerful code-agent frameworks/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:\s*Category-wise evaluation results/i.test(t.caption));
    if (!t3) throw new Error('webgen-bench: Table 3 not found');

    const catByKey = new Map<string, number[]>();
    if (t4) {
      let h = '';
      for (const r of t4.rows.slice(2)) {
        const name = (r[0] ?? '').trim();
        const mappedH = HARNESS_MAP[name.toLowerCase()];
        if (mappedH) {
          h = mappedH;
          continue;
        }
        if (!h || !name) continue;
        const nums = r.slice(1, 7).map((c) => firstNum(c));
        if (nums.every((v): v is number => v !== undefined)) {
          catByKey.set(`${h}::${name.toLowerCase()}`, nums);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    let currentHarness = '';
    for (const r of t3.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const mappedH = HARNESS_MAP[name.toLowerCase()];
      if (mappedH) {
        currentHarness = mappedH;
        continue;
      }
      if (!currentHarness || !name) continue;
      const yesRate = firstNum(r[1]);
      const partialRate = firstNum(r[2]);
      const noRate = firstNum(r[3]);
      const startFailed = firstNum(r[4]);
      const acc = firstNum(r[5]);
      const appearanceScore = firstNum(r[6]);
      if (acc === undefined || yesRate === undefined || partialRate === undefined || noRate === undefined || startFailed === undefined) {
        continue;
      }
      const metrics: Record<string, number> = { yesRate, partialRate, noRate, startFailed };
      if (appearanceScore !== undefined) metrics.appearanceScore = appearanceScore;
      const cats = catByKey.get(`${currentHarness}::${name.toLowerCase()}`);
      if (cats) {
        metrics.contentPresentation = cats[0];
        metrics.userInteraction = cats[1];
        metrics.dataManagement = cats[2];
        metrics.functionalTesting = cats[3];
        metrics.dataDisplayTesting = cats[4];
        metrics.designValidationTesting = cats[5];
      }
      rows.push({
        model: guardSnapshot(name),
        harness: currentHarness,
        score: acc,
        metrics,
      });
    }
    if (rows.length !== 16) throw new Error(`webgen-bench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
