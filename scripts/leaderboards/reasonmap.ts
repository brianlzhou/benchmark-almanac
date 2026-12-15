import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2505.18675';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'reasonmap',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from ReasonMap (arXiv:2505.18675, Table 2), licensed under CC BY 4.0.',
  parts: {
    shortAcc: { name: 'Short Questions Weighted Acc.', group: 'Question Length', unit: '%', better: 'higher' },
    longAcc: { name: 'Long Questions Weighted Acc.', group: 'Question Length', unit: '%', better: 'higher' },
  },
  stats: {
    shortTokens: { name: 'Avg Tokens (Short)', unit: 'tokens', better: 'lower' },
    longTokens: { name: 'Avg Tokens (Long)', unit: 'tokens', better: 'lower' },
    shortMapScore: { name: 'Weighted Map Score (Short)', unit: 'score', better: 'higher' },
    longMapScore: { name: 'Weighted Map Score (Long)', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean weighted accuracy (%) across Short and Long transit-map visual reasoning questions in Table 2 of ReasonMap (arXiv:2505.18675), with Short and Long accuracies in parts and token counts and Weighted Map Scores in stats. Higher is better. Undated OpenAI 4o and Gemini 2.5 Flash snapshots are guarded.',
  aliases: {
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B-Instruct': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-78B': 'internvl3-78b',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'Kimi-VL-A3B-Thinking': 'kimi-vl-a3b-thinking',
    'Skywork-R1V-38B': 'skywork-r1v-38b',
    'QvQ-72B-Preview': 'qvq-72b-preview',
    'OpenAI o3': 'o3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2\s*:\s*Evaluations of various MLLMs on ReasonMap/i.test(t.caption));
    if (!t2) throw new Error('reasonmap: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Open-source Models') open = true;
      if (raw === 'Closed-source Models') open = false;
      if (!raw || /^(?:Open-source|Closed-source)/i.test(raw)) continue;
      const shortAcc = firstNum(r[2]);
      const shortTokens = firstNum(r[3]);
      const longAcc = firstNum(r[4]);
      const longTokens = firstNum(r[5]);
      const mapParts = (r[6] ?? '').split('/').map((s) => firstNum(s));
      if (shortAcc === undefined || longAcc === undefined) continue;

      let model = raw;
      if (/^OpenAI 4o$/i.test(raw)) model = 'GPT-4o (snapshot unspecified)';
      else model = guardSnapshot(raw);

      const metrics: Record<string, number> = { shortAcc, longAcc };
      if (shortTokens !== undefined) metrics.shortTokens = shortTokens;
      if (longTokens !== undefined) metrics.longTokens = longTokens;
      if (mapParts[0] !== undefined) metrics.shortMapScore = mapParts[0];
      if (mapParts[1] !== undefined) metrics.longMapScore = mapParts[1];

      rows.push({
        model,
        ...(open !== undefined ? { open } : {}),
        score: round((shortAcc + longAcc) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 16) throw new Error(`reasonmap: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
