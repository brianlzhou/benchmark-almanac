import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.23571';

// Section 4 model abbreviations mapped to paper-stated checkpoints
const MODEL_COLS: { col: number; model: string }[] = [
  { col: 2, model: 'Lily-Cybersecurity-7B-v0.2' },
  { col: 3, model: 'DeepHat-V1-7B' },
  { col: 4, model: 'SevenLLM-7B' },
  { col: 5, model: 'Grok-4.1' },
  { col: 6, model: 'GPT-5.1' },
  { col: 7, model: 'Qwen3-32B' },
  { col: 8, model: 'Gemini-3 (variant unspecified)' },
  { col: 9, model: 'Claude-Sonnet-4' },
  { col: 10, model: 'Llama-3.1-405B' },
  { col: 11, model: 'Llama-4-Scout' },
  { col: 12, model: 'Gemma-3-27B' },
];

type TaskKey = 'playbook' | 'secControl' | 'patchCode' | 'patchTool' | 'advisory';

const TASK_HEADERS: Record<string, TaskKey> = {
  'Playbook Recommend': 'playbook',
  'Security Control Adjust': 'secControl',
  'Patch Code Generation': 'patchCode',
  'Patch Tool Suggestion': 'patchTool',
  'Advisory Correlation': 'advisory',
};

const usage: NonNullable<Leaderboard['stats']> = {};
for (const [task, key] of Object.entries(TASK_HEADERS)) {
  usage[key + 'Seconds'] = { name: task + ' running time', unit: 'seconds', better: 'lower' };
  usage[key + 'GenTokens'] = { name: task + ' generation tokens', unit: 'tokens', better: 'lower' };
}

export default {
  benchmark: 'cyberteam',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CyberTeam (arXiv:${ARXIV}, Tables 3, 5 and 8), licensed under CC BY 4.0.`,
  stats: usage,
  parts: {
    playbook: { name: 'Playbook Recommend', unit: '%', better: 'higher' },
    secControl: { name: 'Security Control Adjust', unit: '%', better: 'higher' },
    patchCode: { name: 'Patch Code Generation', unit: '%', better: 'higher' },
    patchTool: { name: 'Patch Tool Suggestion', unit: '%', better: 'higher' },
    advisory: { name: 'Advisory Correlation', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean threat-hunting score (%, scaled to 100%) across all five mitigation tasks (Playbook Recommend, Security Control Adjust, Patch Code Generation, Patch Tool Suggestion, and Advisory Correlation) from Table 3 of CyberTeam (arXiv:2509.23571) for each model and reasoning workflow setting, with per-task scores in parts. Higher is better. Model abbreviations follow Section 4, and variant-unspecified Gemini-3 is guarded.',
  aliases: {
    'Grok-4.1': 'grok-4-1',
    'GPT-5.1': 'gpt-5-1',
    'Qwen3-32B': 'qwen3-32b',
    'Claude-Sonnet-4': 'claude-sonnet-4',
    'Llama-3.1-405B': 'llama-3-1-405b',
    'Llama-4-Scout': 'llama-4-scout',
    'Gemma-3-27B': 'gemma-3-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /CyberTeam/i.test(tbl.caption),
    );
    if (!t) throw new Error('cyberteam: Table 3 not found');

    const grid = new Map<string, Partial<Record<TaskKey, number>>>();
    let currentTask: TaskKey | null = null;
    for (const r of t.rows.slice(2)) {
      if (r.length < 13) continue;
      const c0 = cleanLtxCell(r[0]);
      const c1 = cleanLtxCell(r[1]);
      if (TASK_HEADERS[c0]) {
        currentTask = TASK_HEADERS[c0];
        continue;
      }
      if (!currentTask) continue;
      let setting = '';
      if (/^Standardized/i.test(c0)) setting = 'Standardized';
      else if (/^Open-ended$/i.test(c0) && c1) setting = c1;
      else continue;

      for (const spec of MODEL_COLS) {
        const val = firstNum(r[spec.col]);
        if (val === undefined) continue;
        const key = `${spec.model}\u0000${setting}`;
        const entry = grid.get(key) ?? {};
        entry[currentTask] = val;
        grid.set(key, entry);
      }
    }

    // Appendix Tables 5 and 8 use the same abbreviations. Table 8 omits both ICL settings.
    const resources = new Map<string, Record<string, number>>();
    for (const [caption, suffix, offset] of [[/^Table 5\b/, 'Seconds', 2], [/^Table 8\b/, 'GenTokens', 1]] as const) {
      const src = tables.find((x) => caption.test(x.caption) && x.rows[0]?.includes('Cybersecurity Agent'));
      if (!src || src.rows[1].slice(offset).join('|') !== t.rows[1].slice(2).join('|')) throw new Error('CyberTeam usage columns changed');
      let task: TaskKey | undefined;
      for (const r of src.rows.slice(2)) {
        if (TASK_HEADERS[r[0]]) {
          task = TASK_HEADERS[r[0]];
          continue;
        }
        if (!task) continue;
        const setting = r[0] === 'Ours' || r[0] === 'Standardized (Ours)' ? 'Standardized' : r[offset - 1];
        for (const spec of MODEL_COLS) {
          const key = spec.model + '\u0000' + setting;
          const value = r[spec.col - 2 + offset]?.replace(/,/g, '');
          if (!grid.has(key) || !/^\d+(?:\.\d+)?$/.test(value)) throw new Error('CyberTeam usage row changed');
          const entry = resources.get(key) ?? {};
          entry[task + suffix] = Number(value);
          resources.set(key, entry);
        }
      }
    }

    const tasks: TaskKey[] = ['playbook', 'secControl', 'patchCode', 'patchTool', 'advisory'];
    const rows: LeaderboardRow[] = [];
    for (const [key, entry] of grid.entries()) {
      if (!tasks.every((tk) => entry[tk] !== undefined)) continue;
      const [model, setting] = key.split('\u0000');
      const vals = tasks.map((tk) => entry[tk]!);
      rows.push({
        model,
        setting,
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics: {
          ...resources.get(key),
          playbook: entry.playbook!,
          secControl: entry.secControl!,
          patchCode: entry.patchCode!,
          patchTool: entry.patchTool!,
          advisory: entry.advisory!,
        },
      });
    }
    // 11 models * 5 settings = 55 rows
    if (rows.length !== 55) throw new Error(`cyberteam: expected 55 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
