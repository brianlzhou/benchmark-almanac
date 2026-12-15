import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.482.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.13458';

// Column 6 (LLaMA3-MI†) is explicitly defined as an oracle model exposed to MedINST32 training sets (Section 3.3) and omitted.
const MODELS = [
  'Meta-Llama-3-8B-Instruct',
  'BioMistral-7B',
  'MMed-LLaMA-3-EnIns',
  guardSnapshot('GPT-4o'),
  'LLaMA3-MI32',
  'MMedL3-MI32',
] as const;

const DATASET_CATEGORY: Record<string, string> = {
  'NCBI-disease': 'ner',
  BC5CDR: 'ner',
  AnEM: 'ner',
  'BioNLP-2009': 'ner',
  'BioNLP-2011-GE': 'ner',
  'BioNLP-2011-ID': 'ner',
  'BioNLP-2011-REL': 'ner',
  'BioNLP-2013-CG': 'ner',
  'BioNLP-2013-GE': 'ner',
  'BioNLP-2013-GRO': 'ner',
  'BioNLP-2013-PC': 'ner',
  BioRED: 'ner',
  'tmVar-v3': 'ner',
  'BioASQ-Task-B-yesno': 'qa',
  'PubMedQA-labeled': 'qa',
  MedQA: 'qa',
  SciFact: 'te',
  ManConCorpus: 'te',
  CoVERt: 'te',
  'Hallmarks-of-Cancer': 'txtclass',
  MedDialog: 'txtclass',
  MeDAL: 'ned',
  'tmVar-v3-NED': 'ned',
  'AnEM-RE': 're',
  'BC5CDR-RE': 're',
  'BioInfer-RE': 're',
  'AnEM-COREF': 'coref',
  'MLEE-COREF': 'coref',
  'Multi-XScience': 'sum',
  'MLEE-EE': 'ee',
  BIOSSES: 'sts',
  ParaMed: 'transl',
};

export default {
  benchmark: 'medinst32',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MedINST32 (EMNLP 2024 Findings, 2024.findings-emnlp.482, Table 3), licensed under CC BY 4.0.',
  parts: {
    ner: { name: 'Named Entity Recognition (NER)', group: 'Task Category', unit: 'score', better: 'higher' },
    qa: { name: 'Question Answering (QA)', group: 'Task Category', unit: 'score', better: 'higher' },
    te: { name: 'Textual Entailment (TE)', group: 'Task Category', unit: 'score', better: 'higher' },
    txtclass: { name: 'Text Classification (TXTCLASS)', group: 'Task Category', unit: 'score', better: 'higher' },
    ned: { name: 'Named Entity Disambiguation (NED)', group: 'Task Category', unit: 'score', better: 'higher' },
    re: { name: 'Relation Extraction (RE)', group: 'Task Category', unit: 'score', better: 'higher' },
    coref: { name: 'Coreference Resolution (COREF)', group: 'Task Category', unit: 'score', better: 'higher' },
    sum: { name: 'Summarization (SUM)', group: 'Task Category', unit: 'score', better: 'higher' },
    ee: { name: 'Event Extraction (EE)', group: 'Task Category', unit: 'score', better: 'higher' },
    transl: { name: 'Translation (TRANSL)', group: 'Task Category', unit: 'score', better: 'higher' },
  },
  stats: {
    sts_biosses_mse: { name: 'STS BIOSSES MSE', unit: 'score', better: 'lower' },
  },
  headline:
    'Unweighted mean score (0 to 100 scale) across all 31 higher-is-better tasks in Table 3 of the MedINST32 paper (EMNLP 2024 Findings), spanning NER, QA, TE, TXTCLASS, NED, RE, COREF, SUM, EE, and TRANSL, with the lower-is-better STS BIOSSES MSE reported separately in stats. Higher is better. Baselines use 2-shot prompting and MI32 fine-tuned models use zero-shot prompting per Table 3. Oracle LLaMA3-MI (trained on MedINST32 training sets) is omitted, LLaMA3 is Meta-Llama-3-8B-Instruct per Section 3.3 and Table 7, and undated GPT-4o is guarded.',
  aliases: {
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Category\s+Dataset\s+Difficulty Level\s+Metric/i, /Table 3:/i, 8000);
    const rowRe =
      /\b([A-Za-z0-9-]+)\s+([1-4])\s+(?:Label-F1|Entity-F1|EM|Rouge-L|MSE↓)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/;

    const byCat: Record<string, number[][]> = {};
    let taskCount = 0;
    let biossesMse: number[] | null = null;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const ds = m[1];
      const cat = DATASET_CATEGORY[ds];
      if (!cat) continue;
      const vals = m.slice(3, 9).map(Number); // First 6 columns (omit column 7 = oracle LLaMA3-MI†)
      taskCount++;
      if (cat === 'sts') {
        biossesMse = vals;
      } else {
        (byCat[cat] ??= []).push(vals);
      }
    }
    if (taskCount !== 32 || !biossesMse) {
      throw new Error(`medinst32: expected 32 tasks including BIOSSES, got ${taskCount}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      const all31: number[] = [];
      const metrics: Record<string, number> = {
        sts_biosses_mse: biossesMse[i],
      };
      for (const [cat, taskVals] of Object.entries(byCat)) {
        const scores = taskVals.map((v) => v[i]);
        all31.push(...scores);
        metrics[cat] = round(scores.reduce((a, b) => a + b, 0) / scores.length, 2);
      }
      rows.push({
        model: MODELS[i],
        score: round(all31.reduce((a, b) => a + b, 0) / all31.length, 2),
        metrics,
      });
    }
    return rows;
  },
} satisfies Leaderboard;
