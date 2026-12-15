import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2204.pdf';

function extractFloats(s: string): number[] {
  return (s.match(/\b0\.\d+\b/g) ?? []).map(Number);
}

const board: Leaderboard = {
  benchmark: 'mbtp',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2204/',
  feed: FEED,
  terms: 'Tables 2 and 5 from the MBTP ACL 2026 paper (2026.acl-long.2204, ACL Anthology, CC BY 4.0).',
  headline: 'Meta-evaluation Pearson rank correlation (0 to 1) under human-crafted thinking processes from Table 2 (CoT and self-correction) and Table 5 (DeepSeek-R1), with template-based, LLM-generated, and no-thinking baselines in stats.',
  stats: {
    templateThinking: { name: 'Template-Based Thinking', unit: 'score', better: 'higher' },
    llmThinking: { name: 'LLM-Generated Thinking', unit: 'score', better: 'higher' },
    noThinking: { name: 'No Thinking (SAE)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(
      text,
      /CoT\s+Self-correction/,
      /Table 2:\s*Meta-evaluation results of thinking process types/,
      2000,
    );
    const humanBlock = sliceBetween(t2, /Human-crafted thinking/, /Template-based thinking/, 600);
    const tmplBlock = sliceBetween(t2, /Template-based thinking/, /LLM-generated thinking/, 400);
    const llmBlock = sliceBetween(t2, /LLM-generated thinking/, /No thinking/, 400);
    const noBlock = sliceBetween(t2, /No thinking/, /Table 2:|$/, 400);

    const human = extractFloats(humanBlock);
    const tmpl = extractFloats(tmplBlock);
    const llm = extractFloats(llmBlock);
    const no = extractFloats(noBlock);
    if (human.length !== 6 || tmpl.length !== 6 || llm.length !== 6 || no.length !== 6) {
      throw new Error(`MBTP Table 2 parse mismatch: ${human.length}/${tmpl.length}/${llm.length}/${no.length}`);
    }

    // Section 5.1 explicitly identifies the three models in Table 2:
    // GPT-4 -> gpt-4o-mini-2024-07-18, OLMo 2 -> allenai/OLMo-2-1124-13B-Instruct, LLaMA 3 -> Llama-3-70B-Instruct.
    const cols: { model: string; setting: string }[] = [
      { model: 'gpt-4o-mini-2024-07-18', setting: 'CoT' },
      { model: 'OLMo-2-1124-13B-Instruct', setting: 'CoT' },
      { model: 'Llama-3-70B-Instruct', setting: 'CoT' },
      { model: 'gpt-4o-mini-2024-07-18', setting: 'self-correction' },
      { model: 'OLMo-2-1124-13B-Instruct', setting: 'self-correction' },
      { model: 'Llama-3-70B-Instruct', setting: 'self-correction' },
    ];

    const rows: LeaderboardRow[] = cols.map((c, i) => ({
      model: guardSnapshot(c.model),
      setting: c.setting,
      score: human[i],
      metrics: {
        templateThinking: tmpl[i],
        llmThinking: llm[i],
        noThinking: no[i],
      },
    }));

    // Table 5 (Appendix D): DeepSeek-R1 (snapshot unspecified)
    const t5 = sliceBetween(
      text,
      /DeepSeek\s+performance are not necessarily|Human-crafted thinking\s+0\.\d+/,
      /Table 5:\s*Meta-evaluation results using DeepSeek\./,
      1200,
    );
    const dVals = extractFloats(t5);
    if (dVals.length >= 4) {
      rows.push({
        model: guardSnapshot('DeepSeek-R1'),
        setting: 'CoT',
        score: dVals[0],
        metrics: {
          templateThinking: dVals[1],
          llmThinking: dVals[2],
          noThinking: dVals[3],
        },
      });
    }

    return rows;
  },
};

export default board;
