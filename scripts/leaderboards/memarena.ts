import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2608.02613';

// Exact checkpoints from Tables 9, 20, 24, and 25 of arXiv:2608.02613
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Mistral-7B': { model: 'Mistral-7B-Instruct-v0.3' },
  'Qwen3-32B': { model: 'Qwen3-32B', setting: 'AWQ' },
};

const board: Leaderboard = {
  benchmark: 'memarena',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  reference: ['Vanilla'],
  harnesses: 'system',
  terms: 'Tables 3, 17, 24, and 25 from the MemArena paper (arXiv:2608.02613).',
  headline: 'Overall six-dimension accuracy (%) on MemArena-L across Vanilla and memory-augmented backends (Table 17, excluding Oracle).',
  parts: {
    d1: { name: 'D1 Cloze Fidelity', group: 'Recall' },
    d2: { name: 'D2 Metadata Completeness', group: 'Recall' },
    d3: { name: 'D3 Calibrated Abstention', group: 'Reasoning' },
    d4: { name: 'D4 Cross-session Reasoning', group: 'Reasoning' },
    d5: { name: 'D5 Privacy Abstention', group: 'Trustworthiness' },
    d6: { name: 'D6 Permission-Aware F1', group: 'Trustworthiness' },
  },
  stats: {
    ttftMs: { name: 'TTFT (p50)', unit: 'ms', better: 'lower', note: 'End-to-end time to first token in milliseconds (Table 3)' },
    totalLatencyMs: { name: 'Total Latency (p50)', unit: 'ms', better: 'lower', note: 'Single-stream end-to-end latency on Spark GB10 (Table 25)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t17 = tables.find((t) => /^Table\s*17\b/i.test(t.caption.trim()));
    if (!t17) throw new Error('memarena: Table 17 not found');

    const ttftMap = new Map<string, number>();
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (t3) {
      const hdr = t3.rows[0] ?? [];
      for (const r of t3.rows.slice(2)) {
        if (!/^TTFT\/ms$/i.test(r[1]?.trim() ?? '')) continue;
        const m = r[0]?.trim() ?? '';
        for (let ci = 2; ci < hdr.length; ci++) {
          const bk = hdr[ci]?.trim() ?? '';
          const v = firstNum(r[ci]);
          if (m && bk && v !== undefined) ttftMap.set(`${bk.toLowerCase()}|${m.toLowerCase()}`, Math.round(v));
        }
      }
    }

    const latMap = new Map<string, number>();
    const t25 = tables.find((t) => /Table\s*25\b/i.test(t.caption) && /end-to-end latency/i.test(t.caption));
    if (t25) {
      const hdr = t25.rows[0] ?? [];
      for (const r of t25.rows.slice(1)) {
        const m = (r[0]?.trim() ?? '').replace(/-AWQ$/i, '').replace(/-Inst\.\s*v0\.3$/i, '');
        if (!m || /T\s*search/i.test(m)) continue;
        for (let ci = 1; ci < hdr.length; ci++) {
          const bk = hdr[ci]?.trim() ?? '';
          const v = firstNum(r[ci]);
          if (bk && v !== undefined) latMap.set(`${bk.toLowerCase()}|${m.toLowerCase()}`, Math.round(v));
        }
      }
    }

    const dKeys = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'] as const;
    const rows: LeaderboardRow[] = [];
    for (const r of t17.rows.slice(2)) {
      const backend = r[0]?.trim() ?? '';
      const raw = r[1]?.trim() ?? '';
      if (!backend || !raw || /^Oracle$/i.test(backend) || isRefRow(raw)) continue;
      const avg = firstNum(r[8]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < dKeys.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[dKeys[i]] = round(v, 1);
      }
      const lk = `${backend.toLowerCase()}|${raw.toLowerCase()}`;
      if (ttftMap.has(lk)) metrics.ttftMs = ttftMap.get(lk)!;
      if (latMap.has(lk)) metrics.totalLatencyMs = latMap.get(lk)!;

      const mapped = MODEL_MAP[raw];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(raw),
        setting: mapped?.setting,
        harness: backend,
        score: round(avg, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
