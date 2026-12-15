import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
} from '../lib/boards/pb2-ax11-tables.ts';

// OIG-Bench (arXiv:2510.00069)
// Table 1: Performance of 29 MLLMs (24 open-source + 5 proprietary) on
// One-Image Guide comprehension across Overall (%) and 5 dimensions:
//   Description Generation (Semantic Consistency, Text Recognition,
//   Detail Coverage, Hallucination Control) and VQA (Reasoning Ability).
// Excludes the "System" multi-agent annotation pipeline control row.
//
// Table 1 header contains nested <table> tags in LaTeXML HTML, so we extract
// Table 1's <figure> and parse its data <tr> rows directly (skipping rows
// containing nested <table> elements).
//
// Open-source architectures verified from Table 4:
//   LLaVA-1.5 7B/13B -> LLaVA-v1.5-7B / LLaVA-v1.5-13B (2023-10-05)
//   LLaVA-1.6 7B/13B -> Language Part: Vicuna-7B / Vicuna-13B -> LLaVA-v1.6-Vicuna-7B / 13B (2024-01-31)
//   Yi-VL 6B/34B -> Yi-VL-6B / Yi-VL-34B (2023-12-25)
//   InternVL2 26B/40B, InternVL2.5 8B/26B/38B/78B, InternVL3 9B/14B/38B/78B, InternVL3.5 8B/14B/38B
//   Qwen2-VL 7B/72B -> Qwen2-VL-7B-Instruct / Qwen2-VL-72B-Instruct
//   Qwen2.5-VL 7B/32B/72B -> Qwen2.5-VL-7B / 32B / 72B
// Proprietary: GPT-5, Claude-4-sonnet, Claude-3-7-sonnet;
//   GPT-4o & Gemini-1.5-pro are undated -> guardSnapshot().

const ARXIV_ID = '2510.00069';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

function mapOpenModel(family: string, scale: string): string {
  const f = cleanLtxCell(family);
  const s = cleanLtxCell(scale);
  if (/^LLaVA-1\.5$/i.test(f)) return `llava-v1.5-${s.toLowerCase()}`;
  if (/^LLaVA-1\.6$/i.test(f)) return `llava-v1.6-vicuna-${s.toLowerCase()}`;
  if (/^Yi-VL$/i.test(f)) return `Yi-VL-${s}`;
  if (/^Qwen2-VL$/i.test(f)) return `Qwen2-VL-${s}-Instruct`;
  if (/^Qwen2\.5-VL$/i.test(f)) return `Qwen2.5-VL-${s}`;
  if (/^InternVL/i.test(f)) return `${f}-${s}`;
  return `${f}-${s}`;
}

function mapProprietaryModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-5$/i.test(s) || /^GPT5$/i.test(s)) return 'GPT-5';
  if (/^Claude-4-sonnet$/i.test(s)) return 'Claude Sonnet 4';
  if (/^Claude-3-7-sonnet$/i.test(s)) return 'Claude 3.7 Sonnet';
  return guardSnapshot(s);
}

function stripTags(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8211;|&ndash;/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export default {
  benchmark: 'oig-bench',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Overall score (%) across 29 MLLMs on OIG-Bench (Table 1), averaging four One-Image Guide description generation criteria and VQA reasoning accuracy.',
  terms: 'Published under CC BY 4.0 (arXiv:2510.00069).',
  parts: {
    semanticConsistency: {
      name: 'Semantic Consistency',
      unit: '%',
      group: 'Description Generation',
    },
    textRecognition: {
      name: 'Text Recognition',
      unit: '%',
      group: 'Description Generation',
    },
    detailCoverage: {
      name: 'Detail Coverage',
      unit: '%',
      group: 'Description Generation',
    },
    hallucinationControl: {
      name: 'Hallucination Control',
      unit: '%',
      group: 'Description Generation',
    },
    reasoningAbility: {
      name: 'Reasoning Ability',
      unit: '%',
      group: 'VQA',
    },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);

    const figMatches = [
      ...html.matchAll(/<figure[^>]*ltx_table[^>]*>([\s\S]*?)<\/figure>/gi),
    ];
    const fig = figMatches.find((m) =>
      /Table\s*1\b[\s\S]{0,200}(OIG-Bench|Performance|MLLMs)/i.test(
        stripTags(m[1] ?? ''),
      ),
    );
    if (!fig) throw new Error('oig-bench: Table 1 figure not found');

    const figHtml = fig[1] ?? '';
    const tbody =
      figHtml.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? figHtml;
    const trMatches = [...tbody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

    const rows: LeaderboardRow[] = [];
    let section: 'open' | 'proprietary' | '' = '';
    let currentFamily = '';

    for (const tr of trMatches) {
      const inner = tr[1] ?? '';
      if (/<table\b/i.test(inner)) continue;

      const cells = [
        ...inner.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi),
      ].map((c) => cleanLtxCell(stripTags(c[1] ?? '')));
      if (cells.length === 0) continue;

      const first = cells[0] ?? '';
      if (/^Open-Source MLLMs$/i.test(first)) {
        section = 'open';
        currentFamily = '';
        continue;
      }
      if (/^Proprietary MLLMs$/i.test(first)) {
        section = 'proprietary';
        currentFamily = '';
        continue;
      }
      if (/^System$/i.test(first) || /^Multi-Agent/i.test(first)) {
        break;
      }
      if (!section) continue;

      let model = '';
      let numStart = -1;

      if (section === 'open') {
        if (cells.length === 8) {
          currentFamily = first;
          const scale = cells[1] ?? '';
          model = mapOpenModel(currentFamily, scale);
          numStart = 2;
        } else if (cells.length === 7 && currentFamily) {
          const scale = first;
          model = mapOpenModel(currentFamily, scale);
          numStart = 1;
        } else {
          continue;
        }
      } else {
        if (cells.length === 8) {
          model = mapProprietaryModel(first);
          numStart = 2;
        } else {
          continue;
        }
      }

      const overall = firstNum(cells[numStart]);
      const semCons = firstNum(cells[numStart + 1]);
      const textRec = firstNum(cells[numStart + 2]);
      const detailCov = firstNum(cells[numStart + 3]);
      const hallCtrl = firstNum(cells[numStart + 4]);
      const reasoning = firstNum(cells[numStart + 5]);

      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (semCons !== undefined) metrics.semanticConsistency = semCons;
      if (textRec !== undefined) metrics.textRecognition = textRec;
      if (detailCov !== undefined) metrics.detailCoverage = detailCov;
      if (hallCtrl !== undefined) metrics.hallucinationControl = hallCtrl;
      if (reasoning !== undefined) metrics.reasoningAbility = reasoning;

      rows.push({
        model,
        score: overall,
        metrics,
      });
    }

    if (rows.length < 29) {
      throw new Error(
        `oig-bench: expected 29 MLLM rows from Table 1, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
