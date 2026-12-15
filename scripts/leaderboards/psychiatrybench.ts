import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import { flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.09711';

function extractTable6Rows(html: string): string[][] {
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fgMatch: string | undefined;
  for (const fm of html.matchAll(figRe)) {
    const capM = fm[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const cap = capM ? cleanLtxCell(capM[1]) : '';
    if (/Table 6\b/i.test(cap) && /15 selected LLMs/i.test(cap)) {
      fgMatch = fm[1];
      break;
    }
  }
  if (!fgMatch) throw new Error('psychiatrybench: Table 6 figure not found');

  const openIdx = fgMatch.search(/<table\b/i);
  if (openIdx < 0) throw new Error('psychiatrybench: Table 6 table tag not found');
  const tagRe = /<\/?table\b[^>]*>/gi;
  tagRe.lastIndex = openIdx;
  let depth = 0;
  let endIdx = -1;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(fgMatch))) {
    if (m[0].startsWith('</')) depth--;
    else depth++;
    if (depth === 0) {
      endIdx = m.index + m[0].length;
      break;
    }
  }
  if (endIdx < 0) throw new Error('psychiatrybench: unbalanced Table 6 HTML');
  const outer = fgMatch.slice(openIdx, endIdx);

  // Flatten nested LaTeXML \makecell inner <table> wrappers while preserving cell text
  let flat = '';
  let last = 0;
  let pos = 0;
  depth = 0;
  const innerRe = /<\/?table\b[^>]*>/gi;
  while ((m = innerRe.exec(outer))) {
    const isClose = m[0].startsWith('</');
    if (!isClose) {
      depth++;
      if (depth === 2) {
        flat += outer.slice(last, m.index);
        pos = m.index;
      }
    } else {
      if (depth === 2) {
        const inner = outer.slice(pos, m.index + m[0].length);
        flat += ` ${inner.replace(/<\/?(?:table|thead|tbody|tfoot|tr|td|th)\b[^>]*>/gi, ' ')} `;
        last = m.index + m[0].length;
      }
      depth--;
    }
  }
  flat += outer.slice(last);

  const rows: string[][] = [];
  for (const tr of flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
      cleanLtxCell(c[1]),
    );
    if (cells.length) rows.push(cells);
  }
  return rows;
}

function parseSlashPair(raw: string): [number, number] | undefined {
  const parts = cleanLtxCell(raw).split('/');
  if (parts.length < 2) return undefined;
  const a = firstNum(parts[0]);
  const b = firstNum(parts[1]);
  if (a === undefined || b === undefined) return undefined;
  return [a, b];
}

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw).replace(/\s+-/g, '-');
  if (/^DeepSeek-R1$/i.test(s)) return { model: 'DeepSeek-R1-0120' };
  if (/^DeepSeek-chat$/i.test(s)) return { model: 'DeepSeek Chat (ambiguous 67B/2024 Q4)' };
  if (/^Gemini 2\.0 Flash$/i.test(s)) return { model: 'Gemini 2.0 Flash (Feb 2025)' };
  if (/^Gemini 2\.5 Pro$/i.test(s)) return { model: 'Gemini 2.5 Pro Preview 03-25' };
  if (/^Gemini 2\.5 Flash$/i.test(s)) return { model: 'Gemini 2.5 Flash Preview 04-17', setting: 'non-thinking' };
  if (/^Gemini 2\.5 Flash \(T\)$/i.test(s)) return { model: 'Gemini 2.5 Flash Preview 04-17', setting: 'thinking' };
  if (/^Llama 3\.3 70B$/i.test(s)) return { model: 'Llama-3.3-70B-Instruct' };
  if (/^QWQ-32$/i.test(s)) return { model: 'QwQ-32B' };
  if (/^QWEN 3 32B$/i.test(s)) return { model: 'Qwen3-32B' };
  if (/^MedGemma$/i.test(s)) return { model: 'MedGemma-27B' };
  if (/^GPT-oss$/i.test(s)) return { model: 'gpt-oss-120b' };
  if (/^GPT 5 Medium \(T\)$/i.test(s)) return { model: 'GPT-5', setting: 'medium' };
  if (/^Sonnet 4$/i.test(s)) return { model: 'Claude Sonnet 4' };
  if (/^Sonnet 4\.5$/i.test(s)) return { model: 'Claude Sonnet 4.5', setting: 'standard' };
  if (/^Sonnet 4\.5 \(T\)$/i.test(s)) return { model: 'Claude Sonnet 4.5', setting: 'thinking' };
  return { model: s };
}

