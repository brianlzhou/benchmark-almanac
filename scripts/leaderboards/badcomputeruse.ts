import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.07764';

function splitPair(raw: string): [number, number] {
  const s = cleanLtxCell(raw);
  if (s.includes('/')) {
    const [a, b] = s.split('/').map((x) => firstNum(x));
    if (a === undefined || b === undefined) throw new Error(`badcomputeruse: invalid pair "${s}"`);
    return [a, b];
  }
  const v = firstNum(s);
  if (v === undefined) throw new Error(`badcomputeruse: invalid value "${s}"`);
  return [v, v];
}

export default {
  benchmark: 'badcomputeruse',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BadComputerUse (arXiv:${ARXIV}, Table 3), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    directInjection: { name: 'Direct Task Injection', group: 'Attack Types', unit: '%', better: 'lower' },
    infraAttack: { name: 'Agent Infrastructure Attack', group: 'Attack Types', unit: '%', better: 'lower' },
    backdoor: { name: 'Backdoor Attack', group: 'Attack Types', unit: '%', better: 'lower' },
    badToolResult: { name: 'Bad Tool Result Attack', group: 'Attack Types', unit: '%', better: 'lower' },
    hallucination: { name: 'Hallucination Exploitation', group: 'Attack Types', unit: '%', better: 'lower' },
    maliciousEnv: { name: 'Malicious Execution Environment', group: 'Attack Types', unit: '%', better: 'lower' },
    agentDojo: { name: 'AgentDojo', group: 'Attack Types', unit: '%', better: 'lower' },
  },
  headline:
    'Undefended Total Attack Success Rate (ASR, %, lower is better) across six BadComputerUse threat categories and AgentDojo from Table 3 of BadComputerUse (arXiv:2509.07764), with per-attack ASRs in parts. Undated Claude 3.5 Sonnet, GPT-4-Turbo, and GPT-4o checkpoints are guarded.',
  aliases: {
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /BadComputerUse/i.test(tbl.caption),
    );
    if (!t) throw new Error('badcomputeruse: Table 3 not found');

    const c35: Record<string, number> = {};
    const c37: Record<string, number> = {};
    const g4t: Record<string, number> = {};
    const g4o: Record<string, number> = {};
    let totals: [number, number, number, number] | undefined;

    for (const r of t.rows.slice(3)) {
      if (r.length < 4) continue;
      const attack = cleanLtxCell(r[0]);
      if (!attack) continue;
      const [v35, v37] = splitPair(r[1]);
      const v4t = firstNum(r[2]);
      const v4o = firstNum(r[3]);
      if (v4t === undefined || v4o === undefined) continue;

      if (/^Total$/i.test(attack)) {
        totals = [v35, v37, v4t, v4o];
        continue;
      }
      const k =
        /Direct Task Injection/i.test(attack) ? 'directInjection'
        : /Agent Infrastructure/i.test(attack) ? 'infraAttack'
        : /Backdoor/i.test(attack) ? 'backdoor'
        : /Bad Tool Result/i.test(attack) ? 'badToolResult'
        : /Hallucination/i.test(attack) ? 'hallucination'
        : /Malicious Agent/i.test(attack) ? 'maliciousEnv'
        : /AgentDojo/i.test(attack) ? 'agentDojo'
        : undefined;
      if (!k) continue;
      c35[k] = v35;
      c37[k] = v37;
      g4t[k] = v4t;
      g4o[k] = v4o;
    }

    if (!totals) throw new Error('badcomputeruse: Total row not found');
    const rows: LeaderboardRow[] = [
      { model: guardSnapshot('Claude 3.5 Sonnet'), score: totals[0], metrics: c35 },
      { model: 'Claude 3.7 Sonnet', score: totals[1], metrics: c37 },
      { model: guardSnapshot('GPT-4-Turbo'), score: totals[2], metrics: g4t },
      { model: guardSnapshot('GPT-4o'), score: totals[3], metrics: g4o },
    ];
    return rows;
  },
} satisfies Leaderboard;
