import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.36676';

export default {
  benchmark: 'openwsp',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OpenWSP (arXiv:${ARXIV}) HTML Tables 3 and 6.`,
  headline: 'OpenWSP mean weight-inspection and editing index (0 to 100, higher is better) across 168 evaluation cells from Table 6.',
  parts: {
    read: 'Read (43 cells)',
    edit: 'Edit (31 cells)',
    skill: 'Skill (94 cells)',
    oneStep: { name: 'One-step (4 cells)', unit: 'score', better: 'higher', group: 'Skill variants' },
  },
  stats: { solved: { name: 'Cells solved', unit: 'count', better: 'higher', note: 'Cells scoring 100 after rounding, out of 168.' } },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 6\b/i.test(x.caption) && /168 cells/i.test(x.caption));
    if (!t) throw new Error('openwsp: Table 6 not found');

    const skills = tables.find((x) => /^Table 3\b/i.test(x.caption) && /skill tasks/i.test(x.caption));
    const oneStep = skills?.rows.find((r) => r[0] === 'One-step (4)');
    if (!skills || !oneStep) throw new Error('OpenWSP one-step scores missing');
    const columns: Record<string, string> = {
      'GPT-6.1 Sol|high': 'Sol',
      'Claude Opus 5.5|high': 'Opus',
      'Claude Sonnet 5.5|high': 'Sonnet',
      'GPT-6.1 Terra|high': 'Terra',
      'Claude Haiku 5.5|high': 'Haiku',
      'GPT-6 Luna|high': 'Luna',
      'Qwen3.8-27B|thinking': 'Qwen-T',
      'MiniMax-M2.7|thinking': 'MiniMax',
      'DeepSeek-V4-Flash|thinking, high': 'DeepSeek',
      'Inkling 2 Mini|thinking, high': 'Inkling',
      'Qwen3.8-27B|no thinking': 'Qwen-N',
    };
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (name === 'Closed' || name === 'Open weights') {
        open = name === 'Open weights';
        continue;
      }
      if (!name || isRefRow(name) || /^(?:Closed|Open)$/i.test(name)) continue;
      const idx = firstNum(r[2]);
      if (idx === undefined) continue;
      const setting = (r[1] ?? '').trim() || undefined;
      const cost = firstNum(r[7]);
      const metrics: Record<string, number> = {};
      const col = skills.rows[0].indexOf(columns[name + '|' + setting]);
      const skillScore = firstNum(oneStep[col]);
      if (col < 1 || skillScore === undefined) throw new Error('No one-step score for ' + name + ' ' + setting);
      metrics.oneStep = skillScore;
      const interval = r[2].match(/\[(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]/);
      if (!interval) throw new Error('Missing OpenWSP 95% bootstrap interval');
      const solved = firstNum(r[6]);
      if (solved !== undefined) metrics.solved = solved;
      const rd = firstNum(r[3]); if (rd !== undefined) metrics.read = round(rd, 1);
      const ed = firstNum(r[4]); if (ed !== undefined) metrics.edit = round(ed, 1);
      const sk = firstNum(r[5]); if (sk !== undefined) metrics.skill = round(sk, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(idx, 1),
        trials: 1,
        low: Number(interval[1]),
        high: Number(interval[2]),
        ...(open !== undefined ? { open } : {}),
        ...(setting ? { setting } : {}),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`openwsp: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
