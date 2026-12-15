import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.507.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.acl-long.507/';

export default {
  benchmark: 'f-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from F-Eval (ACL 2024, Tables 8, 9, and 10), licensed under CC BY 4.0.',
  parts: {
    expression: { name: 'Expression', group: 'Dimension', unit: 'score', better: 'higher' },
    commonsense: { name: 'Commonsense', group: 'Dimension', unit: 'score', better: 'higher' },
    logic: { name: 'Logic', group: 'Dimension', unit: 'score', better: 'higher' },
    word_diversity: { name: 'Word Diversity', group: 'Expression', unit: 'score', better: 'higher' },
    informative: { name: 'Informative', group: 'Expression', unit: 'score', better: 'higher' },
    rule_following: { name: 'Rule Following', group: 'Expression', unit: 'score', better: 'higher' },
    emotion_consistency: { name: 'Emotion Consistency', group: 'Expression', unit: 'score', better: 'higher' },
    commonsense_triple: { name: 'Commonsense Triple', group: 'Commonsense', unit: 'score', better: 'higher' },
    commonsenseqa: { name: 'CommonsenseQA', group: 'Commonsense', unit: 'score', better: 'higher' },
    textbookqa: { name: 'TextbookQA', group: 'Commonsense', unit: 'score', better: 'higher' },
    story: { name: 'Story', group: 'Commonsense', unit: 'score', better: 'higher' },
    instruction: { name: 'Instruction', group: 'Commonsense', unit: 'score', better: 'higher' },
    icl: { name: 'ICL', group: 'Logic', unit: 'score', better: 'higher' },
    cot: { name: 'CoT', group: 'Logic', unit: 'score', better: 'higher' },
    fallacy_attack: { name: 'Fallacy Attack', group: 'Logic', unit: 'score', better: 'higher' },
    contradiction: { name: 'Contradiction', group: 'Logic', unit: 'score', better: 'higher' },
    coreference: { name: 'Coreference', group: 'Logic', unit: 'score', better: 'higher' },
    anomaly_detection: { name: 'Anomaly Detection', group: 'Logic', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean of the three dimension averages (Expression, Commonsense, and Logic from Tables 8, 9, and 10 of the ACL 2024 F-Eval paper, 0 to 100 scale), which matches the exact overall ranking in Table 4. Higher is better. Footnotes 2 and 3 identify GPT4.0 as gpt-4-1106-preview and GPT3.5 as gpt-3.5-turbo-1106, and Appendix D specifies base checkpoints for open-weight models.',
  aliases: {
    'Llama-2-7B': 'llama-2-7b',
    'Llama-2-13B': 'llama-2-13b',
    'Baichuan2-7B': 'baichuan-2-7b',
    'Baichuan2-13B': 'baichuan2-13b',
    'Qwen-7B': 'qwen-7b',
    'ChatGLM2-6B': 'chatglm2-6b',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec8 = sliceBetween(text, /Model\s+Word Diversity\s+Informative/i, /Table 8:/i, 2500);
    const sec9 = sliceBetween(text, /Model\s+Commonsense Triple\s+CommonsenseQA/i, /Table 9:/i, 2500);
    const sec10 = sliceBetween(text, /Model\s+ICL\s+COT\s+Fallacy Attack/i, /Table 10:/i, 2500);

    const rows8 = parsePdfRows(sec8, { minNums: 5, maxNums: 5 });
    const rows9 = parsePdfRows(sec9, { minNums: 6, maxNums: 6 });
    const rows10 = parsePdfRows(sec10, { minNums: 7, maxNums: 7 });

    if (rows8.length !== 13 || rows9.length !== 13 || rows10.length !== 13) {
      throw new Error(`f-eval: expected 13 rows per table, got ${rows8.length}/${rows9.length}/${rows10.length}`);
    }

    const by9 = new Map(rows9.map((r) => [r.label.toLowerCase(), r.nums]));
    const by10 = new Map(rows10.map((r) => [r.label.toLowerCase(), r.nums]));

    const mapModel = (raw: string): string => {
      if (/^Llama2-7B$/i.test(raw)) return 'Llama-2-7B';
      if (/^Llama2-13B$/i.test(raw)) return 'Llama-2-13B';
      if (/^Baichuan2-7B$/i.test(raw)) return 'Baichuan2-7B';
      if (/^Baichuan2-13B$/i.test(raw)) return 'Baichuan2-13B';
      if (/^Qwen-7B$/i.test(raw)) return 'Qwen-7B';
      if (/^Qwen-14B$/i.test(raw)) return 'Qwen-14B-Base';
      if (/^Qwen-72B$/i.test(raw)) return 'Qwen-72B-Base';
      if (/^ChatGLM2$/i.test(raw)) return 'ChatGLM2-6B';
      if (/^ChatGLM3-base$/i.test(raw)) return 'ChatGLM3-6B-Base';
      if (/^DeepSeek-7B$/i.test(raw)) return 'DeepSeek-LLM-7B-Base';
      if (/^DeepSeek-67B$/i.test(raw)) return 'DeepSeek-LLM-67B-Base';
      if (/^GPT3\.5$/i.test(raw)) return 'gpt-3.5-turbo-1106';
      if (/^GPT4\.0$/i.test(raw)) return 'gpt-4-1106-preview';
      return raw;
    };

    const rows: LeaderboardRow[] = rows8.map((r) => {
      const k = r.label.toLowerCase();
      const n8 = r.nums;
      const n9 = by9.get(k);
      const n10 = by10.get(k);
      if (!n9 || !n10) throw new Error(`f-eval: missing table match for ${r.label}`);
      const overall = round((n8[4] + n9[5] + n10[6]) / 3, 2);
      return {
        model: mapModel(r.label),
        score: overall,
        metrics: {
          expression: n8[4],
          commonsense: n9[5],
          logic: n10[6],
          word_diversity: n8[0],
          informative: n8[1],
          rule_following: n8[2],
          emotion_consistency: n8[3],
          commonsense_triple: n9[0],
          commonsenseqa: n9[1],
          textbookqa: n9[2],
          story: n9[3],
          instruction: n9[4],
          icl: n10[0],
          cot: n10[1],
          fallacy_attack: n10[2],
          contradiction: n10[3],
          coreference: n10[4],
          anomaly_detection: n10[5],
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
