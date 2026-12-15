// MatQuant (arXiv:2612.15768) evaluates quantitative scientific figure reading across 800 figure-question pairs.
// Reads Table 4 (one-shot VLMs, coding/VLM agents, and the MatQuant Plan-Measure-Verify harness).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const URL = 'https://arxiv.org/abs/2612.15768';
const FEED = 'https://arxiv.org/html/2612.15768v1';

const HARNESS_PREFIXES = ['Codex', 'Claude Code', 'Visual Sketchpad', 'ReFocus', 'CharTool', 'MatQuant'];

function normalizeBackbone(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (s === 'GPT-6.1-Sol xhigh') return { model: 'GPT-6.1 Sol', setting: 'xhigh' };
  if (s === 'Opus-5.5 xhigh') return { model: 'Claude Opus 5.5', setting: 'xhigh' };
  if (s === 'Haiku 5.5') return { model: 'Claude Haiku 5.5' };
  if (s === 'Sonnet 5.5') return { model: 'Claude Sonnet 5.5' };
  return { model: s };
}

function parseEntry(label: string, isSystemSection: boolean): { model: string; harness?: string; setting?: string } {
  if (isSystemSection) {
    for (const h of HARNESS_PREFIXES) {
      const m = label.match(new RegExp(`^${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\(([^)]+)\\)$`));
      if (m) {
        return { harness: h, ...normalizeBackbone(m[1]) };
      }
    }
  }
  return { model: label };
}

const board: Leaderboard = {
  benchmark: 'matquant',
  static: 'paper',
  harnesses: 'system',
  url: URL,
  feed: FEED,
  terms: PAPER_TERMS,
  stats: {
    successTau4: { name: 'Success at tau/4', unit: '%', better: 'higher' },
    successTau10: { name: 'Success at tau/10', unit: '%', better: 'higher' },
    meanRelErr: { name: 'Mean relative error', unit: '%', better: 'lower' },
    p90RelErr: { name: 'P90 relative error', unit: '%', better: 'lower' },
    p99RelErr: { name: 'P99 relative error', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const t4 = tables.find(
      (g) => g.some((r) => r.includes('GPT-6 Luna')) && g.some((r) => r.includes('MatQuant (GPT-6.1 Terra)')),
    );
    if (!t4) throw new Error('MatQuant Table 4 not found');

    const rows: LeaderboardRow[] = [];
    let isSystem = false;
    for (const r of t4) {
      const label = (r[0] ?? '').trim();
      if (!label) continue;
      if (/^One-shot answer$/i.test(label)) {
        isSystem = false;
        continue;
      }
      if (/^(Coding \/ VLM agent|Our framework)$/i.test(label)) {
        isSystem = true;
        continue;
      }
      if (r.length < 7) continue;
      const score = num(r[1]);
      const successTau4 = num(r[2]);
      const successTau10 = num(r[3]);
      const meanRelErr = num(r[4]);
      const p90RelErr = num(r[5]);
      const p99RelErr = num(r[6]);
      if (score === undefined || /^Model$/i.test(label)) continue;

      const { model, harness, setting } = parseEntry(label, isSystem);
      const metrics: Record<string, number> = {};
      if (successTau4 !== undefined) metrics.successTau4 = successTau4;
      if (successTau10 !== undefined) metrics.successTau10 = successTau10;
      if (meanRelErr !== undefined) metrics.meanRelErr = meanRelErr;
      if (p90RelErr !== undefined) metrics.p90RelErr = p90RelErr;
      if (p99RelErr !== undefined) metrics.p99RelErr = p99RelErr;

      rows.push({ model, harness, setting, score, metrics });
    }
    return checked(rows, 20);
  },
};

export default board;
