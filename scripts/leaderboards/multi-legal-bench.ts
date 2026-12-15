import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-nac-tables.ts';

// Full model names from Table 3 of the paper
const MODEL_MAP: Record<string, string> = {
  'Maverick': 'Llama 4 Maverick',
  'Llama 3.3': 'Llama 3.3 70B',
  'Mistral L3': 'Mistral Large 3',
  'Nemotron S3': 'Nemotron Super 3',
  'Nova Pro': 'Amazon Nova Pro',
  'Qwen3 235B': 'Qwen3 235B',
  'Qwen3 32B': 'Qwen3 32B',
  'Sonnet 5': 'Claude Sonnet 5',
  'Haiku 4.5': 'Claude Haiku 4.5',
};

const board: Leaderboard = {
  benchmark: 'multi-legal-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.29738',
  feed: 'https://arxiv.org/html/2605.29738',
  terms: 'Per-cell accuracy table (with model specifications from Table 3) from the Multi-Legal-Bench paper (arXiv:2605.29738, CC BY 4.0).',
  headline: 'Macro-average accuracy across all twelve European legal classification cells under zero-shot and 3-shot prompting.',
  stats: {
    temporalChange: { name: 'Zero-shot accuracy change (pp)', unit: 'score', note: 'Table 9 compares decisions from 2025 onward with those through 2023, in percentage points.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.29738');
    const stripped = html.replace(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>[\s\S]*?<\/figure>/gi, '');
    const allTables = [...parseLtxTables(html), ...parseLtxTables(stripped)];
    const tbl = allTables.find((t) => t.rows.length >= 15 && t.rows[0]?.includes('FR CTC') && t.rows[0]?.includes('LT CCP'));
    if (!tbl) throw new Error('Multi-Legal-Bench 12-cell accuracy table not found');
    const temporal = allTables.find(t => /^Table 9\s*: Accuracy on decisions/.test(t.caption) && t.rows[0]?.[2] === '95% interval');
    if (!temporal) throw new Error('Missing Multi-Legal-Bench Table 9');
    function diagnostic(name: string) {
      const item = temporal!.rows.find(r => r[0] === name);
      const point = Number(item?.[1].replace(/\s/g, ''));
      const ci = item?.[2].replace(/\s/g, '').match(/^\[([+-]?[\d.]+),([+-]?[\d.]+)\]$/);
      if (!ci || !(+ci[1] <= point && point <= +ci[2])) throw new Error('Invalid temporal change for ' + name);
      return { temporalChange: point, temporalChangeLow: +ci[1], temporalChangeHigh: +ci[2] };
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(1)) {
      const rawName = r[0]?.trim() ?? '';
      const mode = r[1]?.trim() ?? '';
      if (!rawName || !/^(ZS|FS)$/i.test(mode) || isRefRow(rawName)) continue;
      const vals = r.slice(2, 14).map((c) => firstNum(c)).filter((x): x is number => x !== undefined);
      if (vals.length < 10) continue;
      const mean = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      const setting = mode.toUpperCase() === 'ZS' ? 'Zero-shot' : '3-shot';
      rows.push({
        ...(setting === 'Zero-shot' ? { metrics: diagnostic(rawName) } : {}),
        model: guardSnapshot(MODEL_MAP[rawName] ?? rawName),
        setting,
        score: mean,
      });
    }
    return rows;
  },
};

export default board;
