import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseSpanTables, firstNum } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.15766';

const SUBSCRIPT_MAP: Record<string, string> = {
  g56s: 'GPT-5.6 Sol',
  g6a: 'GPT-6 Astra',
  o46: 'Claude Opus 4.6',
  o5: 'Claude Opus 5',
  o55: 'Claude Opus 5.5',
  s5: 'Claude Sonnet 5',
  ge: 'Gemini 3.1 Pro',
  dv3: 'DeepSeek-V3.2',
  dv4: 'DeepSeek-V4-Pro',
  glm: 'GLM-5.1',
  qw: 'Qwen3.6-Plus',
  gm: 'Gemma 4 31B',
};

function splitConfig(raw: string): { harness: string; model: string } | null {
  const tokens = raw.trim().split(/\s+/);
  if (tokens.length < 2) return null;
  const sub = tokens[tokens.length - 1].toLowerCase();
  const model = SUBSCRIPT_MAP[sub];
  if (!model) return null;
  const harness = tokens.slice(0, -1).join(' ');
  return { harness, model };
}

const board: Leaderboard = {
  benchmark: 'bioxarena',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table A22 penalized equal-task mean score (0-100 scale, failures scored zero) across all 76 biomedical ML tasks and nine domains for 18 agent-model configurations, mapped via Table A16 subscripts and joined with Table A21 runtime and success stats.',
  harnesses: 'system',
  parts: {
    chem: { name: 'Chemical Biology', unit: 'score', better: 'higher' },
    img: { name: 'Imaging', unit: 'score', better: 'higher' },
    net: { name: 'Network Biology', unit: 'score', better: 'higher' },
    pert: { name: 'Perturbation Dynamics', unit: 'score', better: 'higher' },
    phen: { name: 'Phenotype-Disease', unit: 'score', better: 'higher' },
    seq: { name: 'Sequence', unit: 'score', better: 'higher' },
    sc: { name: 'Single-Cell', unit: 'score', better: 'higher' },
    str: { name: 'Structure', unit: 'score', better: 'higher' },
    txt: { name: 'Text-Integrated', unit: 'score', better: 'higher' },
  },
  stats: {
    succMean: { name: 'Successful-Task Mean', unit: 'score', better: 'higher' },
    okTasks: { name: 'Successful Tasks (of 76)', unit: 'count', better: 'higher' },
    timeMin: { name: 'Mean Time per Task', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const spans = parseSpanTables(html);
    const ta22 = spans.find((t) => /^Table\s*A22\b/i.test(t.caption.trim()));
    if (!ta22) throw new Error('bioxarena: Table A22 not found');
    const ta21 = spans.find((t) => /^Table\s*A21\b/i.test(t.caption.trim()));

    const a21ByKey = new Map<string, { succMean?: number; okTasks?: number; timeMin?: number }>();
    if (ta21) {
      for (const r of ta21.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key) continue;
        a21ByKey.set(key, {
          okTasks: firstNum(r[2]),
          succMean: firstNum(r[3]),
          timeMin: firstNum(r[5]),
        });
      }
    }

    const out: LeaderboardRow[] = [];
    const domainKeys = ['chem', 'img', 'net', 'pert', 'phen', 'seq', 'sc', 'str', 'txt'] as const;
    for (const r of ta22.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const parsed = splitConfig(raw);
      const score = firstNum(r[10]);
      if (!parsed || score === undefined) continue;

      const metrics: Record<string, number> = {};
      domainKeys.forEach((dk, i) => {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[dk] = v;
      });
      const extra = a21ByKey.get(raw.toLowerCase());
      if (extra?.succMean !== undefined) metrics.succMean = extra.succMean;
      if (extra?.okTasks !== undefined) metrics.okTasks = extra.okTasks;
      if (extra?.timeMin !== undefined) metrics.timeMin = extra.timeMin;

      out.push({
        model: parsed.model,
        harness: parsed.harness,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
