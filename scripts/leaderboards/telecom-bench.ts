import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.18025';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Qwen3-32B': 'qwen3-32b',
  'DeepSeek-V3.2': 'deepseek-v3-2',
  'GLM4.7': 'glm-4-7',
};

export default {
  benchmark: 'telecom-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TeleCom-Bench (arXiv:2605.18025, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    comprehension: { name: 'Comprehension Avg (4 Tasks)', group: 'Categories', unit: '%', better: 'higher' },
    application: { name: 'Application Avg (6 Tasks)', group: 'Categories', unit: '%', better: 'higher' },
    basic_theory: { name: 'Basic Theory', group: 'Tasks', unit: '%', better: 'higher' },
    wired_network: { name: 'Wired Network', group: 'Tasks', unit: '%', better: 'higher' },
    wireless_network: { name: 'Wireless Network', group: 'Tasks', unit: '%', better: 'higher' },
    core_network: { name: 'Core Network', group: 'Tasks', unit: '%', better: 'higher' },
    intent_rec: { name: 'Intent Recognition', group: 'Tasks', unit: '%', better: 'higher' },
    entity_ext: { name: 'Entity Extraction', group: 'Tasks', unit: '%', better: 'higher' },
    event_verif: { name: 'Event Verification', group: 'Tasks', unit: '%', better: 'higher' },
    tool_inv: { name: 'Tool Invocation', group: 'Tasks', unit: '%', better: 'higher' },
    root_cause: { name: 'Root Cause Diagnosis', group: 'Tasks', unit: '%', better: 'higher' },
    solution_gen: { name: 'Solution Generation', group: 'Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Mean accuracy (%) across all 10 telecommunications comprehension and application tasks from Table 2 of TeleCom-Bench (arXiv:2605.18025). Higher is better. Unspecified snapshots (Qwen3-235B, Gemini2.5, Grok4.1, Doubao-pro, Kimi K2) remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*\.\s*Main Results on TeleCom-Bench/i.test(t.caption) &&
        t.rows.some((r) => r.includes('Qwen3-32B')),
    );
    if (!tbl) throw new Error('telecom-bench: Table 2 not found');

    const hdr = tbl.rows.find((r) => r.includes('Qwen3-32B'));
    if (!hdr) throw new Error('telecom-bench: header row not found');
    const modelNames = hdr.slice(2).map((s) => s.trim()).filter(Boolean);
    if (modelNames.length !== 8) {
      throw new Error(`telecom-bench: expected 8 model columns, got ${modelNames.length}`);
    }

    const taskKeys: Record<string, string> = {
      'Basic Theory': 'basic_theory',
      'Wired Network': 'wired_network',
      'Wireless Network': 'wireless_network',
      'Core Network': 'core_network',
      'Intent Recognition': 'intent_rec',
      'Entity Extraction': 'entity_ext',
      'Event Verification': 'event_verif',
      'Tool Invocation': 'tool_inv',
      'Root Cause Diagnosis': 'root_cause',
      'Solution Generation': 'solution_gen',
    };

    const perModel: Record<string, Record<string, number>> = {};
    for (const m of modelNames) perModel[m] = {};

    for (const r of tbl.rows) {
      const tName = Object.keys(taskKeys).find((k) => r.some((c) => c.trim() === k));
      if (!tName) continue;
      const idx = r.findIndex((c) => c.trim() === tName);
      const nums = r.slice(idx + 1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length !== modelNames.length) continue;
      const key = taskKeys[tName];
      for (let i = 0; i < modelNames.length; i++) {
        perModel[modelNames[i]][key] = nums[i];
      }
    }

    const compKeys = ['basic_theory', 'wired_network', 'wireless_network', 'core_network'];
    const appKeys = ['intent_rec', 'entity_ext', 'event_verif', 'tool_inv', 'root_cause', 'solution_gen'];
    const avgOf = (obj: Record<string, number>, ks: string[]) =>
      round(ks.reduce((s, k) => s + obj[k], 0) / ks.length, 2);

    const rows: LeaderboardRow[] = [];
    for (const raw of modelNames) {
      const m = perModel[raw];
      if (Object.keys(m).length !== 10) continue;
      let model = raw;
      if (!KNOWN[raw]) {
        if (/^(Gemini2\.5|Grok4\.1|Doubao-pro|Qwen3-235B)$/i.test(raw)) {
          model = `${raw} (variant unspecified)`;
        } else {
          model = guardSnapshot(raw);
        }
      }
      rows.push({
        model,
        score: avgOf(m, [...compKeys, ...appKeys]),
        metrics: {
          ...m,
          comprehension: avgOf(m, compKeys),
          application: avgOf(m, appKeys),
        },
      });
    }
    if (rows.length !== 8) throw new Error(`telecom-bench: expected 8 model rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
