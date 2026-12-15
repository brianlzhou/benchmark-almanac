import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.809.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.05774';

export default {
  benchmark: 'induscp',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from IndusCP (EMNLP 2025, Tables 3 and 10), licensed under CC BY 4.0.`,
  harnesses: 'system',
  headline:
    'Solving Accuracy (SA %) on the IndusCP benchmark from Table 3 (main comparison) and Appendix Table 10 (open-source generalizability) of the ConstraintLLM / IndusCP paper (EMNLP 2025). The SFT-tuned Qwen2.5-ConstraintLLM-32B rows in Table 3 and Table 10 are kept distinct from untuned Qwen2.5-Coder-32B-Instruct. Undated ChatGPT-4o and DeepSeek-V3 checkpoints are guarded.',
  aliases: {
    'Qwen2.5-Coder-32B': 'qwen2-5-coder-32b-instruct',
    'Qwen2.5-Coder-7B': 'qwen2-5-coder-7b-instruct',
    'Mistral-Small-3.2-24B': 'mistral-small-3-2',
    'Llama-3.1-8B': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(
      text,
      /Table 3:\s*Performance comparison across models and methods/i,
      /CP Solver Implementation Details/i,
      5000,
    );
    const rows: { model: string; harness: string; score: number }[] = [];
    const seen = new Set<string>();
    const addRow = (model: string, harness: string, score: number) => {
      const m = guardSnapshot(model);
      const key = `${m}::${harness}`;
      if (seen.has(key)) return;
      seen.add(key);
      rows.push({ model: m, harness, score });
    };

    // Parse Table 3 section-by-section (Baseline Methods vs Model Comparisons)
    const lines3 = sec3.split(/\r?\n/);
    let inModelComp = false;
    let curModel = '';
    for (let i = 0; i < lines3.length; i++) {
      const line = lines3[i];
      if (/Model Comparisons/i.test(line)) {
        inModelComp = true;
        curModel = '';
        continue;
      }
      if (/Previous Work/i.test(line)) {
        curModel = '';
        continue;
      }
      // Look ahead/behind for multi-line left-column model names
      const rowM = line.match(
        /^\s*(ChatGPT-4o|DeepSeek-V3|Qwen2\.5-Coder-32B|)\s+(Direct Solving|CoT(?:\s*\(one-shot\))?|RAG(?:\s*\(four-shot\))?|ConstraintLLM\s*\(w\/o?\s*ToT\))\s+(\d+(?:\.\d+)?)\s+/,
      );
      if (!rowM) {
        const lone = line.match(/^\s*(Qwen2\.5-Coder-32B|ChatGPT-4o|DeepSeek-V3)\s*$/);
        if (lone) curModel = lone[1];
        continue;
      }
      if (rowM[1]) curModel = rowM[1];
      let targetModel = curModel;
      if (!targetModel) {
        // Peek next line for vertically centered model label
        const nextM = (lines3[i + 1] ?? '').match(/^\s*(Qwen2\.5-Coder-32B|ChatGPT-4o|DeepSeek-V3)\b/);
        if (nextM) targetModel = nextM[1];
      }
      if (!targetModel) continue;
      if (inModelComp && targetModel === 'Qwen2.5-Coder-32B') {
        targetModel = 'ConstraintLLM-32B (SFT)';
      }
      const methodRaw = rowM[2].trim();
      const harness = /^CoT/i.test(methodRaw)
        ? 'CoT (1-shot)'
        : /^RAG/i.test(methodRaw)
          ? 'RAG (4-shot)'
          : methodRaw;
      addRow(targetModel, harness, Number(rowM[3]));
    }

    // Parse Table 10 (additional open-source models)
    const sec10 = sliceBetween(
      text,
      /Table 10:\s*Results showing the generalizability/i,
      /each level of thought/i,
      3000,
    );
    const lines10 = sec10.split(/\r?\n/);
    let cur10 = '';
    for (let i = 0; i < lines10.length; i++) {
      const line = lines10[i];
      const m = line.match(
        /^\s*(Mistral-Small-3\.2-24B|Qwen2\.5-Coder-7B|Llama-3\.1-8B|ConstraintLLM-32B\s*\(Ours\)|)\s+(CoT one-shot|RAG 4-shots|ConstraintLLM\s*\(w\/o ToT\))\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      let mdl = m[1].trim() || cur10;
      if (!mdl) {
        const nextM = (lines10[i + 1] ?? '').match(
          /^\s*(Mistral-Small-3\.2-24B|Qwen2\.5-Coder-7B|Llama-3\.1-8B|ConstraintLLM-32B\s*\(Ours\))/,
        );
        if (nextM) mdl = nextM[1].trim();
      }
      if (m[1].trim()) cur10 = m[1].trim();
      if (!mdl) continue;
      if (/ConstraintLLM-32B/i.test(mdl)) mdl = 'ConstraintLLM-32B (SFT)';
      const methodRaw = m[2].trim();
      const harness = /^CoT/i.test(methodRaw)
        ? 'CoT (1-shot)'
        : /^RAG/i.test(methodRaw)
          ? 'RAG (4-shot)'
          : methodRaw;
      addRow(mdl, harness, Number(m[3]));
    }

    if (rows.length < 15) throw new Error(`induscp: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
