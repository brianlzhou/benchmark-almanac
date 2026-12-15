import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'GPT 4.1': 'GPT-4.1',
  'Qwen 3 Coder 480B': 'Qwen3-Coder-480B-A35B-Instruct',
  'Llama 3 405B': 'Llama-3.1-405B-Instruct',
};

function parseTrack(rowsIn: string[][]): Map<string, { acc: number; full?: number; buildFail?: number }> {
  const out = new Map<string, { acc: number; full?: number; buildFail?: number }>();
  let curBase = '';
  for (const r of rowsIn) {
    const raw = r[1]?.trim() ?? '';
    if (!raw || /^Model\s+Name/i.test(raw) || isRefRow(raw)) continue;
    const buildFail = firstNum(r[2]);
    const full = firstNum(r[5]);
    const acc = firstNum(r[6]);
    if (acc === undefined) continue;
    let name = raw;
    if (/^\+/.test(raw) && curBase) {
      const variant = raw.replace(/^\+\s*/, '').replace(/\s*\(Ours\)\s*$/i, '').replace(/\s+w\/\s+/gi, '-').replace(/\s+/g, '-').trim();
      name = curBase + '-' + variant;
    } else if (/\s+SFT$/i.test(raw)) {
      curBase = raw.replace(/\s+SFT$/i, '').replace(/\s+/g, '-').trim();
      name = curBase + '-SFT';
    } else {
      curBase = raw;
    }
    out.set(name, { acc, full, buildFail });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'webuiproof',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.02617',
  feed: 'https://arxiv.org/html/2610.02617',
  terms: 'Tables 2 and 3 from the WebUIProof paper (arXiv:2610.02617, CC BY 4.0).',
  headline: 'Mean UI-agent verified accuracy averaged across the General WebUI (Table 2) and 3D Simulation (Table 3) tracks, with per-track accuracy in parts.',
  parts: {
    generalWebui: { name: 'General WebUI Accuracy', unit: '%' },
    sim3d: { name: '3D Simulation Accuracy', unit: '%' },
  },
  stats: {
    generalFullComp: { name: 'General WebUI Full Completion', unit: '%' },
    generalBuildFail: { name: 'General WebUI Build Failure Rate', unit: '%', better: 'lower' },
    sim3dFullComp: { name: '3D Simulation Full Completion', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.02617');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /General WebUI/i.test(t.caption));
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /3D simulation/i.test(t.caption));
    if (!t2 || !t3) throw new Error('WebUIProof Tables 2 and 3 not found');
    const genMap = parseTrack(t2.rows);
    const d3Map = parseTrack(t3.rows);
    const rows: LeaderboardRow[] = [];
    for (const [name, g] of genMap) {
      const d3 = d3Map.get(name);
      if (!d3) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round((g.acc + d3.acc) / 2, 2),
        metrics: {
          generalWebui: g.acc,
          sim3d: d3.acc,
          ...(g.full !== undefined ? { generalFullComp: g.full } : {}),
          ...(g.buildFail !== undefined ? { generalBuildFail: g.buildFail } : {}),
          ...(d3.full !== undefined ? { sim3dFullComp: d3.full } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
