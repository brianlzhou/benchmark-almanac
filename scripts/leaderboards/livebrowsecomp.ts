import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.28721';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'livebrowsecomp',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from LiveBrowseComp (arXiv:2605.28721, Tables 3 and 5), licensed under CC BY 4.0.',
  parts: {
    movies: { name: 'Movies', group: 'Domains', unit: '%', better: 'higher' },
    entertainment: { name: 'Entertainment', group: 'Domains', unit: '%', better: 'higher' },
    sci_tech: { name: 'Science and Tech', group: 'Domains', unit: '%', better: 'higher' },
    sports: { name: 'Sports', group: 'Domains', unit: '%', better: 'higher' },
    society_culture: { name: 'Society and Culture', group: 'Domains', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average accuracy (avg@4, %) on LiveBrowseComp across five temporal web-search domains from Table 5 of arXiv:2605.28721 (released May 27, 2026). Higher is better. Paper predates the August 2026 DeepSeek-V4-Pro update, so DeepSeek V4 Pro maps to the April 2026 release. Variant-unspecified Seed 2.0 remains unlinked.',
  aliases: {
    'DeepSeek v3.2': 'deepseek-v3-2',
    'GLM 5.0': 'glm-5',
    'GLM 5.1': 'glm-5-1',
    'MiniMax M2.5': 'minimax-m2-5',
    'Kimi K2.5': 'kimi-k2-5',
    'Kimi K2.6': 'kimi-k2-6',
    'DeepSeek V4 Pro': 'deepseek-v4-pro',
    'GPT 5.4': 'gpt-5-4',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 5:\s*Per-domain accuracy on LiveBrowseComp/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT 5.4'),
    );
    if (!tbl) throw new Error('livebrowsecomp: Table 5 not found');

    const comparison = tables.find((t) => /^Table 3:/i.test(t.caption) && t.rows[1]?.[5] === 'LiveBrowseComp');
    if (!comparison) throw new Error('livebrowsecomp: Table 3 not found');
    const labels: Record<string, string> = { 'Kimi-K2.5': 'Kimi K2.5', 'Kimi-K2.6': 'Kimi K2.6' };
    const access = new Map<string, { open: boolean; params?: number; avg: number }>();
    let open: boolean | undefined;
    for (const [name, size, , , , value] of comparison.rows.slice(2)) {
      if (name === 'Open-source models' || name === 'Closed-source models') {
        open = name === 'Open-source models';
        continue;
      }
      if (open === undefined || !value || !Number.isFinite(Number(value))) continue;
      const m = size?.match(/^(\d+(?:\.\d+)?)([TB])$/);
      const params = m ? Number(m[1]) * (m[2] === 'T' ? 1000 : 1) : undefined;
      const key = labels[name] ?? name;
      if (access.has(key)) throw new Error('Duplicate LiveBrowseComp model: ' + key);
      access.set(key, { open, params, avg: Number(value) });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw === 'Model' || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [movies, entertainment, sciTech, sports, societyCulture, avg] = nums;
      const model = raw === 'Seed 2.0' ? 'Seed 2.0 (tier unspecified)' : raw;
      const meta = access.get(raw);
      if (!meta || meta.avg !== avg) throw new Error('LiveBrowseComp Table 3/5 mismatch: ' + raw);
      rows.push({
        model,
        open: meta.open,
        ...(meta.params !== undefined ? { params: meta.params } : {}),
        score: avg,
        metrics: {
          movies,
          entertainment,
          sci_tech: sciTech,
          sports,
          society_culture: societyCulture,
        },
      });
    }
    if (rows.length !== 11) throw new Error(`livebrowsecomp: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
