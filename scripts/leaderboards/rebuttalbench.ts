import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.15715';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  o3: 'o3',
  'GPT-4.1': 'gpt-4-1',
  'GLM-4-9B': 'glm-4-9b-chat',
  'Llama-3.1-8B': 'llama-3-1-8b',
  'Qwen3-8B': 'qwen3-8b',
};

function mapRow(raw: string): { model: string; setting?: string; harness?: string } {
  if (/^Self-Refined$/i.test(raw)) return { model: 'GPT-4.1', setting: 'self-refined' };
  if (/^Strategy-Prompt$/i.test(raw)) return { model: 'GPT-4.1', setting: 'strategy-prompt' };
  if (/^TSR o3$/i.test(raw)) return { model: 'o3', harness: 'TSR' };
  if (/^TSR GPT4\.1$/i.test(raw)) return { model: 'GPT-4.1', harness: 'TSR' };
  if (/^(RebuttalFT|RebuttalAgent)$/i.test(raw)) return { model: raw };
  if (/^Qwen3-4B$/i.test(raw)) return { model: 'Qwen3-4B (variant unspecified)' };
  return { model: KNOWN[raw] ? raw : guardSnapshot(raw) };
}

export default {
  benchmark: 'rebuttalbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from RebuttalBench (arXiv:2601.15715, Table 2), licensed under CC BY-SA 4.0.',
  harnesses: 'system',
  parts: {
    rigor: { name: 'Experimental Rigor', group: 'Review Category' },
    soundness: { name: 'Methodological Soundness', group: 'Review Category' },
    significance: { name: 'Novelty & Significance', group: 'Review Category' },
    presentation: { name: 'Presentation & Clarity', group: 'Review Category' },
  },
  stats: {
    clarity: { name: 'Clarity (0-10)', unit: 'score', better: 'higher' },
    persuasiveness: { name: 'Persuasiveness (0-10)', unit: 'score', better: 'higher' },
    constructiveness: { name: 'Constructiveness (0-10)', unit: 'score', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => /^RebuttalAgent$/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('rebuttalbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Category|Metric)$/i.test(raw) || isRefRow(raw)) continue;
      if (/^Δ|Data Ablation|Training Ablation/i.test(raw)) break;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 13) continue;
      const [rC, rP, rCo, sC, sP, sCo, gC, gP, gCo, pC, pP, pCo, avg] = nums;
      const { model, setting, harness } = mapRow(raw);
      rows.push({
        model,
        score: avg,
        ...(setting ? { setting } : {}),
        ...(harness ? { harness } : {}),
        metrics: {
          rigor: round((rC + rP + rCo) / 3, 2),
          soundness: round((sC + sP + sCo) / 3, 2),
          significance: round((gC + gP + gCo) / 3, 2),
          presentation: round((pC + pP + pCo) / 3, 2),
          clarity: round((rC + sC + gC + pC) / 4, 2),
          persuasiveness: round((rP + sP + gP + pP) / 4, 2),
          constructiveness: round((rCo + sCo + gCo + pCo) / 4, 2),
        },
      });
    }
    if (rows.length !== 15) {
      throw new Error(`rebuttalbench: expected 15 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
