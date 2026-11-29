// SoftVTBench (Tuojing Intelligence and collaborators), read from the official project page.
// Headline score is mean Deformation-aware Success Rate (DSR, %) across Object-Soft and Spatial-Soft suites,
// keeping per-suite DSR, Task Success Rate (TSR), and rigid-twin comparisons.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://softvtbench.github.io/';
const r1 = (n: number) => Math.round(n * 10) / 10;

const board: Leaderboard = {
  benchmark: 'softvtbench',
  url: URL,
  feed: URL,
  headline: 'Mean Deformation-aware Success Rate across the Object-Soft and Spatial-Soft suites.',
  terms: 'Public SoftVTBench project page results. The almanac credits and links softvtbench.github.io.',
  aliases: {
    'π0.5': 'pi0-5',
  },
  parts: {
    objectSoftDsr: { name: 'Object-Soft DSR', group: 'Deformation-aware Success Rate' },
    spatialSoftDsr: { name: 'Spatial-Soft DSR', group: 'Deformation-aware Success Rate' },
  },
  stats: {
    objectSoftTsr: { name: 'Object-Soft TSR', unit: '%', better: 'higher' },
    spatialSoftTsr: { name: 'Spatial-Soft TSR', unit: '%', better: 'higher' },
    objectRigidTsr: { name: 'Object-Rigid TSR', unit: '%', better: 'higher' },
    spatialRigidTsr: { name: 'Spatial-Rigid TSR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    const softTbl = allTables.find((t) => {
      const flat = (t[0] ?? []).map((c) => c.text.toLowerCase()).join(' ');
      return flat.includes('object-soft') && flat.includes('spatial-soft');
    });
    if (!softTbl || softTbl.length < 3) throw new Error('SoftVTBench soft-suite table missing');

    const rigidTbl = allTables.find((t) => {
      const flat = (t[0] ?? []).map((c) => c.text.toLowerCase()).join(' ');
      return flat.includes('object variation') && flat.includes('spatial variation');
    });
    const rigidByKey = new Map<string, { objectRigidTsr?: number; spatialRigidTsr?: number }>();
    if (rigidTbl && rigidTbl.length > 2) {
      let curModel = '';
      for (const cells of rigidTbl.slice(2)) {
        if (cells.length === 6) {
          curModel = (cells[0]?.text.trim() ?? '').replace(/&pi;\s*/gi, 'π');
          const input = cells[1]?.text.trim() ?? '';
          const objR = num(cells[2]?.text);
          const spaR = num(cells[4]?.text);
          rigidByKey.set(`${curModel}|${input}`, {
            ...(objR != null ? { objectRigidTsr: objR } : {}),
            ...(spaR != null ? { spatialRigidTsr: spaR } : {}),
          });
        } else if (cells.length === 5 && curModel) {
          const input = cells[0]?.text.trim() ?? '';
          const objR = num(cells[1]?.text);
          const spaR = num(cells[3]?.text);
          rigidByKey.set(`${curModel}|${input}`, {
            ...(objR != null ? { objectRigidTsr: objR } : {}),
            ...(spaR != null ? { spatialRigidTsr: spaR } : {}),
          });
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    let curModel = '';
    for (const cells of softTbl.slice(2)) {
      let input = '';
      let offset = 0;
      if (cells.length === 6) {
        curModel = (cells[0]?.text.trim() ?? '').replace(/&pi;\s*/gi, 'π');
        input = cells[1]?.text.trim() ?? '';
        offset = 2;
      } else if (cells.length === 5 && curModel) {
        input = cells[0]?.text.trim() ?? '';
        offset = 1;
      } else {
        continue;
      }
      const objectSoftTsr = num(cells[offset]?.text);
      const objectSoftDsr = num(cells[offset + 1]?.text);
      const spatialSoftTsr = num(cells[offset + 2]?.text);
      const spatialSoftDsr = num(cells[offset + 3]?.text);
      if (objectSoftDsr == null || spatialSoftDsr == null) continue;
      const score = r1((objectSoftDsr + spatialSoftDsr) / 2);
      const rigid = rigidByKey.get(`${curModel}|${input}`);
      const metrics: Record<string, number> = {
        objectSoftDsr,
        spatialSoftDsr,
        ...(objectSoftTsr != null ? { objectSoftTsr } : {}),
        ...(spatialSoftTsr != null ? { spatialSoftTsr } : {}),
        ...(rigid?.objectRigidTsr != null ? { objectRigidTsr: rigid.objectRigidTsr } : {}),
        ...(rigid?.spatialRigidTsr != null ? { spatialRigidTsr: rigid.spatialRigidTsr } : {}),
      };
      rows.push({
        model: curModel,
        setting: input,
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('SoftVTBench parsed 0 rows');
    return rows;
  },
};

export default board;
