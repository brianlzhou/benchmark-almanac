import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanLtxCell, fetchArxivHtml, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'medlayxplain',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.21194',
  feed: 'https://arxiv.org/html/2606.21194',
  terms: 'Table 1 from the MedLayXPlain paper (arXiv:2606.21194, CC BY 4.0).',
  aliases: {
    'LLaVA-Med-7B': 'llava-med',
  },
  headline: 'Overall MedLayEval clinical-to-lay communication score across five attributes on the 5,000-sample Task A test subset.',
  parts: {
    modality: { name: 'Modality consistency', group: 'Attribute' },
    anatomy: { name: 'Anatomical accuracy', group: 'Attribute' },
    findings: { name: 'Finding completeness', group: 'Attribute' },
    factuality: { name: 'Factual correctness', group: 'Attribute' },
    readability: { name: 'Lay readability', group: 'Attribute' },
  },
  stats: {
    bleu4: { name: 'BLEU-4', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
    green: { name: 'GREEN', unit: '%', better: 'higher' },
    rateScore: { name: 'RaTEScore', unit: '%', better: 'higher' },
    bertScore: { name: 'BERTScore-F', unit: '%', better: 'higher' },
    fkGrade: { name: 'Flesch-Kincaid grade', unit: 'score', better: 'lower' },
    sari: { name: 'SARI', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.21194');
    const figM = html.match(/<figure\b[^>]*id="S4\.T1"[^>]*>([\s\S]*?)<\/figure>/i);
    if (!figM) throw new Error('MedLayXPlain Table 1 not found');
    const rows: LeaderboardRow[] = [];
    const trs = [...figM[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    let open: boolean | undefined;
    for (const tr of trs) {
      const rawCells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => m[1] ?? '');
      if (rawCells.length === 1) {
        const group = cleanLtxCell(rawCells[0]);
        open = group === 'Open-Source Generalist VLMs' ? true : group === 'Proprietary' ? false : undefined;
      }
      if (rawCells.length < 15) continue;
      const hasDagger = /†|dagger/i.test(rawCells[0]);
      const rawName = cleanLtxCell(rawCells[0]);
      if (!rawName || isRefRow(rawName) || /^(?:Open-Source|Medical VLMs)/i.test(rawName)) continue;
      const cells = rawCells.map(cleanLtxCell);
      const size = cells[1].match(/^(\d+(?:\.\d+)?)B$/);
      const score = firstNum(cells[2]);
      if (score === undefined) continue;
      let model = rawName;
      let setting: string | undefined;
      if (/^Qwen3-VL-/i.test(model) && hasDagger) {
        model = `${model}-Thinking`;
      } else if (/^Qwen3\.6-35B-A3B$/i.test(model)) {
        setting = hasDagger ? 'thinking' : 'non-thinking';
      } else if (hasDagger && !/^Gemini 2\.5 Flash$/i.test(model)) {
        setting = 'thinking';
      }
      const metrics: Record<string, number> = {};
      const map: [string, number][] = [
        ['modality', 3],
        ['anatomy', 4],
        ['findings', 5],
        ['factuality', 6],
        ['readability', 7],
        ['bleu4', 9],
        ['rougeL', 10],
        ['green', 11],
        ['rateScore', 12],
        ['bertScore', 13],
        ['fkGrade', 14],
        ['sari', 15],
      ];
      for (const [k, idx] of map) {
        const v = firstNum(cells[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score,
        ...(open !== undefined ? { open } : {}),
        ...(size ? { params: Number(size[1]) } : {}),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
