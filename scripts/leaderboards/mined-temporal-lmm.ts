import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseAllHtmlTables,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.19457';

function normalizeModel(rawCell: string): string {
  // Strip leading release-month prefix such as "(2025.03) "
  const name = rawCell.replace(/^\(\d{4}\.\d{2}\)\s*/, '').trim();
  const map: Record<string, string> = {
    'LLaVA-v1.5 (7B)': 'LLaVA-v1.5-7B',
    'Qwen-VL (7B)': 'Qwen-VL-7B',
    'mPLUG-Owl2 (7B)': 'mPLUG-Owl2',
    'LLaVA-Next L. (8B)': 'Llama3-LLaVA-NeXT-8B',
    'LLaVA-Next M. (7B)': 'LLaVA-v1.6-Mistral-7B',
    'LLaVA-Next V. (7B)': 'LLaVA-v1.6-Vicuna-7B',
    'LLaVA-OV (7B)': 'LLaVA-OneVision-7B',
    'mPlug-Owl3 (8B)': 'mPLUG-Owl3-8B',
    'MiniCPM-V2.6 (8B)': 'MiniCPM-V-2.6',
    'Qwen2-VL I. (7B)': 'Qwen2-VL-7B-Instruct',
    'Qwen2.5-VL I. (3B)': 'Qwen2.5-VL-3B-Instruct',
    'Qwen2.5-VL I. (7B)': 'Qwen2.5-VL-7B-Instruct',
    'Qwen2.5-VL I. (72B)': 'Qwen2.5-VL-72B-Instruct',
  };
  if (map[name]) return guardSnapshot(map[name]);
  const iv = name.match(/^InternVL2\.5\s*\((\d+B)\)$/i);
  if (iv) return guardSnapshot(`InternVL2.5-${iv[1]}`);
  return guardSnapshot(name);
}

export default {
  benchmark: 'mined-temporal-lmm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MINED (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 9 and 10 and Figure 8.`,
  headline:
    'Average CEM score (0 to 100 scale) across all eleven time-sensitive multimodal tasks on MINED from Table 10, with all eleven tasks grouped by six cognitive dimensions in parts and average F1 score from Table 9 in stats.',
  parts: {
    ta: { name: 'Temporal Awareness (T.A)', group: 'Cognition' },
    tia: { name: 'Temporal Interval Awareness (T.I.A)', group: 'Cognition' },
    tsa: { name: 'Temporal Sequence Awareness (T.S.A)', group: 'Cognition' },
    fmc: { name: 'Future Misaligned Context (F.M.C)', group: 'Awareness' },
    pmc: { name: 'Past Misaligned Context (P.M.C)', group: 'Awareness' },
    pud: { name: 'Past Update Detection (P.U.D)', group: 'Trustworthiness' },
    fud: { name: 'Future Update Detection (F.U.D)', group: 'Trustworthiness' },
    itc: { name: 'Implicit Temporal Consistency (I.T.C)', group: 'Understanding' },
    rk: { name: 'Relational Knowledge (R.K)', group: 'Reasoning' },
    ca: { name: 'Counterfactual Adaptation (C.A)', group: 'Reasoning' },
    ate: { name: 'Adversarial Temporal Editing (A.T.E)', group: 'Robustness' },
  },
  stats: {
    latest: { name: 'Latest answers', unit: '%', note: 'Time-Agnostic output categories in Figure 8.' },
    outdated: { name: 'Outdated answers', unit: '%', note: 'Time-Agnostic output categories in Figure 8.' },
    irrelevant: { name: 'Irrelevant answers', unit: '%', note: 'Time-Agnostic output categories in Figure 8.' },
    f1Score: { name: 'Average F1 Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t10 = tables.find(
      (x) => /Table 10\b/i.test(x.caption) && /Complete CEM/i.test(x.caption),
    );
    const t9 = tables.find(
      (x) => /Table 9\b/i.test(x.caption) && /Complete F1-Score/i.test(x.caption),
    );
    if (!t10) throw new Error('mined-temporal-lmm: Table 10 not found');

    const f1Map = new Map<string, number>();
    if (t9) {
      for (const r of t9.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const avgF1 = firstNum(r[12]);
        if (!raw || avgF1 === undefined) continue;
        f1Map.set(normalizeModel(raw), avgF1);
      }
    }

    const partKeys = ['ta', 'tia', 'tsa', 'fmc', 'pmc', 'pud', 'fud', 'itc', 'rk', 'ca', 'ate'] as const;
    const rows: LeaderboardRow[] = [];

    const timeAgnostic = parseAllHtmlTables(html).find((t) => t.rows[0]?.[1] === 'Time-Agnostic'
      && t.rows[1]?.slice(1).join('|') === 'Lat. ↑|Out. ↓|Irr. ↓');
    let open: boolean | undefined;
    for (const r of t10.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Open-source LMMs') open = true;
      if (raw === 'Closed-source LMMs') open = false;
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:open-source|closed-source|model size)/i.test(raw)) continue;

      const avg = firstNum(r[12]);
      if (avg === undefined) continue;

      const model = normalizeModel(raw);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[partKeys[i]] = round(v, 2);
      }
      const size = raw.match(/\((\d+(?:\.\d+)?)B\)$/);
      const label = raw.replace(/^\(\d{4}\.\d{2}\)\s*/, '');
      const detail = timeAgnostic?.rows.find((v) => v[0] === label);
      if (detail) {
        ['latest', 'outdated', 'irrelevant'].forEach((key, i) => {
          const value = firstNum(detail[i + 1]);
          if (value !== undefined) metrics[key] = value;
        });
      }
      const f1 = f1Map.get(model);
      if (f1 !== undefined) metrics.f1Score = round(f1, 2);

      rows.push({
        model,
        score: round(avg, 2),
        ...(open !== undefined ? { open } : {}),
        ...(size ? { params: Number(size[1]) } : {}),
        metrics,
      });
    }

    if (rows.length < 20) throw new Error(`mined-temporal-lmm: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
