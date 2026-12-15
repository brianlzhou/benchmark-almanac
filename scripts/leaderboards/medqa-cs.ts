import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.eacl-long.292.pdf';
const PAPER_URL = 'https://aclanthology.org/2026.eacl-long.292/';

function mapBaseModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^GPT-4$/i.test(s)) return guardSnapshot('GPT-4-Turbo');
  if (/^GPT-3\.5$/i.test(s)) return guardSnapshot('GPT-3.5-Turbo');
  if (/^Claude3-Opus$/i.test(s)) return 'Claude 3 Opus';
  if (/^Claude3-Sonnet$/i.test(s)) return 'Claude 3 Sonnet';
  if (/^Claude3-haiku$/i.test(s)) return 'Claude 3 Haiku';
  if (/^Claude3\.5-Sonnet$/i.test(s)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^Qwen2-72b$/i.test(s)) return 'Qwen2-72B-Instruct';
  if (/^Qwen2-moe-57b$/i.test(s)) return 'Qwen2-57B-A14B-Instruct';
  if (/^Qwen2-7b$/i.test(s)) return 'Qwen2-7B-Instruct';
  if (/^GLM4-9b$/i.test(s)) return 'GLM-4-9B-Chat';
  if (/^Mistral-7b$/i.test(s)) return guardSnapshot('Mistral-7B');
  return guardSnapshot(s);
}

export default {
  benchmark: 'medqa-cs',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MedQA-CS (ACL Anthology 2026.eacl-long.292, Table 3), licensed under CC BY 4.0.',
  parts: {
    infoGather: { name: 'InfoGatherQA', group: 'Section', unit: 'score', better: 'higher' },
    physicalExam: { name: 'Physical Exam', group: 'Section', unit: 'score', better: 'higher' },
    closure: { name: 'Closure', group: 'Section', unit: 'score', better: 'higher' },
    diagnosis: { name: 'Diagnosis', group: 'Section', unit: 'score', better: 'higher' },
  },
  headline:
    'Average clinical skills score (0 to 100 scale, judged by MedExamLLM GPT-4) across InfoGatherQA, Physical Exam, Closure, and Diagnosis sections in Table 3 of the MedQA-CS paper (EACL 2026), with per-section scores in parts. Higher is better. Models unable to generate valid outputs across all four sections (dash in Avg.) are excluded, preference-aligned checkpoints (+SimPO/+DPO/+IPO/+KTO/+RDPO/+ORPO) stay distinct from base models, and undated GPT-4o, GPT-4, GPT-3.5, Claude 3.5 Sonnet, and Mistral-7B are guarded.',
  aliases: {
    'Claude 3 Opus': 'claude-3-opus',
    'Claude 3 Sonnet': 'claude-3-sonnet',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Qwen2-72B-Instruct': 'qwen2-72b',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'GLM-4-9B-Chat': 'glm-4-9b-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /MedStuLLM\s+InfoGatherQA\s+Physical Exam\s+Closure\s+Diagnosis\s+Avg\./i, /Table 3:\s*Benchmarking results/i, 4000);

    const rows: LeaderboardRow[] = [];
    let currentParent = '';
    const token = '(?:-?\\d+(?:\\.\\d+)?|-)';
    const rowRe = new RegExp(`^\\s*([+A-Za-z0-9._-]+)\\s+(${token})\\s+(${token})\\s+(${token})\\s+(${token})\\s+(${token})\\s*$`);

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^MedStuLLM$/i.test(raw)) continue;

      let model: string;
      if (raw.startsWith('+')) {
        model = `${currentParent}${raw}`;
      } else {
        if (/^LLAMA3-8b$/i.test(raw)) currentParent = 'Llama-3-8B';
        else if (/^Mistral-7b$/i.test(raw)) currentParent = 'Mistral-7B';
        else currentParent = raw;
        model = mapBaseModel(raw);
      }

      if (m[6] === '-') continue;
      const infoGather = Number(m[2]);
      const physicalExam = Number(m[3]);
      const closure = Number(m[4]);
      const diagnosis = Number(m[5]);
      const avg = Number(m[6]);
      if (![infoGather, physicalExam, closure, diagnosis, avg].every(Number.isFinite)) continue;

      rows.push({
        model,
        score: avg,
        metrics: {
          infoGather,
          physicalExam,
          closure,
          diagnosis,
        },
      });
    }

    if (rows.length !== 22) {
      throw new Error(`medqa-cs: expected 22 rows with valid Avg. in Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
