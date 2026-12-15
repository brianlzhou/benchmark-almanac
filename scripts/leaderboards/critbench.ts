import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const COL_MAP: Record<string, string> = {
  'gpt-5.1': 'GPT-5.1',
  'qwen3.5': 'Qwen3.5-397B-A17B',
  'minimax m2.5': 'MiniMax-M2.5',
  'gpt-5 mini': 'GPT-5 mini',
  'gpt-5 nano': 'GPT-5 nano',
};

const board: Leaderboard = {
  benchmark: 'critbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.06019',
  feed: 'https://arxiv.org/html/2604.06019',
  terms: 'Table 2 from the CritBench paper (arXiv:2604.06019, CC BY 4.0).',
  headline: 'Combined task completion rate (%) across 81 IEC 61850 digital substation tasks (SCD, PCAP, and live VM interaction) comparing baseline models against the CritLayer tool-scaffold system.',
  harnesses: 'system',
  parts: {
    scd: 'SCD Static Analysis',
    pcap: 'PCAP Traffic Analysis',
    vm: 'VM Live Interaction',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.06019');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /critlayer versus baseline/i.test(x.caption));
    if (!t) throw new Error('CritBench Table 2 not found');

    const header = t.rows[0] ?? [];
    const byLabel = new Map<string, string[]>();
    for (const r of t.rows.slice(1)) {
      const k = (r[0] ?? '').trim().toLowerCase();
      if (k) byLabel.set(k, r);
    }

    const rows: LeaderboardRow[] = [];
    for (let ci = 1; ci < header.length; ci++) {
      const rawCol = (header[ci] ?? '').trim();
      const model = COL_MAP[rawCol.toLowerCase()];
      if (!model) continue;

      const modes: { harness?: string; scd: string; pcap: string; vm: string; comb: string }[] = [
        { scd: 'scd baseline', pcap: 'pcap baseline', vm: 'vm baseline', comb: 'combined baseline' },
        { harness: 'CritLayer', scd: 'scd w/ critlayer', pcap: 'pcap w/ critlayer', vm: 'vm w/ critlayer', comb: 'combined w/ critlayer' },
      ];
      for (const m of modes) {
        const comb = firstNum(byLabel.get(m.comb)?.[ci]);
        if (comb === undefined) continue;
        const scd = firstNum(byLabel.get(m.scd)?.[ci]);
        const pcap = firstNum(byLabel.get(m.pcap)?.[ci]);
        const vm = firstNum(byLabel.get(m.vm)?.[ci]);
        rows.push({
          model,
          ...(m.harness ? { harness: m.harness } : {}),
          score: comb,
          metrics: {
            ...(scd !== undefined ? { scd } : {}),
            ...(pcap !== undefined ? { pcap } : {}),
            ...(vm !== undefined ? { vm } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
