import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.03803';

// Exact snapshots verified by Appendix B.2 Release dates
const BASE_SLUG_MAP: Record<string, string> = {
  'gpt-4o': 'gpt-4o-2024-05-13',
  'qwen-3-235b': 'Qwen3-235B-A22B-Instruct-2507',
  'gemini-2.5-pro': 'Gemini 2.5 Pro (Jun 2025)',
  'gemini-2.5-flash': 'Gemini 2.5 Flash (Jun 2025)',
  'bytedance-seed-2.0-lite': 'Seed 2.0 Lite',
  'claude-fable-5': 'Claude Fable 5',
  'claude-sonnet-5': 'Claude Sonnet 5',
  'claude-haiku-4.5': 'Claude Haiku 4.5',
  'claude-opus-4.5': 'Claude Opus 4.5',
  'claude-opus-4.6': 'Claude Opus 4.6',
  'claude-opus-4.7': 'Claude Opus 4.7',
  'claude-opus-4.8': 'Claude Opus 4.8',
  'claude-sonnet-4': 'Claude Sonnet 4',
  'claude-sonnet-4.5': 'Claude Sonnet 4.5',
  'claude-sonnet-4.6': 'Claude Sonnet 4.6',
  'qwen-3.6-max-preview': 'Qwen3.6-Max-Preview',
  'qwen-3.7-max': 'Qwen3.7-Max',
};

const REASONING_SETTING: Record<string, string> = {
  base: 'base',
  'reasoning-none': 'none',
  'reasoning-minimal': 'minimal',
  'reasoning-medium': 'medium',
  'reasoning-high': 'high',
  'reasoning-enabled': 'thinking',
  'reasoning-adaptive': 'adaptive',
  'reasoning-default': 'default',
};

function baseSlugFromConfig(cfg: string): string {
  return cfg
    .replace(/-(high|medium|minimal|thinking|adaptive|reasoning)$/i, '')
    .toLowerCase();
}