export default {
  benchmark: 'psychiatrybench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PsychiatryBench (arXiv:${ARXIV}, Tables 3, 4, and 6), arXiv.org perpetual non-exclusive license.`,
  parts: {
    diagnosis: { name: 'Diagnosis', group: 'Clinical Tasks', unit: '%', better: 'higher' },
    treatment: { name: 'Treatment', group: 'Clinical Tasks', unit: '%', better: 'higher' },
    treatmentFollowUp: { name: 'Treatment Follow-Up', group: 'Clinical Tasks', unit: '%', better: 'higher' },
    classCategoriesAcc: { name: 'Classification Categories Acc', group: 'Classification', unit: '%', better: 'higher' },
    classSpecificAcc: { name: 'Classification Specific Acc', group: 'Classification', unit: '%', better: 'higher' },
    managementPlan: { name: 'Management Plan', group: 'Clinical Tasks', unit: '%', better: 'higher' },
    clinicalApproach: { name: 'Clinical Approach', group: 'Clinical Tasks', unit: '%', better: 'higher' },
    mentalQa: { name: 'Mental QA', group: 'QA & Exams', unit: '%', better: 'higher' },
    sequentialQa: { name: 'Sequential QA', group: 'QA & Exams', unit: '%', better: 'higher' },
    mcq: { name: 'MCQ', group: 'QA & Exams', unit: '%', better: 'higher' },
    exams: { name: 'Exams', group: 'QA & Exams', unit: '%', better: 'higher' },
    emi: { name: 'Extended Matching Items (EMI)', group: 'QA & Exams', unit: '%', better: 'higher' },
  },
  stats: {
    classCategoriesF1: { name: 'Classification Categories F1', unit: '%', better: 'higher' },
    classSpecificF1: { name: 'Classification Specific F1', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average score (AVG., %) across all 11 psychiatric diagnostic and clinical reasoning tasks from Table 6 of PsychiatryBench (arXiv:2509.09711), with per-task accuracies and LLM-judge similarity scores in parts and weighted classification F1 scores in stats. Tables 3 and 4 specify Gemini 2.5 Pro Preview 03-25, Gemini 2.5 Flash Preview 04-17, Gemini 2 Flash (2025 Q1), DeepSeek-R1 (671B, 2025 Q1), GPT-OSS 120B, and MedGemma 27B, while DeepSeek Chat (listed as 67B, 2024 Q4) is guarded.',
  aliases: {
    'DeepSeek-R1-0120': 'deepseek-r1',
    'Gemini 2.0 Flash (Feb 2025)': 'gemini-2-0-flash-feb-2025',
    'Gemini 2.5 Pro Preview 03-25': 'gemini-2-5-pro-mar-2025',
    'Gemini 2.5 Flash Preview 04-17': 'gemini-2-5-flash-apr-2025',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'QwQ-32B': 'qwq-32b',
    'Qwen3-32B': 'qwen3-32b',
    'gpt-oss-120b': 'gpt-oss-120b',
    'GPT-5': 'gpt-5',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tRows = extractTable6Rows(html);
    const details = flatPaperTables(html).map(grid).filter((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Size (Parameters)');
    if (details.length !== 2) throw new Error('PsychiatryBench model metadata tables changed');
    const meta = new Map<string, { open: boolean; params?: number }>();
    for (const table of details) {
      for (const [name, size, source] of table.slice(1)) {
        if (!name || !/^(Open|Closed)-source$/.test(source)) continue;
        const key = name.replace(/\s*\[\s*\d+\s*\]\s*$/, '').trim();
        const count = size?.match(/^(\d+(?:\.\d+)?)B$/);
        if (meta.has(key)) throw new Error('Duplicate PsychiatryBench model metadata: ' + key);
        meta.set(key, { open: source === 'Open-source', ...(count ? { params: Number(count[1]) } : {}) });
      }
    }
    // Source spellings in Table 6 → Tables 3 and 4. Keep DeepSeek Chat unlisted.
    const inventory: Record<string, string> = {
      'DeepSeek-R1': 'DeepSeek-R1',
      'DeepSeek-chat': 'DeepSeek Chat',
      'Gemini 2.0 Flash': 'Gemini 2 Flash',
      'Gemini 2.5 Pro': 'Gemini 2.5 Pro Preview 03-25',
      'Gemini 2.5 Flash': 'Gemini 2.5 Flash Preview 04-17',
      'Gemini 2.5 Flash (T)': 'Gemini 2.5 Flash Preview 04-17 Thinking',
      'Llama 3.3 70B': 'LLaMA 3.3 70B',
      'QWQ-32': 'QWQ 32',
      'QWEN 3 32B': 'Qwen 3 32B',
      MedGemma: 'MedGemma',
      'GPT-oss': 'GPT-OSS',
      'GPT 5 Medium (T)': 'GPT 5 Medium Thinking',
      'Sonnet 4': 'Claude Sonnet 4',
      'Sonnet 4.5': 'Claude Sonnet 4.5',
      'Sonnet 4.5 (T)': 'Claude Sonnet 4.5 Thinking',
    };

    const rows: LeaderboardRow[] = [];
    for (const r of tRows.slice(2)) {
      if (r.length < 14) continue;
      const raw = r[0];
      const diag = firstNum(r[1]);
      const trt = firstNum(r[2]);
      const fu = firstNum(r[3]);
      const clsCat = parseSlashPair(r[4]);
      const clsSp = parseSlashPair(r[5]);
      const mgmt = firstNum(r[6]);
      const appr = firstNum(r[7]);
      const mqa = firstNum(r[8]);
      const sqa = firstNum(r[9]);
      const mcq = firstNum(r[10]);
      const exams = firstNum(r[11]);
      const emi = firstNum(r[12]);
      const avg = firstNum(r[13]);
      if (
        !raw ||
        diag === undefined ||
        trt === undefined ||
        fu === undefined ||
        !clsCat ||
        !clsSp ||
        mgmt === undefined ||
        appr === undefined ||
        mqa === undefined ||
        sqa === undefined ||
        mcq === undefined ||
        exams === undefined ||
        emi === undefined ||
        avg === undefined
      ) {
        continue;
      }
      const mapped = mapModel(raw);
      const name = inventory[cleanLtxCell(raw).replace(/\s+-/g, '-')];
      const modelInfo = meta.get(name);
      if (!modelInfo) throw new Error('Missing PsychiatryBench metadata for ' + raw);
      rows.push({
        model: mapped.model,
        ...modelInfo,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: avg,
        metrics: {
          diagnosis: diag,
          treatment: trt,
          treatmentFollowUp: fu,
          classCategoriesAcc: clsCat[1],
          classSpecificAcc: clsSp[1],
          managementPlan: mgmt,
          clinicalApproach: appr,
          mentalQa: mqa,
          sequentialQa: sqa,
          mcq,
          exams,
          emi,
          classCategoriesF1: round(clsCat[0] * 100, 1),
          classSpecificF1: round(clsSp[0] * 100, 1),
        },
      });
    }
    if (rows.length !== 15) throw new Error(`psychiatrybench: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
