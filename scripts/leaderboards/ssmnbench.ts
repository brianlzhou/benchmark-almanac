import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseAllTables, round } from '../lib/boards/np-ax4-tables.ts';

// Paper Appendix 0.G.4 specifies gpt-5.2-2025-12-11, gemini-2.5-pro, gemini-2.5-flash; refs [3, 64, 66] identify Qwen2.5-VL, InternVL3.5, DeepSeek-VL2.
const MODEL_MAP: Record<string, string> = {
  'GPT-5.2': 'gpt-5.2-2025-12-11',
  'Gemini-2.5- Flash': 'Gemini-2.5-Flash',
  'Gemini-2.5- Pro': 'Gemini-2.5-Pro',
  'InternVL3.5- 38B': 'InternVL3.5-38B',
  'InternVL3.5- 78B': 'InternVL3.5-78B',
  'InternVL35-4B': 'InternVL3.5-4B',
  'InternVL35-14B': 'InternVL3.5-14B',
  'Qwen2.5-7B': 'Qwen2.5-VL-7B',
  'Qwen2.5-32B': 'Qwen2.5-VL-32B',
  'Qwen2.5-72B': 'Qwen2.5-VL-72B',
  'Qwen3-4B': 'Qwen3-VL-4B-Instruct',
  'Qwen3-8B': 'Qwen3-VL-8B-Instruct',
  'Qwen3-32B': 'Qwen3-VL-32B-Instruct',
  'DeepSeek-Tiny': 'DeepSeek-VL2-Tiny',
  'DeepSeek-Small': 'DeepSeek-VL2-Small',
};

const board: Leaderboard = {
  benchmark: 'ssmnbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.25634',
  feed: 'https://arxiv.org/html/2606.25634',
  terms: 'Tables 3 and 7 from the SSMNBench paper (arXiv:2606.25634, CC BY 4.0).',
  headline: 'Unweighted mean of Single-View Sufficiency (SVS) and Multi-View Necessity (MVN) accuracies under the +0 ground-truth views setting.',
  parts: {
    svs: { name: 'Single-View Sufficiency', group: 'Split' },
    mvn: { name: 'Multi-View Necessity', group: 'Split' },
  },
  stats: {
    svsPlus1: { name: 'SVS (+1 distractor view)', unit: '%', better: 'higher' },
    mvnPlus1: { name: 'MVN (+1 distractor view)', unit: '%', better: 'higher' },
    svsPlus2: { name: 'SVS (+2 distractor views)', unit: '%', better: 'higher' },
    mvnPlus2: { name: 'MVN (+2 distractor views)', unit: '%', better: 'higher' },
    distractionDecay: { name: 'Distraction decay rate', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.25634');
    const tables = parseAllTables(html);
    const mainTables = tables.filter(
      (t) =>
        t.rows.some((r) => /\+0 \(GT views\)/i.test(r[1] ?? '')) &&
        !t.rows.some((r) => /1920\s*[×x]\s*1080/i.test(r[0] ?? '')),
    );
    if (!mainTables.length) throw new Error('SSMNBench main result tables not found');

    const byModel = new Map<
      string,
      { svs?: number; mvn?: number; svs1?: number; mvn1?: number; svs2?: number; mvn2?: number; ddis?: number }
    >();
    for (const tbl of mainTables) {
      for (const r of tbl.rows) {
        const raw = (r[0] ?? '').replace(/\s+/g, ' ').trim();
        const setting = (r[1] ?? '').trim();
        if (!raw || isRefRow(raw) || /^Blind$/i.test(raw)) continue;
        const name = MODEL_MAP[raw] ?? raw;
        const rec = byModel.get(name) ?? {};
        const svs = firstNum(r[7]);
        const mvn = firstNum(r[14]);
        const ddis = firstNum(r[15]);
        if (/^\+0 \(GT views\)$/i.test(setting)) {
          if (svs !== undefined) rec.svs = svs;
          if (mvn !== undefined) rec.mvn = mvn;
          if (ddis !== undefined) rec.ddis = ddis;
        } else if (/^\+1 view$/i.test(setting)) {
          if (svs !== undefined) rec.svs1 = svs;
          if (mvn !== undefined) rec.mvn1 = mvn;
        } else if (/^\+2 views$/i.test(setting)) {
          if (svs !== undefined) rec.svs2 = svs;
          if (mvn !== undefined) rec.mvn2 = mvn;
        }
        byModel.set(name, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [name, d] of byModel) {
      if (d.svs === undefined || d.mvn === undefined) continue;
      const metrics: Record<string, number> = {
        svs: d.svs,
        mvn: d.mvn,
        ...(d.svs1 !== undefined ? { svsPlus1: d.svs1 } : {}),
        ...(d.mvn1 !== undefined ? { mvnPlus1: d.mvn1 } : {}),
        ...(d.svs2 !== undefined ? { svsPlus2: d.svs2 } : {}),
        ...(d.mvn2 !== undefined ? { mvnPlus2: d.mvn2 } : {}),
        ...(d.ddis !== undefined ? { distractionDecay: d.ddis } : {}),
      };
      rows.push({
        model: guardSnapshot(name),
        score: round((d.svs + d.mvn) / 2, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
