import {
  fetchArxivHtml,
  firstNum,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.22159';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen3-8B-Base': 'qwen3-8b-base',
  'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  'Qwen3-8B': 'qwen3-8b',
  'Qwen3-32B': 'qwen3-32b',
  'GPT-5': 'gpt-5',
};

export default {
  benchmark: 'redsage-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from RedSage-Bench (arXiv:2601.22159, Tables 4 and 13), licensed under CC BY 4.0.',
  parts: {
    knowledge_gen: { name: 'Knowledge General', group: 'Categories', unit: '%', better: 'higher' },
    knowledge_frm: { name: 'Knowledge Frameworks', group: 'Categories', unit: '%', better: 'higher' },
    skill_off: { name: 'Offensive Skills', group: 'Categories', unit: '%', better: 'higher' },
    tools_cli: { name: 'CLI Tools', group: 'Categories', unit: '%', better: 'higher' },
    tools_kali: { name: 'Kali Tools', group: 'Categories', unit: '%', better: 'higher' },
  },
  headline:
    'Zero-shot Macro Accuracy (%) across all five cybersecurity domains on RedSage-MCQ from Tables 4 and 13 of arXiv:2601.22159. Higher is better. Domain fine-tuned models and the pretrained Llama-3.1-8B base checkpoint remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const allTables = parseAllHtmlTables(html);
    const t4 = allTables.find(
      (t) =>
        t.rows.some((r) => /Base Model Evaluation \(Text Completion\)/i.test(r[0] ?? '')) &&
        t.rows.some((r) => /^RedSage-8B-DPO$/i.test((r[0] ?? '').trim())),
    );
    const t13 = allTables.find((t) =>
      t.rows.some((r) => /^RedSage-32B-LoRA-Ins-0\.5$/i.test((r[0] ?? '').trim()) && r[1] === '87.53'),
    );
    if (!t4 || !t13) throw new Error('redsage-bench: Tables 4 or 13 not found');

    const rows: LeaderboardRow[] = [];
    let setting = 'Text Completion';
    for (const r of t4.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model Name|Acc)$/i.test(raw)) continue;
      if (/Base Model Evaluation/i.test(raw)) {
        setting = 'Text Completion';
        continue;
      }
      if (/Instruct Model Evaluation|Larger Instruct/i.test(raw)) {
        setting = 'Chat Template';
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [macroAcc, gen, frm, off, cli, kali] = nums;
      const model = raw === 'Llama-3.1-8B' ? 'Llama-3.1-8B (Base)' : raw;
      rows.push({
        model,
        setting,
        score: macroAcc,
        metrics: {
          knowledge_gen: gen,
          knowledge_frm: frm,
          skill_off: off,
          tools_cli: cli,
          tools_kali: kali,
        },
      });
    }

    const loraRow = t13.rows.find((r) => /^RedSage-32B-LoRA-Ins-0\.5$/i.test((r[0] ?? '').trim()));
    if (loraRow) {
      const nums = loraRow.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length >= 6) {
        const [macroAcc, gen, frm, off, cli, kali] = nums;
        rows.push({
          model: 'RedSage-32B-LoRA-Ins-0.5',
          setting: 'Chat Template',
          score: macroAcc,
          metrics: {
            knowledge_gen: gen,
            knowledge_frm: frm,
            skill_off: off,
            tools_cli: cli,
            tools_kali: kali,
          },
        });
      }
    }

    if (rows.length !== 18) {
      throw new Error(`redsage-bench: expected 18 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
