import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.21106';

function mapModel(raw: string): { model: string; suffix?: string } {
  const s = cleanLtxCell(raw).replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  if (/^pplx-sonar$/i.test(s)) return { model: 'sonar' };
  if (/^pplx-sonar\s*-reasoning$/i.test(s)) return { model: 'Perplexity Sonar Reasoning' };
  if (/^Gemini-2\.5\s*flash-grounding$/i.test(s)) {
    return { model: guardSnapshot('Gemini-2.5-Flash'), suffix: 'Google Search grounding' };
  }
  if (/^Gemini-2\.5\s*pro-grounding$/i.test(s)) {
    return { model: guardSnapshot('Gemini-2.5-Pro'), suffix: 'Google Search grounding' };
  }
  if (/^gpt-4o-search$/i.test(s)) return { model: 'gpt-4o-search-preview-2025-03-11' };
  if (/^o3-search$/i.test(s)) return { model: 'o3', suffix: 'web search' };
  return { model: s };
}

function mapConfig(hist: string, qa: string, sel: string, ctx: string): string {
  if (hist === '✗') return 'No history';
  if (qa === '✗') return 'Static profile';
  if (sel === '✗') return 'Dynamic profile';
  if (/^Raw$/i.test(ctx)) return 'Selected raw history';
  return 'Selected dynamic profile';
}

export default {
  benchmark: 'bespoke-personalization',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BESPOKE (arXiv:${ARXIV}, Table 4), licensed under CC BY-NC-ND 4.0.`,
  parts: {
    needAlign: { name: 'Need Alignment', unit: 'score', better: 'higher' },
    contentDepth: { name: 'Content Depth', unit: 'score', better: 'higher' },
    tone: { name: 'Tone', unit: 'score', better: 'higher' },
    style: { name: 'Style', unit: 'score', better: 'higher' },
    recall: { name: 'Gold Information Recall', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average personalization and information coverage score (0 to 100 scale) across five user-context configurations from Table 4 of BESPOKE (arXiv:2509.21106), with Need Alignment, Content Depth, Tone, Style, and Recall in parts. Higher is better. User-context configurations are recorded in setting, gpt-4o-search maps to its sole snapshot gpt-4o-search-preview-2025-03-11, and undated Gemini 2.5 Flash and Gemini 2.5 Pro are guarded.',
  aliases: {
    sonar: 'sonar',
    'gpt-4o-search-preview-2025-03-11': 'gpt-4o-search-preview-2025-03-11',
    o3: 'o3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 4\b/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('Need Align.')),
    );
    if (!t) throw new Error('bespoke-personalization: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 11) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const hist = cleanLtxCell(r[1]);
      const qa = cleanLtxCell(r[2]);
      const sel = cleanLtxCell(r[3]);
      const ctx = cleanLtxCell(r[4]);
      const nums = r.slice(5, 11).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const mapped = mapModel(rawModel);
      const cfg = mapConfig(hist, qa, sel, ctx);
      rows.push({
        model: mapped.model,
        setting: mapped.suffix ? `${cfg}, ${mapped.suffix}` : cfg,
        score: v[5],
        metrics: {
          needAlign: v[0],
          contentDepth: v[1],
          tone: v[2],
          style: v[3],
          recall: v[4],
        },
      });
    }
    if (rows.length !== 30) {
      throw new Error(`bespoke-personalization: expected 30 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
