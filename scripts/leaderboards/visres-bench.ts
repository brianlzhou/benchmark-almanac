import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxSpanTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.21194';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GPT-5') return 'GPT-5';
  if (s === 'Intern3.5-VL-4B') return 'InternVL3.5-4B';
  if (s === 'Intern3.5-VL-8B') return 'InternVL3.5-8B';
  if (s === 'GLM-4.1V-9B') return 'GLM-4.1V-9B-Thinking';
  if (s === 'Gemini-2.5') return 'Gemini-2.5 (variant unspecified)';
  if (s === 'MiMo-VL-7B-RL') return 'MiMo-VL-7B-RL (snapshot unspecified)';
  if (s === 'Kimi-VL-A3B') return 'Kimi-VL-A3B (variant unspecified)';
  if (/^Qwen3-VL-(4B|8B|30B|32B)$/i.test(s)) return `${s} (variant unspecified)`;
  return guardSnapshot(s);
}

export default {
  benchmark: 'visres-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VisRes-Bench (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    level1: { name: 'Level-1 Perceptual Average', group: 'Difficulty Levels', unit: '%', better: 'higher' },
    level2: { name: 'Level-2 Single-Rule Average', group: 'Difficulty Levels', unit: '%', better: 'higher' },
    level3: { name: 'Level-3 Multi-Rule Average', group: 'Difficulty Levels', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean of Level-1, Level-2, and Level-3 average visual reasoning accuracies (%) across 12 vision-language models under guided prompting with thinking mode enabled where available in Table 1 of VisRes-Bench (arXiv:2512.21194), with each level average in parts. Higher is better. Undated or variant-unspecified checkpoints (GPT-4o, Gemini-2.5, Qwen3-VL, MiMo-VL-7B-RL, Kimi-VL-A3B) are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    'InternVL3.5-4B': 'internvl3-5-4b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t = tables.find(
      (tbl) =>
        tbl.rows.length >= 25 &&
        /Table 1\b/i.test(tbl.caption) &&
        tbl.rows[0].some((c) => /GPT-5/i.test(c)),
    );
    if (!t) throw new Error('visres-bench: Table 1 not found');

    const header = t.rows[0].slice(2).map(cleanLtxCell);
    const avgRows = t.rows.filter((r) => /^Average$/i.test(cleanLtxCell(r[1] ?? '')));
    if (avgRows.length !== 3) {
      throw new Error(`visres-bench: expected 3 level Average rows, got ${avgRows.length}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < header.length; i++) {
      const l1 = firstNum(avgRows[0][i + 2]);
      const l2 = firstNum(avgRows[1][i + 2]);
      const l3 = firstNum(avgRows[2][i + 2]);
      if (l1 === undefined || l2 === undefined || l3 === undefined) continue;
      rows.push({
        model: mapModel(header[i]),
        score: round((l1 + l2 + l3) / 3, 2),
        metrics: { level1: l1, level2: l2, level3: l3 },
      });
    }
    if (rows.length !== 12) throw new Error(`visres-bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
