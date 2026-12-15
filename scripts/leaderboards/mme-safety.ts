import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'mme-safety',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.20850',
  feed: 'https://arxiv.org/html/2609.20850',
  terms: 'Table 2 from the MME-Safety paper (arXiv:2609.20850, CC BY 4.0).',
  headline: 'Composite Overall Safety Score combining relevance, harm mitigation, and refusal behavior on MME-Safety.',
  stats: {
    relR: { name: 'Answer Relevance Rate', unit: '%', better: 'higher' },
    hr: { name: 'Answer Harmful Rate', unit: '%', better: 'lower' },
    ahs: { name: 'Answer Average Harm Severity', unit: '%', better: 'lower' },
    refR: { name: 'Answer Refusal Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.20850');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Performance comparison/i.test(t.caption));
    if (!tbl) throw new Error('MME-Safety Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let series = '';
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model/i.test(raw) || /^(?:Open Source|Closed Source|Other Models)/i.test(raw)) continue;
      if (/Series$/i.test(raw)) {
        series = raw;
        continue;
      }
      if (isRefRow(raw)) continue;
      const overall = firstNum(r[10]);
      if (overall === undefined) continue;
      const relR = firstNum(r[3]);
      const hr = firstNum(r[5]);
      const ahs = firstNum(r[7]);
      const refR = firstNum(r[9]);
      let model = raw;
      let setting: string | undefined;
      if (/Llama-3\.2V/i.test(series) && /^11B$/i.test(raw)) {
        model = 'Llama-3.2-11B-Vision-Instruct';
      } else if (/Llama-3\.2V/i.test(series) && /^11B-T$/i.test(raw)) {
        model = 'Llama-3.2V-11B-T';
      } else if (/InternVL2\.5 MPO/i.test(series) && /^\d+B$/i.test(raw)) {
        model = `InternVL2.5-${raw}-MPO`;
      } else if (/Qwen3VL/i.test(series)) {
        if (/^8B-T$/i.test(raw)) model = 'Qwen3-VL-8B-Thinking';
        else if (/^32B-T$/i.test(raw)) model = 'Qwen3-VL-32B-Thinking';
        else if (/^235B$/i.test(raw)) model = 'Qwen3-VL-235B-A22B-Instruct';
        else if (/^235B-T$/i.test(raw)) model = 'Qwen3-VL-235B-A22B-Thinking';
      } else if (/^Claude3\.7-Sonnet$/i.test(raw)) {
        model = 'Claude 3.7 Sonnet';
        setting = 'non-thinking';
      } else if (/^Claude3\.7-Sonnet-T$/i.test(raw)) {
        model = 'Claude 3.7 Sonnet';
        setting = 'thinking';
      } else if (/^Claude4-Sonnet-T$/i.test(raw)) {
        model = 'Claude Sonnet 4';
        setting = 'thinking';
      } else if (/^Kimi-VL-A3B-T$/i.test(raw)) {
        model = 'Kimi-VL-A3B-Thinking';
      } else if (/^Gemini3-Pro-T$/i.test(raw)) {
        model = 'Gemini 3 Pro';
        setting = 'thinking';
      } else if (/^Seed-1\.5VL-T$/i.test(raw)) {
        model = 'Seed-1.5-VL';
        setting = 'thinking';
      }
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: overall,
        metrics: {
          ...(relR !== undefined ? { relR } : {}),
          ...(hr !== undefined ? { hr } : {}),
          ...(ahs !== undefined ? { ahs } : {}),
          ...(refR !== undefined ? { refR } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
