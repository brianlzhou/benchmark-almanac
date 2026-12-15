import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.29139';

const SUITE_KEY: Record<string, string> = {
  'ParaView Visualization': 'paraview',
  'Molecular Visualization': 'molecular',
  'Bioimage Visualization': 'bioimage',
  'Topology Visualization': 'topology',
  'Object Identification': 'objectId',
};

function parseAgentModel(raw: string): { model: string; harness?: string } {
  const s = cleanText(raw);
  const idx = s.lastIndexOf('+');
  if (idx < 0) return { model: s };
  const agent = s.slice(0, idx).trim();
  const modelRaw = s.slice(idx + 1).trim();
  const model = modelRaw === 'Claude-Sonnet-4.5' ? 'Claude Sonnet 4.5' : modelRaw;
  const harness = agent === 'Claude-Code' ? 'Claude Code' : agent;
  return { model, harness };
}

function parseMean(cell: string): number | undefined {
  const s = cleanText(cell).split('±')[0]?.trim() || '';
  return num(s);
}

const board: Leaderboard = {
  benchmark: 'scivisagentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation performance across all five task suites using Claude-Opus-4.6 judge (Table 4) and token usage (Table 6) in SciVisAgentBench (arXiv:2603.29139, CC BY 4.0).',
  headline: 'Mean overall score (%) across all five scientific visualization task suites (108 cases, three-trial mean, Claude-Opus-4.6 judge) for general coding agents evaluated on the full benchmark.',
  harnesses: 'system',
  parts: {
    paraview: { name: 'ParaView', unit: '%', better: 'higher', note: 'ParaView Visualization suite score (%, Table 4).' },
    molecular: { name: 'Molecular', unit: '%', better: 'higher', note: 'Molecular Visualization suite score (%, Table 4).' },
    bioimage: { name: 'Bioimage', unit: '%', better: 'higher', note: 'Bioimage Visualization suite score (%, Table 4).' },
    topology: { name: 'Topology', unit: '%', better: 'higher', note: 'Topology Visualization suite score (%, Table 4).' },
    objectId: { name: 'Object Identification', unit: '%', better: 'higher', note: 'Object Identification suite score (%, Table 4).' },
  },
  stats: {
    ...Object.fromEntries(Object.entries(SUITE_KEY).flatMap(([suite, part]) =>
      ['Input', 'Output'].map(side => [part + side + 'Tokens', {
        name: suite + ' / ' + side.toLowerCase() + ' tokens', unit: 'tokens',
        note: 'Table 6 reports suite totals as a mean and standard deviation over three trials, counting cached inputs.',
      }]))),
    completionRate: { name: 'Completion Rate', unit: '%', better: 'higher', note: 'Mean task completion rate (%) across all five suites (Table 4).' },
    passAt1: { name: 'Pass@1', unit: '%', better: 'higher', note: 'Mean Pass@1 success rate (%) across all five suites (Table 4).' },
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Mean Pass@3 success rate (%) across all five suites (Table 4).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t4 = findTable(html, /Table\s+4\s*:.*Benchmark performance across all five task suites/i);

    const usage = findTable(html, /^Table 6: Token usage across all five task suites/);
    if (usage.rows[0].join('|') !== 'Task Suite|Setting|Input Tokens ↓|Output Tokens ↓')
      throw new Error('Unexpected SciVis token columns');
    function tokens(cell: string, key: string) {
      const m = /^(\d+\.\d{2})([KM]) ± (\d+\.\d{2})([KM])$/.exec(cell);
      if (!m) throw new Error('Missing token mean or standard deviation');
      const count = (v: string, unit: string) => Number(v.replace('.', '')) * (unit === 'M' ? 10000 : 10);
      return { [key]: count(m[1], m[2]), [key + 'Std']: count(m[3], m[4]) };
    }
    const byAgent = new Map<string, {
      model: string;
      harness?: string;
      suites: Record<string, number>;
      usage: Record<string, number>;
      comp: number[];
      p1: number[];
      p3: number[];
    }>();

    for (const r of t4.rows) {
      if (r.length < 10) continue;
      const suite = cleanText(r[0]);
      const part = SUITE_KEY[suite];
      if (!part) continue;
      const am = parseAgentModel(r[1]);
      const overall = parseMean(r[2]);
      if (overall == null) continue;
      const comp = parseMean(r[3]);
      const p1 = num(r[4]);
      const p3 = num(r[6]);

      const key = `${am.model}::${am.harness ?? ''}`;
      const cur = byAgent.get(key) ?? { model: am.model, harness: am.harness, suites: {}, usage: {}, comp: [], p1: [], p3: [] };
      cur.suites[part] = overall;
      const line = usage.rows.find(u => u[0] === r[0] && u[1] === r[1]);
      if (!line) throw new Error('SciVis token row missing for ' + r[1]);
      Object.assign(cur.usage, tokens(line[2], part + 'InputTokens'), tokens(line[3], part + 'OutputTokens'));
      if (comp != null) cur.comp.push(comp);
      if (p1 != null) cur.p1.push(p1 * 100);
      if (p3 != null) cur.p3.push(p3 * 100);
      byAgent.set(key, cur);
    }

    const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100;
    const entries: LeaderboardRow[] = [];
    for (const d of byAgent.values()) {
      const vals = Object.values(d.suites);
      if (vals.length !== 5) continue;
      const metrics: Record<string, number> = { ...d.suites, ...d.usage };
      if (d.comp.length === 5) metrics.completionRate = avg(d.comp);
      if (d.p1.length === 5) metrics.passAt1 = avg(d.p1);
      if (d.p3.length === 5) metrics.passAt3 = avg(d.p3);
      entries.push({
        model: d.model,
        ...(d.harness ? { harness: d.harness } : {}),
        score: avg(vals),
        metrics,
      });
    }
    return entries;
  },
};

export default board;
