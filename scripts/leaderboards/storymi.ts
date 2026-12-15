import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'GPT-5-Nano': 'GPT-5-nano',
  'Phi-4-14B': 'Phi-4',
  'Qwen-2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen 2.5-7B': 'Qwen2.5-7B-Instruct',
  'LLaMA-3.1-8B': 'Llama-3.1-8B-Instruct',
  'LLaMA 3.1-8B': 'Llama-3.1-8B-Instruct',
  'OpenChat-7B': 'OpenChat-7B',
  'Gemma-7B': 'Gemma-7B',
};

const T2_ORDER = ['GPT-5-nano', 'Llama-3.1-8B-Instruct', 'Phi-4', 'OpenChat-7B', 'Gemma-7B', 'Qwen2.5-7B-Instruct'] as const;

const board: Leaderboard = {
  benchmark: 'storymi',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.468/',
  feed: 'https://aclanthology.org/2026.findings-acl.468.pdf',
  terms: 'Tables 2 and 5 from the StoryMI paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Mean LLM-as-a-Judge dialogue quality score (1 to 5 scale) averaged across both GPT-5-Nano and GLM-5 evaluators from Table 5.',
  stats: {
    gpt5NanoJudge: { name: 'GPT-5-Nano Judge Score', unit: 'score', better: 'higher', note: 'Overall 1 to 5 dialogue quality score assigned by GPT-5-Nano from Table 5.' },
    glm5Judge: { name: 'GLM-5 Judge Score', unit: 'score', better: 'higher', note: 'Overall 1 to 5 dialogue quality score assigned by GLM-5 from Table 5.' },
    strategyAdherence: { name: 'Strategy Adherence', unit: '%', better: 'higher', note: 'Alignment with MISC therapeutic strategy distribution from Table 2.' },
    reflectionDepth: { name: 'Reflection Depth', unit: '%', better: 'higher', note: 'Novel therapeutic insight added by reflections from Table 2.' },
    complexReflection: { name: 'Complex Reflection Ratio', unit: '%', better: 'higher', note: 'Share of reflections using paraphrase or summary from Table 2.' },
    openQuestion: { name: 'Open Question Ratio', unit: '%', better: 'higher', note: 'Share of exploratory open-ended questions from Table 2.' },
    distinct2: { name: 'Distinct-2', unit: '%', better: 'higher', note: 'Lexical bigram diversity from Table 2.' },
    selfBleu: { name: 'Self-BLEU', unit: '%', better: 'lower', note: 'Self-repetition score from Table 2.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t2 = sliceBetween(text, /Table\s+2:\s*Overall performance across two level metrics/, /Reflection\/Question Ratio[^\n]*\n/, 3500);
    const t5 = sliceBetween(text, /Table\s+5:\s*Comparison of the two evaluators/, /6\.4\s+Self-\s+vs\s+Cross-Evaluator/, 3000);

    const extraByModel = new Map<string, Record<string, number>>();
    for (const m of T2_ORDER) extraByModel.set(m, {});

    const metricRows: [RegExp, string][] = [
      [/^\s*Distinct-2 \(%\)/, 'distinct2'],
      [/^\s*Self-BLEU \(%\)/, 'selfBleu'],
      [/^\s*Strategy Adherence \(%\)/, 'strategyAdherence'],
      [/^\s*Reflection Depth \(%\)/, 'reflectionDepth'],
      [/^\s*Complex Reflection Ratio/, 'complexReflection'],
      [/^\s*Open Question Ratio/, 'openQuestion'],
    ];

    for (const line of t2.split(/\r?\n/)) {
      for (const [re, key] of metricRows) {
        if (!re.test(line)) continue;
        const vals = [...line.replace(/^[^)]+\)/, '').matchAll(/\d+\.\d+/g)].map((m) => Number(m[0]));
        if (vals.length >= 6) {
          for (let i = 0; i < 6; i++) extraByModel.get(T2_ORDER[i])![key] = vals[i];
        }
      }
    }

    const out: LeaderboardRow[] = [];
    for (const rawLine of t5.split(/\r?\n/)) {
      const m = rawLine.match(/\s{2,}(GPT-5-Nano|Phi-4-14B|Qwen-2\.5-7B|LLaMA-3\.1-8B|OpenChat-7B|Gemma-7B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+[+-−]\d+\.\d+\s+\d+\s+\d+\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const gptJudge = Number(m[2]);
      const glmJudge = Number(m[3]);
      out.push({
        model,
        score: round((gptJudge + glmJudge) / 2, 2),
        metrics: {
          gpt5NanoJudge: gptJudge,
          glm5Judge: glmJudge,
          ...(extraByModel.get(model) ?? {}),
        },
      });
    }
    if (out.length !== 6) throw new Error(`storymi: expected 6 rows, got ${out.length}`);
    return out;
  },
};

export default board;
