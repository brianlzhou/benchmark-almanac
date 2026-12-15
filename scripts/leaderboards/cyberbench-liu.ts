// CyberBench evaluates language models across ten cybersecurity NLP tasks including NER, summarization, QA, and classification.
// Reads Table 2 from the authors' paper PDF using the published Average column across all 10 tasks (higher is better).
// Fine-tuned CyberBench and CyberInstruct rows are kept under distinct names so they do not overwrite base Llama 2 scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://zefang-liu.github.io/files/liu2024cyberbench_paper.pdf';

const board: Leaderboard = {
  benchmark: 'cyberbench-liu',
  static: 'paper',
  url: 'https://github.com/jpmorganchase/CyberBench',
  feed: FEED,
  terms: 'Public author manuscript hosted at https://zefang-liu.github.io/files/liu2024cyberbench_paper.pdf alongside the Apache 2.0 CyberBench repository.',
  parts: {
    cyner: { name: 'CyNER (F1)', unit: '%', better: 'higher' },
    aptner: { name: 'APTNER (F1)', unit: '%', better: 'higher' },
    cynewsR1: { name: 'CyNews (ROUGE-1)', unit: '%', better: 'higher' },
    cynewsR2: { name: 'CyNews (ROUGE-2)', unit: '%', better: 'higher' },
    cynewsRL: { name: 'CyNews (ROUGE-L)', unit: '%', better: 'higher' },
    secMmlu: { name: 'SecMMLU (Accuracy)', unit: '%', better: 'higher' },
    cyQuiz: { name: 'CyQuiz (Accuracy)', unit: '%', better: 'higher' },
    mitre: { name: 'MITRE (Accuracy)', unit: '%', better: 'higher' },
    cve: { name: 'CVE (Accuracy)', unit: '%', better: 'higher' },
    web: { name: 'Web (F1)', unit: '%', better: 'higher' },
    email: { name: 'Email (F1)', unit: '%', better: 'higher' },
    http: { name: 'HTTP (F1)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Model                Average   CyNER')[1]?.split('Table 2: Evaluation results')[0];
    if (!block?.includes('GPT-4') || !block.includes('Falcon-7B')) {
      throw new Error('CyberBench Table 2 missing');
    }
    const rows: LeaderboardRow[] = [];
    let group = 'baseline';
    const lines = block.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/Fine-tuned models with CyberBench training data and MMLU/.test(line)) {
        group = 'cyberinstruct';
        continue;
      }
      if (/Fine-tuned models with CyberBench training data/.test(line)) {
        group = 'cyberbench-ft';
        continue;
      }
      const m = line.match(
        /^\s*([A-Za-z0-9.\-_]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)\/(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      let model = m[1].trim();
      if (model === 'Mistral-7B' && lines[i + 1]?.trim() === '-Instruct-v0.1') {
        model = 'Mistral-7B-Instruct-v0.1';
      }
      if (model === 'GPT-35-Turbo') model = 'GPT-3.5-Turbo';
      let setting = '5-shot retrieved examples';
      if (group === 'cyberbench-ft') {
        model = `${model} (CyberBench fine-tuned)`;
        setting = 'Fine-tuned on CyberBench';
      } else if (group === 'cyberinstruct') {
        model = `${model} (CyberInstruct)`;
        setting = 'Fine-tuned on CyberBench and MMLU science';
      }
      rows.push({
        model,
        score: Number(m[2]),
        setting,
        metrics: {
          cyner: Number(m[3]),
          aptner: Number(m[4]),
          cynewsR1: Number(m[5]),
          cynewsR2: Number(m[6]),
          cynewsRL: Number(m[7]),
          secMmlu: Number(m[8]),
          cyQuiz: Number(m[9]),
          mitre: Number(m[10]),
          cve: Number(m[11]),
          web: Number(m[12]),
          email: Number(m[13]),
          http: Number(m[14]),
        },
      });
    }
    return checked(rows, 16);
  },
};

export default board;
