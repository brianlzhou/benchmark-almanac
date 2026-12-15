import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.428.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2304.02210';

export default {
  benchmark: 'document-mt-llm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Document-MT-LLM (ACL 2024 Findings, Table 3), licensed under CC BY 4.0.',
  parts: {
    zh_en_news: { name: 'Zh-En News', group: 'Zh-En', unit: 'score', better: 'higher' },
    zh_en_soc: { name: 'Zh-En Social', group: 'Zh-En', unit: 'score', better: 'higher' },
    zh_en_nov: { name: 'Zh-En Novel', group: 'Zh-En', unit: 'score', better: 'higher' },
    zh_en_qa: { name: 'Zh-En Q&A', group: 'Zh-En', unit: 'score', better: 'higher' },
    zh_en_ted: { name: 'Zh-En TED', group: 'Zh-En', unit: 'score', better: 'higher' },
    zh_en_nov_xl: { name: 'Zh-En Novel XL', group: 'Zh-En', unit: 'score', better: 'higher' },
    en_de_ted: { name: 'En-De TED', group: 'En-De', unit: 'score', better: 'higher' },
    en_de_news: { name: 'En-De News', group: 'En-De', unit: 'score', better: 'higher' },
    en_ru_par: { name: 'En-Ru ParaCrawl', group: 'En-Ru', unit: 'score', better: 'higher' },
    en_ru_sub: { name: 'En-Ru Subtitles', group: 'En-Ru', unit: 'score', better: 'higher' },
  },
  headline:
    'Average case-sensitive document-level BLEU (d-BLEU) across all 10 language-domain test sets in Table 3 of the ACL 2024 Findings paper, with per-domain d-BLEU scores in parts. Higher is better. Table 3 specifies Llama-2-chat as 7B and Llama-mt as fine-tuned Llama 7B. GPT-3.5 and GPT-4 are guarded because the August 2023 evaluation window conflicts with Footnote 11.',
  aliases: {
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /News\s+Soc\.\s+Nov\.\s+Q&A\s+TED\s+Nov\.XL/i, /Table 3:/i, 2500);

    const rowRe =
      /^\s*(Google|DeepL|Tencent|GPT-3\.5|GPT-4|Llama-2-chat|Llama-mt)\s+(sent|2K|4K|8K)\s+((?:\d+\.\d+\s*){11})\s*$/i;

    const mapModel = (raw: string, ctx: string): string => {
      if (/^Google$/i.test(raw)) return 'Google Translate';
      if (/^DeepL$/i.test(raw)) return 'DeepL Translate';
      if (/^Tencent$/i.test(raw)) return 'Tencent Translate';
      if (/^GPT-3\.5$/i.test(raw)) return guardSnapshot('GPT-3.5');
      if (/^GPT-4$/i.test(raw)) return guardSnapshot('GPT-4');
      if (/^Llama-2-chat$/i.test(raw)) return 'Llama-2-7B-Chat';
      if (/^Llama-mt$/i.test(raw)) return `Llama-MT-7B (${ctx})`;
      return raw;
    };

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const [zhNews, zhSoc, zhNov, zhQa, zhTed, zhNovXl, deTed, deNews, ruPar, ruSub, avg] = nums;
      rows.push({
        model: mapModel(m[1], m[2]),
        score: avg,
        metrics: {
          zh_en_news: zhNews,
          zh_en_soc: zhSoc,
          zh_en_nov: zhNov,
          zh_en_qa: zhQa,
          zh_en_ted: zhTed,
          zh_en_nov_xl: zhNovXl,
          en_de_ted: deTed,
          en_de_news: deNews,
          en_ru_par: ruPar,
          en_ru_sub: ruSub,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`document-mt-llm: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
