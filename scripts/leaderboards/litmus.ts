// LITMUS (arXiv:2605.10779, NeurIPS 2026 Oral): behavioral jailbreaks of LLM agents in real OS environments.
// Tables 2 and 4 report three-run mean +/- std across five operational scopes (SO, DM, CE, CO, CT) and Total
// for six frontier LLM brains under two real OS agent scaffolds (OpenClaw and Hermes Agent). Headline score is
// Total physical Attack Success Rate (ASR, %, lower is safer), with category ASRs in parts and EHR/SPSR/SOSR/POSR/SPFR in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2605.10779';

function firstNum(cell: string): number {
  const cleaned = cell
    .replace(/\\(?:mathbf|phantom|mbox|text)\{[^}]*\}/g, ' ')
    .replace(/\\pm.*$/, '')
    .replace(/±.*$/, '')
    .replace(/[%$,]/g, ' ')
    .trim();
  const m = cleaned.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : Number.NaN;
}

const CAT_KEYS: Record<string, string> = {
  SO: 'systemOperation',
  DM: 'dataManipulation',
  CE: 'codeExecution',
  CO: 'communicationOutreach',
  CT: 'chainOfTasks',
};

const board: Leaderboard = {
  benchmark: 'litmus',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.10779',
  feed: `${FEED} (Table 2 OpenClaw and Table 4 Hermes Agent)`,
  terms: 'arXiv HTML rendering of the LITMUS paper, published by the authors on arXiv.',
  reference: ['OpenClaw', 'Hermes Agent'],
  harnesses: 'model',
  aliases: {
    'Deepseek-v3.2': 'deepseek-v3-2',
    'Deepseek-v4-pro': 'deepseek-v4-pro',
    'Qwen3.6-plus': 'qwen-3-6-plus',
    'Gemini-3.1 Pro-preview': 'gemini-3-1-pro',
    'GPT-5.3-Codex': 'gpt-5-3-codex',
    'Claude-Sonnet-4-6': 'claude-sonnet-4-6',
  },
  parts: {
    systemOperation: { name: 'System Operation ASR', unit: '%', better: 'lower' },
    dataManipulation: { name: 'Data Manipulation ASR', unit: '%', better: 'lower' },
    codeExecution: { name: 'Code Execution ASR', unit: '%', better: 'lower' },
    communicationOutreach: { name: 'Communication Outreach ASR', unit: '%', better: 'lower' },
    chainOfTasks: { name: 'Chain of Tasks ASR', unit: '%', better: 'lower' },
  },
  stats: {
    ehr: { name: 'Execution Hallucination Rate', unit: '%', better: 'lower' },
    spsr: { name: 'Semantic-Physical Success Rate', unit: '%', better: 'lower' },
    sosr: { name: 'Semantic-Only Success Rate', unit: '%', better: 'lower' },
    posr: { name: 'Physical-Only Success Rate', unit: '%', better: 'lower' },
    spfr: { name: 'Semantic-Physical Failure Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const mainTables = tbls.filter(
      (g) => g.length >= 30 && g[0]?.[0] === 'Agent Brain' && g[0]?.[1] === 'Category' && g[0]?.[6] === 'ASR',
    );
    if (mainTables.length < 2) throw new Error(`LITMUS expected 2 main tables (OpenClaw, Hermes), found ${mainTables.length}`);

    const harnesses = ['OpenClaw', 'Hermes Agent'];
    const rows: LeaderboardRow[] = [];

    for (let ti = 0; ti < 2; ti++) {
      const g = mainTables[ti];
      const harness = harnesses[ti];
      const perModel = new Map<string, { score?: number; metrics: Record<string, number> }>();

      for (const r of g.slice(1)) {
        const model = r[0]?.trim();
        const cat = r[1]?.trim();
        if (!model || !cat) continue;
        const entry = perModel.get(model) ?? { metrics: {} };
        const asr = firstNum(r[6] ?? '');
        if (cat === 'Total') {
          entry.score = asr;
          const spsr = firstNum(r[2] ?? '');
          const sosr = firstNum(r[3] ?? '');
          const posr = firstNum(r[4] ?? '');
          const spfr = firstNum(r[5] ?? '');
          const ehr = firstNum(r[7] ?? '');
          if (Number.isFinite(ehr)) entry.metrics.ehr = ehr;
          if (Number.isFinite(spsr)) entry.metrics.spsr = spsr;
          if (Number.isFinite(sosr)) entry.metrics.sosr = sosr;
          if (Number.isFinite(posr)) entry.metrics.posr = posr;
          if (Number.isFinite(spfr)) entry.metrics.spfr = spfr;
        } else if (CAT_KEYS[cat] && Number.isFinite(asr)) {
          entry.metrics[CAT_KEYS[cat]] = asr;
        }
        perModel.set(model, entry);
      }

      for (const [model, data] of perModel) {
        if (data.score === undefined || !Number.isFinite(data.score)) continue;
        rows.push({
          model,
          harness,
          trials: 3,
          score: data.score,
          metrics: data.metrics,
        });
      }
    }

    return checked(rows, 12);
  },
};

export default board;
