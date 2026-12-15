import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2405.19088';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN_ALIASES: Record<string, string> = {
  'GPT-4': 'gpt-4v',
  'Claude-3': 'claude-3-opus',
  'LLaVA-1.6-34B': 'llava-v1-6-34b',
  'LLaVA-1.6-13B': 'llava-v1-6-vicuna-13b',
  'LLaVA-1.5-13B': 'llava-v1-5-13b',
  'InstructBlip-13B': 'instructblip-vicuna-13b',
  CogVLM: 'cogvlm-17b-chat',
  'Qwen-VL-Chat': 'qwen-vl-chat',
  'mPlug-Owl2': 'mplug-owl2-llama2-7b',
  'LLaVA-1.6-7B': 'llava-v1-6-mistral-7b',
  'InstructBlip-7B': 'instructblip-vicuna-7b',
  ChatGPT: 'gpt-3-5-turbo-jan-2024',
  'Llama-3-8B-Instruct': 'llama-3-8b',
};

export default {
  benchmark: 'cracking-the-code-of-juxtaposition',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Cracking the Code of Juxtaposition / YESBUT (arXiv:2405.19088, Table 2), licensed under CC BY-NC-ND 4.0.',
  parts: {
    philosophy: { name: 'Philosophy Accuracy', group: 'Tasks', unit: '%', better: 'higher' },
    title: { name: 'Title Accuracy', group: 'Tasks', unit: '%', better: 'higher' },
  },
  stats: {
    con_bert: { name: 'Contradiction BERTScore Recall', unit: '%', better: 'higher' },
    con_r2: { name: 'Contradiction ROUGE-2', unit: '%', better: 'higher' },
    con_gpt: { name: 'Contradiction GPT-3.5 Score', unit: 'score', better: 'higher' },
    lit_bert: { name: 'Literal BERTScore Recall', unit: '%', better: 'higher' },
    lit_r2: { name: 'Literal ROUGE-2', unit: '%', better: 'higher' },
    lit_gpt: { name: 'Literal GPT-3.5 Score', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Philosophy and Title multiple-choice accuracy (%) on YESBUT from Table 2 of Hu et al. (2024, arXiv:2405.19088). Higher is better. Text-only LLMs consume LLaVA-1.6-13B literal descriptions and are recorded as two-model pipelines. Appendix B.1 specifies gpt-4-vision-preview for GPT-4, Claude 3 Opus (2024-02-29) for Claude-3, gpt-3.5-turbo-0125 for ChatGPT, and Mistral-7B backbone for LLaVA-1.6-7B.',
  aliases: KNOWN_ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        t.rows.some((r) => r.includes('LLaVA-1.6-34B')) &&
        t.rows.some((r) => r.includes('InstructBlip-7B')),
    );
    if (!tbl) throw new Error('cracking-the-code-of-juxtaposition: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let section: 'vlm' | 'llm' = 'vlm';

    for (const row of tbl.rows) {
      const c0 = (row[0] ?? '').trim();
      const c1 = (row[1] ?? '').trim();
      if (/^VLMs$/i.test(c0)) {
        section = 'vlm';
      } else if (/^LLMs$/i.test(c0)) {
        section = 'llm';
      }

      let rawModel = '';
      let dataStart = 1;
      if (/^(VLMs|LLMs)$/i.test(c0)) {
        rawModel = c1;
        dataStart = 2;
      } else if (!c0 && c1) {
        rawModel = c1;
        dataStart = 2;
      } else {
        rawModel = c0;
        dataStart = 1;
      }

      if (
        !rawModel ||
        /^(Setting|Model|Literal|Contradiction|Philosophy|Title)$/i.test(rawModel) ||
        isRefRow(rawModel)
      ) {
        continue;
      }

      const valid = row
        .slice(dataStart)
        .map((c) => firstNum(c.trim()))
        .filter((n): n is number => n !== undefined);
      if (valid.length < 5) continue;

      const n = valid.length;
      const conBert = valid[n - 5];
      const conR2 = valid[n - 4];
      const conGpt = valid[n - 3];
      const phil = valid[n - 2];
      const title = valid[n - 1];

      const stats: Record<string, number> = {
        con_bert: conBert,
        con_r2: conR2,
        con_gpt: conGpt,
      };
      if (n >= 8) {
        stats.lit_bert = valid[0];
        stats.lit_r2 = valid[1];
        stats.lit_gpt = valid[2];
      }

      const name = KNOWN_ALIASES[rawModel] ? rawModel : guardSnapshot(rawModel);
      const metrics: Record<string, number> = { philosophy: phil, title, ...stats };
      if (section === 'llm') {
        rows.push({
          model: `LLaVA-1.6-13B + ${name}`,
          models: ['LLaVA-1.6-13B', name],
          score: round((phil + title) / 2, 2),
          metrics,
        });
      } else {
        rows.push({
          model: name,
          score: round((phil + title) / 2, 2),
          metrics,
        });
      }
    }

    if (rows.length < 10) {
      throw new Error(`cracking-the-code-of-juxtaposition: too few rows (${rows.length})`);
    }
    return rows;
  },
} satisfies Leaderboard;
