import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'omni2web',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.23417',
  feed: 'https://arxiv.org/html/2609.23417',
  terms: 'Tables 1 and 3 from the Omni2Web paper (arXiv:2609.23417, CC BY 4.0).',
  headline: 'Track A direct website editing Edit Fidelity Score (EFS) across 918 multimodal screen-recorded edit instances.',
  stats: {
    transcriptEfsA: { name: 'Transcript only, Track A EFS', unit: '%', better: 'higher' },
    transcriptIrsB: { name: 'Transcript only, Track B IRS', unit: '%', better: 'higher' },
    transcriptEfsC: { name: 'Transcript only, Track C EFS', unit: '%', better: 'higher' },
    silentTranscriptEfsA: { name: 'Silent video and transcript, Track A EFS', unit: '%', better: 'higher' },
    silentTranscriptIrsB: { name: 'Silent video and transcript, Track B IRS', unit: '%', better: 'higher' },
    silentTranscriptEfsC: { name: 'Silent video and transcript, Track C EFS', unit: '%', better: 'higher' },
    grounding: { name: 'Track A Grounding', unit: '%' },
    editAcc: { name: 'Track A Edit Accuracy', unit: '%' },
    trackBIrs: { name: 'Track B Instruction Recovery IRS', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.23417');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /918 instances/i.test(t.caption));
    if (!tbl) throw new Error('Omni2Web Table 1 not found');
    const ablation = tables.find((t) => /^Table 3\b/.test(t.caption) && t.caption.includes('918 instances'));
    if (!ablation || ablation.rows[0].join('|') !== 'Model|Input|Track A|Track B|Track C') {
      throw new Error('Missing Omni2Web Table 3 scores');
    }
    const inputs = new Map<string, Map<string, string[]>>();
    let model = '';
    for (const r of ablation.rows.slice(1)) {
      if (r[0]) model = r[0];
      if (!inputs.has(model)) inputs.set(model, new Map());
      inputs.get(model)!.set(r[1], r);
    }
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (name === 'Open-Source Models') open = true;
      if (name === 'Closed-Source Models') open = false;
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const grd = firstNum(r[2]);
      const edit = firstNum(r[3]);
      const efs = firstNum(r[6]);
      const irs = firstNum(r[9]);
      if (efs === undefined) continue;
      const variants = inputs.get(name);
      const extra: Record<string, number> = {};
      if (variants) {
        const main = variants.get('Audio-video');
        if (!main || main[2] !== r[6] || main[3] !== r[9]) throw new Error('Omni2Web control score mismatch');
        for (const [input, key] of [['Transcript only', 'transcript'], ['Silent video + transcript', 'silentTranscript']]) {
          const variant = variants.get(input);
          if (!variant || variant.length !== 5 || !variant.slice(2).every((v) => /^\d+\.\d+$/.test(v))) {
            throw new Error('Omni2Web missing input scores for ' + input);
          }
          extra[key + 'EfsA'] = Number(variant[2]);
          extra[key + 'IrsB'] = Number(variant[3]);
          extra[key + 'EfsC'] = Number(variant[4]);
        }
      }
      rows.push({
        model: guardSnapshot(name),
        open,
        score: efs,
        metrics: {
          ...extra,
          ...(grd !== undefined ? { grounding: grd } : {}),
          ...(edit !== undefined ? { editAcc: edit } : {}),
          ...(irs !== undefined ? { trackBIrs: irs } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