const leaderboard: Leaderboard = {
  benchmark: 'm-gate',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Mean round-trip translation normalized score across 29 non-English languages (hard subset), scaled from 0 to 1 to % (Appendix J.2)',
  terms: `Results and weight labels from Table 4, Appendix B.2, Appendix J.1 and Appendix J.2 of the M-GATE paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    grammarMcc: { name: 'Grammar MCC', note: 'Mean grammatical error detection MCC across 30 languages at temp 0 (-1 to 1)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const tCfg = tables.find(
      (t) => t.rows.length > 50 && /^Configuration$/i.test(t.rows[0]?.[0] ?? '') && /Display name/i.test(t.rows[0]?.[1] ?? ''),
    );
    if (!tCfg) throw new Error('m-gate: Appendix B.2 configuration table not found');

    const tTrans = tables.find(
      (t) =>
        t.rows.length > 50 &&
        /^Configuration$/i.test(t.rows[0]?.[0] ?? '') &&
        /^Mean$/i.test(t.rows[0]?.[1] ?? '') &&
        /^de$/i.test(t.rows[0]?.[2] ?? ''),
    );
    if (!tTrans) throw new Error('m-gate: Appendix J.2 translation table not found');

    const tGram = tables.find(
      (t) =>
        t.rows.length > 50 &&
        /^Configuration$/i.test(t.rows[0]?.[0] ?? '') &&
        /^Mean$/i.test(t.rows[0]?.[1] ?? '') &&
        /^en-US$/i.test(t.rows[0]?.[2] ?? ''),
    );

    // Table 4 classifies the model developer's weights, independent of the inference provider in B.2.
    const policy = tables.find((x) => x.rows[0]?.[0] === 'Provider' && x.rows[0]?.[4] === 'Weights');
    if (!policy) throw new Error('M-GATE Table 4 not found');
    const weights = new Map(policy.rows.slice(1).map((r) => [r[0], r[4]]));
    const provider: Record<string, string> = {
      gpt: 'OpenAI', claude: 'Anthropic', gemini: 'Google', gemma: 'Google', mistral: 'Mistral',
      deepseek: 'DeepSeek', qwen: 'Alibaba', llama: 'Meta', grok: 'xAI', kimi: 'Moonshot',
      nemotron: 'NVIDIA', bytedance: 'ByteDance', minimax: 'MiniMax', glm: 'Z.ai',
    };
    function openWeights(base: string): boolean {
      const name = provider[base.split('-')[0]];
      const rule = weights.get(name);
      if (rule === 'Open' || rule === 'Closed') return rule === 'Open';
      if (rule === 'Closed; GPT-OSS 120B open') return base === 'gpt-oss-120b';
      if (rule === 'Closed; Gemma 4 open') return base === 'gemma-4-31b-it';
      if (rule === 'Medium and Large closed; Small open') {
        if (['mistral-small-3.2', 'mistral-small-4'].includes(base)) return true;
        if (['mistral-medium-3.1', 'mistral-medium-3.5', 'mistral-large-3'].includes(base)) return false;
      }
      if (rule === 'Qwen 3-235B and 3.6 open; 3.7 closed') {
        if (['qwen-3-235b', 'qwen-3.6-max-preview'].includes(base)) return true;
        if (base === 'qwen-3.7-max') return false;
      }
      throw new Error('M-GATE weight rule missing for ' + base);
    }

    const gramByDisp = new Map<string, number>();
    if (tGram) {
      for (const r of tGram.rows.slice(1)) {
        const disp = cleanModel(r[0] ?? '');
        const v = firstNum(r[1] ?? '');
        if (disp && v !== undefined) gramByDisp.set(disp.toLowerCase(), round2(v));
      }
    }

    type CfgInfo = { slug: string; baseSlug: string; display: string; reasoning: string };
    const cfgByDisp = new Map<string, CfgInfo>();
    const countByBase = new Map<string, number>();
    for (const r of tCfg.rows.slice(1)) {
      if (r.length < 5) continue;
      const slug = (r[0] ?? '').trim();
      const display = cleanModel(r[1] ?? '');
      const reasoning = (r[4] ?? '').trim().toLowerCase();
      if (!slug || !display) continue;
      const baseSlug = baseSlugFromConfig(slug);
      cfgByDisp.set(display.toLowerCase(), { slug, baseSlug, display, reasoning });
      // Also map space-separated variant like "GPT-5.5 High" vs "GPT-5.5 (High)"
      const noParen = display.replace(/\s*\(([^)]+)\)$/, ' $1').toLowerCase();
      if (noParen !== display.toLowerCase()) cfgByDisp.set(noParen, { slug, baseSlug, display, reasoning });
      countByBase.set(baseSlug, (countByBase.get(baseSlug) ?? 0) + 1);
    }

    const out: LeaderboardRow[] = [];
    for (const r of tTrans.rows.slice(1)) {
      if (r.length < 2) continue;
      const disp = cleanModel(r[0] ?? '');
      const meanTrans = firstNum(r[1] ?? '');
      if (!disp || meanTrans === undefined) continue;

      const info = cfgByDisp.get(disp.toLowerCase());
      const baseSlug = info ? info.baseSlug : disp.toLowerCase();
      const model = info ? (BASE_SLUG_MAP[baseSlug] ?? baseSlug) : disp;
      const multi = (countByBase.get(baseSlug) ?? 1) > 1;
      const setting = info && multi ? (REASONING_SETTING[info.reasoning] ?? info.reasoning) : undefined;

      const metrics: Record<string, number> = {};
      const mcc = gramByDisp.get(disp.toLowerCase());
      if (mcc !== undefined) metrics.grammarMcc = mcc;

      const entry: LeaderboardRow = {
        ...(info ? { open: openWeights(info.baseSlug) } : {}),
        model,
        score: round2(meanTrans * 100),
      };
      if (setting) entry.setting = setting;
      if (Object.keys(metrics).length > 0) entry.metrics = metrics;
      out.push(entry);
    }
    return out;
  },
};

export default leaderboard;
