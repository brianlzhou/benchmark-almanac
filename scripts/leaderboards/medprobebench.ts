import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function mapMedProbeModel(raw: string, section: 'search' | 'agent'): { model: string; setting?: string; harness?: string } {
  const s = raw.trim();
  if (section === 'search') {
    const think = s.match(/^(.+?)\s*\(Think\)$/i);
    if (think) return { model: guardSnapshot(think[1].trim()), setting: 'thinking', harness: 'LLM+Search' };
    if (/^(?:Claude-Sonnet 4|Gemini-3-Flash)$/i.test(s)) return { model: guardSnapshot(s), setting: 'standard', harness: 'LLM+Search' };
    return { model: guardSnapshot(s), harness: 'LLM+Search' };
  }
  if (/^AgentScope$/i.test(s)) return { model: 'GPT-4.1', harness: 'AgentScope' };
  if (/^O4-mini DR$/i.test(s)) return { model: 'o4-mini Deep Research' };
  if (/^Kimi-K2\.5-Agent$/i.test(s)) return { model: 'Kimi K2.5', harness: 'Kimi-K2.5-Agent' };
  if (/^Tongyi DR-30B$/i.test(s)) return { model: 'Tongyi DeepResearch-30B' };
  if (/^Perplexity Sonar DR$/i.test(s)) return { model: 'Perplexity Sonar Deep Research' };
  return { model: guardSnapshot(s) };
}

function normKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/deep\s*research/g, 'dr')
    .replace(/[^a-z0-9]+/g, '');
}

const board: Leaderboard = {
  benchmark: 'medprobebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.18418',
  feed: 'https://arxiv.org/html/2604.18418',
  harnesses: 'system',
  reference: ['LLM+Search'],
  terms: 'Tables 1 and 23 from the MedProbeBench paper (arXiv:2604.18418, CC BY 4.0).',
  headline: 'Weighted composite Overall Score (scaled to %) combining Holistic Clinical Quality and Fine-grained Evidence Verification across clinical deep-research tasks.',
  parts: {
    holisticQuality: 'Holistic Quality',
    evidenceVerification: 'Evidence Verification',
  },
  stats: {
    comprehensiveness: { name: 'Comprehensiveness', unit: '%', better: 'higher' },
    insightDepth: { name: 'Insight Depth', unit: '%', better: 'higher' },
    standardsAdherence: { name: 'Standards Adherence', unit: '%', better: 'higher' },
    utility: { name: 'Clinical Utility', unit: '%', better: 'higher' },
    taskSuccessRate: { name: 'Task Success Rate', unit: '%', better: 'higher' },
    searchEffectiveness: { name: 'Search Effectiveness', unit: '%', better: 'higher' },
    factualConsistency: { name: 'Factual Consistency', unit: '%', better: 'higher' },
    latency: { name: 'Latency per task', unit: 'seconds', better: 'lower' },
    inputTokens: { name: 'Prompt tokens', unit: 'tokens', better: 'lower' },
    outputTokens: { name: 'Completion tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.18418');
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Overall performance of different models on MedProbeBench/i.test(x.caption));
    const t23 = tables.find((x) => /Table\s+23\b/i.test(x.caption) && /Per-task latency/i.test(x.caption));
    if (!t1) throw new Error('MedProbeBench Table 1 not found');

    const meta = new Map<string, { latency?: number; inputTokens?: number; outputTokens?: number; cost?: number }>();
    if (t23) {
      for (const r of t23.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!name || /^(?:LLM \+ Search|Deep Research Agents)/i.test(name)) continue;
        meta.set(normKey(name), {
          latency: firstNum(r[2]),
          inputTokens: firstNum(r[3]),
          outputTokens: firstNum(r[4]),
          cost: firstNum(r[5]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    let section: 'search' | 'agent' | '' = '';
    for (const r of t1.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^LLM with Search Tools$/i.test(name)) {
        section = 'search';
        continue;
      }
      if (/^Deep Research Agents$/i.test(name)) {
        section = 'agent';
        continue;
      }
      if (!section || isRefRow(name)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const compl = firstNum(r[2]);
      const insight = firstNum(r[3]);
      const stnd = firstNum(r[4]);
      const util = firstNum(r[5]);
      const holistic = firstNum(r[6]);
      const rate = firstNum(r[7]);
      const effect = firstNum(r[8]);
      const fact = firstNum(r[9]);
      const evidence = firstNum(r[10]);

      const { model, setting, harness } = mapMedProbeModel(name, section);
      const m23 = meta.get(normKey(name));
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(harness ? { harness } : {}),
        score: round(overall * 100, 1),
        ...(m23?.cost !== undefined ? { cost: m23.cost } : {}),
        metrics: {
          ...(holistic !== undefined ? { holisticQuality: round(holistic * 100, 1) } : {}),
          ...(evidence !== undefined ? { evidenceVerification: round(evidence * 100, 1) } : {}),
          ...(compl !== undefined ? { comprehensiveness: round(compl * 100, 1) } : {}),
          ...(insight !== undefined ? { insightDepth: round(insight * 100, 1) } : {}),
          ...(stnd !== undefined ? { standardsAdherence: round(stnd * 100, 1) } : {}),
          ...(util !== undefined ? { utility: round(util * 100, 1) } : {}),
          ...(rate !== undefined ? { taskSuccessRate: round(rate * 100, 1) } : {}),
          ...(effect !== undefined ? { searchEffectiveness: round(effect * 100, 1) } : {}),
          ...(fact !== undefined ? { factualConsistency: round(fact * 100, 1) } : {}),
          ...(m23?.latency !== undefined ? { latency: m23.latency } : {}),
          ...(m23?.inputTokens !== undefined ? { inputTokens: m23.inputTokens } : {}),
          ...(m23?.outputTokens !== undefined ? { outputTokens: m23.outputTokens } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
