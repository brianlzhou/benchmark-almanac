import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.21008';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Qwen3-8B\s*-\s*(GRPO|Curriculum|DAPO|SFT)$/i.test(s)) {
    return `Qwen3-8B+ORLoopBench-${s.replace(/^Qwen3-8B\s*-\s*/i, '')}`;
  }
  if (s === 'o4-mini') return 'o4-mini';
  if (s === 'claude-sonnet-4') return 'Claude Sonnet 4';
  if (s === 'o1') return 'o1';
  if (s === 'gpt-5.2-chat') return 'GPT-5.2 Instant';
  if (s === 'gemini-2.5-flash') return guardSnapshot('Gemini 2.5 Flash');
  if (s === 'Llama-3.3-70B') return 'Llama 3.3 70B';
  if (s === 'DeepSeek-V3.2') return 'DeepSeek-V3.2';
  if (s === 'DeepSeek-R1') return guardSnapshot('DeepSeek-R1');
  return s;
}

export default {
  benchmark: 'orloopbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ORLoopBench / OR-Debug-Bench (arXiv:${ARXIV}, Tables 11, 30, 31, 34 and 46), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    rr: { name: 'Overall Recovery Rate (RR)', group: 'Repair', unit: '%', better: 'higher' },
    da: { name: 'Diagnosis Accuracy (DA)', group: 'Diagnosis', unit: '%', better: 'higher' },
  },
  stats: {
    backboneParams: { name: 'Foundation model parameters', unit: 'billions', note: 'Table 46 identifies Qwen3-8B-Instruct as the backbone for the four local variants.' },
    pilotSftTokensPerEpisode: { name: 'SFT pilot tokens per episode', unit: 'tokens', note: 'Section 4.1 and Table 46 report a separate 100-sample validation pilot.' },
    episodeTokens: { name: 'Tokens per episode', unit: 'tokens', note: 'Table 34 reports episode totals without separating input and output.' },
    tokensPerSuccess: { name: 'Tokens per success', unit: 'tokens', note: 'Published token usage per successful repair (Table 34).' },
    maxNewTokens: { name: 'Maximum new tokens', unit: 'tokens', note: 'Local inference configuration in Appendix E (Table 30).' },
    steps: { name: 'Average Repair Steps', unit: 'count', better: 'lower' },
  },
  headline:
    'Five-step Recovery Rate (RR@5, %) on the OR-Debug-Bench LP infeasibility repair split of ORLoopBench in Table 11 of arXiv:2601.21008, with overall Recovery Rate (RR) and Diagnosis Accuracy (DA) in parts and average steps in stats. Higher is better. Undated Gemini 2.5 Flash and DeepSeek-R1 are guarded, and ORLoopBench-trained Qwen3-8B variants stay separate from base catalog models.',
  aliases: {
    'o4-mini': 'o4-mini',
    'Claude Sonnet 4': 'claude-sonnet-4',
    o1: 'o1',
    'GPT-5.2 Instant': 'gpt-5-2-instant',
    'Llama 3.3 70B': 'llama-3-3-70b',
    'DeepSeek-V3.2': 'deepseek-v3-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /RR\s*@5/i.test(r.join(' ')) && /Steps/i.test(r.join(' '))),
    );
    if (!t) throw new Error('orloopbench: Table 11 not found');

    const pilot = tables.find((x) => x.rows[0]?.join('|') === 'Model|Params|Base RR @5|+ SFT RR @5|Δ|Tokens/ep')
      ?.rows.find((r) => r[0] === 'Qwen3-8B-Instruct');
    const size = pilot?.[1]?.match(/^(\d+)B$/);
    if (!pilot || !size || !/^\d{1,3}(?:,\d{3})*$/.test(pilot[5])) throw new Error('orloopbench: missing foundation screening');
    const usage = tables.find((x) => x.rows[0]?.join('|') === 'Model|Tokens|Steps|Tok/Success');
    const runs = tables.find((x) => x.rows[0]?.join('|') === 'Model|Type|RR|RR @5|DA|Steps');
    const config = tables.find((x) => x.rows.some((r) => r[0] === 'Tensor parallel size')
      && x.rows.some((r) => r[0] === 'Attention backend'));
    const cap = config?.rows.find((r) => r[0] === 'Max new tokens')?.[1];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 5) continue;
      const raw = cleanLtxCell(r[0]);
      const rr = firstNum(r[1]);
      const rr5 = firstNum(r[2]);
      const da = firstNum(r[3]);
      const steps = firstNum(r[4]);
      if (!raw || rr === undefined || rr5 === undefined || da === undefined || steps === undefined) continue;
      const detail = usage?.rows.find((v) => v[0] === raw && firstNum(v[2]) === steps);
      const local = runs?.rows.find((v) => v[0] === raw && v[1] === 'Local' && firstNum(v[3]) === rr5 && firstNum(v[5]) === steps);
      const metrics: Record<string, number> = { rr, da, steps };
      // Section 5.1 enumerates these four local variants. The foundation size
      // applies to the backbone. Section 4.1 assigns the pilot token figure to SFT.
      if (local && /^Qwen3-8B\s*-\s*(SFT|GRPO|Curriculum|DAPO)$/.test(raw)) {
        metrics.backboneParams = Number(size[1]);
        if (raw === 'Qwen3-8B - SFT') metrics.pilotSftTokensPerEpisode = Number(pilot[5].replace(/,/g, ''));
      }
      if (detail) {
        const tokens = firstNum(detail[1]), success = firstNum(detail[3]);
        if (tokens !== undefined) metrics.episodeTokens = tokens;
        if (success !== undefined) metrics.tokensPerSuccess = success;
      }
      if (local && cap && /^\d+$/.test(cap)) metrics.maxNewTokens = Number(cap);
      rows.push({
        model: mapModel(raw),
        score: rr5,
        metrics,
      });
    }
    if (rows.length !== 12) throw new Error(`orloopbench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
