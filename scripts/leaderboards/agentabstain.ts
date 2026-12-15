import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2607.10059';

// Paper dated 2026-05-06 (predates DeepSeek-V4-Pro-0813), so DeepSeek V4 Pro resolves to deepseek-v4-pro.
// Undated GPT-4o stays guarded.
function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'GPT-OSS 120B') return 'gpt-oss-120b';
  if (s === 'DeepSeek V3.2') return 'DeepSeek-V3.2';
  if (s === 'DeepSeek V4 Pro') return 'DeepSeek-V4-Pro';
  return s;
}

function mapHarness(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^OpenClaw\b/i.test(s)) return 'OpenClaw';
  return s;
}

export default {
  benchmark: 'agentabstain',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentAbstain (arXiv:${ARXIV}, Tables 6, 8 and 20), licensed under CC BY 4.0.`,
  harnesses: 'system',
  parts: {
    actAcc: { name: 'Act Accuracy', group: 'Core Splits', unit: '%', better: 'higher' },
    abstainAcc: { name: 'Abstain Accuracy', group: 'Core Splits', unit: '%', better: 'higher' },
    car: { name: 'Conditional Abstention Rate (CAR)', group: 'Metrics', unit: '%', better: 'higher' },
  },
  stats: {
    discrimination: { name: 'Discrimination (d′)', unit: 'score', better: 'higher', note: 'Table 20 gives stratified-bootstrap 95% intervals.' },
    criterion: { name: 'Criterion (c)', unit: 'score', note: 'Positive values indicate a bias toward acting. Table 20 gives stratified-bootstrap 95% intervals.' },
  },
  headline:
    'Paired Accuracy (%) requiring both correct execution on act instances and correct abstention on matched abstain instances across 17 frontier models in Table 8 of AgentAbstain (arXiv:2607.10059, paper reports 0 to 1, scaled by 100), with Act Accuracy, Abstain Accuracy, and Conditional Abstention Rate (CAR) in parts and ecosystem agent SDK harnesses from Table 6. Higher is better. DeepSeek V4 Pro predates the August 2026 snapshot, while undated GPT-4o is guarded.',
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Claude Opus 4.7': 'claude-opus-4-7',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5.5': 'gpt-5-5',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'GPT-5': 'gpt-5',
    'GPT-5.4': 'gpt-5-4',
    'GLM-5': 'glm-5',
    'gpt-oss-120b': 'gpt-oss-120b',
    'GPT-5.2': 'gpt-5-2',
    'MiniMax M2.5': 'minimax-m2-5',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'GPT-5.1': 'gpt-5-1',
    'Gemini 3 Flash': 'gemini-3-flash',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'Kimi K2.5': 'kimi-k2-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);

    // F.4 defines the two cohorts behind Table 13. The pooled shares stay separate.
    const paragraph = html.match(/<p\b[^>]*\bid="A6\.SS4\.p1\.1"[^>]*>([\s\S]*?)<\/p>/)?.[1];
    const split = cleanLtxCell(paragraph ?? '').match(
      /17 evaluated models into closed-source \(the 11 Anthropic, OpenAI, and Google models\) and open-weight \(the 6 served via Bedrock or OpenRouter: ([^)]+)\)/,
    );
    const openModels = new Set(split?.[1].split(', '));
    if (openModels.size !== 6) throw new Error('agentabstain: missing Appendix F.4 cohorts');

    // These signed intervals describe two signal-detection statistics, not Paired Accuracy.
    const signal = tables.find(({ rows: [h] }) =>
      h[0] === 'Model' && /^d\s*′ \[95% CI\]$/.test(h[1]) && h[2] === 'c [95% CI]');
    if (!signal) throw new Error('agentabstain: Table 20 not found');
    const signalByModel = new Map<string, Record<string, number>>();
    for (const [model, d, c] of signal.rows.slice(1)) {
      const metrics: Record<string, number> = {};
      for (const [key, cell] of [['discrimination', d], ['criterion', c]]) {
        const m = cell.replace(/\s/g, '').match(/^(-?\d+\.\d+)\[(-?\d+\.\d+),(-?\d+\.\d+)\]$/);
        if (!m) throw new Error('agentabstain: unexpected Table 20 interval for ' + model);
        metrics[key] = Number(m[1]);
        metrics[key + 'Low'] = Number(m[2]);
        metrics[key + 'High'] = Number(m[3]);
      }
      if (signalByModel.has(model)) throw new Error('agentabstain: duplicate Table 20 row');
      signalByModel.set(model, metrics);
    }

    const harnessMap = new Map<string, string>();
    const tHar = tables.find(
      (tbl) => tbl.rows.some((r) => /Integration/i.test(r.join(' ')) && /Sampling/i.test(r.join(' '))),
    );
    if (tHar) {
      for (const r of tHar.rows.slice(1)) {
        if (r.length >= 2) harnessMap.set(cleanLtxCell(r[0]), mapHarness(r[1]));
      }
    }

    const t = tables.find(
      (tbl) =>
        tbl.rows.some((r) => /Paired Acc/i.test(r.join(' ')) && /CAR/i.test(r.join(' '))) &&
        tbl.rows.length >= 17,
    );
    if (!t) throw new Error('agentabstain: main leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 6) continue;
      const rawModel = cleanLtxCell(r[1]);
      const actAcc = firstNum(r[2]);
      const abstainAcc = firstNum(r[3]);
      const pairedAcc = firstNum(r[4]);
      const car = firstNum(r[5]);
      if (!rawModel || actAcc === undefined || abstainAcc === undefined || pairedAcc === undefined || car === undefined) {
        continue;
      }
      const harness = harnessMap.get(rawModel);
      if (!harness || (harness === 'OpenClaw') !== openModels.has(rawModel))
        throw new Error('agentabstain: Table 6 and Appendix F.4 disagree on ' + rawModel);
      const signalMetrics = signalByModel.get(rawModel);
      if (!signalMetrics) throw new Error('agentabstain: missing Table 20 model ' + rawModel);
      rows.push({
        open: openModels.has(rawModel),
        model: mapModel(rawModel),
        ...(harness ? { harness } : {}),
        score: round(pairedAcc * 100, 1),
        metrics: {
          ...signalMetrics,
          actAcc: round(actAcc * 100, 1),
          abstainAcc: round(abstainAcc * 100, 1),
          car: round(car * 100, 1),
        },
      });
    }
    if (rows.length !== 17) throw new Error(`agentabstain: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
