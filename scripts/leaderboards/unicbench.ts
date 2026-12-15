// An underlined digit can be separated from its decimal point in this paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

type Column = number | [number, 1, 'rate'];
type Grid = {
  anchor: string;
  digest: string;
  figureDigest: string;
  model: number;
  rows: number[];
  metrics: Record<string, Column>;
  transpose?: boolean;
  labels?: Record<string, string>;
};
type Block = Grid & {
  score: Column;
  names?: Record<number, string>;
  settings?: Record<number, string>;
  setting?: string;
  supplements?: Grid[];
};
type Paper = Pick<Leaderboard, 'benchmark' | 'terms' | 'parts' | 'stats' | 'headline'> & { paper: string; blocks: Block[] };

function valueAt(cells: string[], field: Column): number | undefined {
  const [c, , detail] = typeof field === 'number' ? [field] : field;
  const s = cells[c].trim();
  if (!detail && s === '-') return;
  if (!detail && /^\d+ ?\.\d{4}$/.test(s)) {
    const v = Number(s.replace(' .', '.'));
    if (v >= 0 && v <= 10) return v;
  }
  throw Error('Unexpected cell in unicbench: ' + s);
}
function readPaper({ paper, blocks, ...rest }: Paper): Leaderboard {
  const feed = 'https://arxiv.org/html/' + paper;
  return {
    ...rest,
    static: 'paper',
    url: 'https://arxiv.org/abs/' + paper,
    feed,
    async fetch() {
      const tables = publishedTables(await paperHtml(feed));
      const grid = (s: Grid) => {
        const found = tables.filter(
          (t) => t.anchor === s.anchor && t.digest === s.digest && t.figureDigest === s.figureDigest,
        );
        if (found.length !== 1) throw Error('Paper table changed or absent: ' + s.anchor);
        const r = found[0].rows;
        return s.transpose
          ? Array.from({ length: Math.max(...r.map((row) => row.length)) }, (_, i) => r.map((row) => row[i]))
          : r;
      };
      const seen = new Set<string>();
      return blocks.flatMap((b) => {
        const main = grid(b);
        const all = [b, ...(b.supplements ?? [])].map((s) => ({ s, data: grid(s) }));
        return b.rows.map((j, i): LeaderboardRow => {
          const row = main[j],
            raw = row[b.model];
          const model = b.names?.[j] ?? guardSnapshot(raw, { postAug2026: true });
          const score = valueAt(row, b.score);
          const setting = b.settings?.[j] ?? b.setting;
          const key = JSON.stringify([model, setting]);
          if (!raw || !model || score === undefined || seen.has(key)) throw Error('Missing or repeated result');
          seen.add(key);
          const metrics: Record<string, number> = {};
          for (const { s, data } of all) {
            const r = data[s.rows[i]];
            if (r?.[s.model] !== (s.labels?.[raw] ?? raw)) throw Error('Model mismatch in ' + s.anchor);
            for (const [k, f] of Object.entries(s.metrics)) {
              if (k in metrics) throw Error('Duplicate value in ' + s.anchor);
              const v = valueAt(r, f);
              if (v !== undefined) metrics[k] = v;
            }
          }
          return { model, score, setting, metrics };
        });
      });
    },
  };
}
export default readPaper({
  benchmark: 'unicbench',
  paper: '2512.02790',
  terms: 'Results from Table 4, Table 9, Table 11, Table 10, Table 12 of arXiv:2512.02790. The paper lists CC BY 4.0.',
  headline:
    'Table 4 gives Overall-EN for the full set of edits. GPT-4.1 scores each edit by the geometric mean of applicable ratings from 0 to 10. The same edits have Chinese instructions where supported. Tables 9 to 12 give task scores from two judges.',
  parts: {
    edit8c4: { name: 'Attribute editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · EN' },
    edit8c8: { name: 'Object editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · EN' },
    edit8c12: { name: 'Scene editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · EN' },
    edit8c17: { name: 'Reasoning editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · EN' },
    edit10c4: { name: 'Attribute editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · EN' },
    edit10c8: { name: 'Object editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · EN' },
    edit10c12: { name: 'Scene editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · EN' },
    edit10c17: { name: 'Reasoning editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · EN' },
    edit9c4: { name: 'Attribute editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · CN' },
    edit9c8: { name: 'Object editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · CN' },
    edit9c12: { name: 'Scene editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · CN' },
    edit9c17: { name: 'Reasoning editing', unit: 'score', better: 'higher', group: 'GPT-4.1 · CN' },
    edit11c4: { name: 'Attribute editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · CN' },
    edit11c8: { name: 'Object editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · CN' },
    edit11c12: { name: 'Scene editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · CN' },
    edit11c17: { name: 'Reasoning editing', unit: 'score', better: 'higher', group: 'Qwen2.5-VL-72B · CN' },
  },
  stats: {
    en0: { name: 'EN · Instruction following', unit: 'score', better: 'higher' },
    en1: { name: 'EN · Non-edit consistency', unit: 'score', better: 'higher' },
    en2: { name: 'EN · Visual quality', unit: 'score', better: 'higher' },
    en3: { name: 'EN · Reasoning accuracy', unit: 'score', better: 'higher' },
    cn0: { name: 'CN · Instruction following', unit: 'score', better: 'higher' },
    cn1: { name: 'CN · Non-edit consistency', unit: 'score', better: 'higher' },
    cn2: { name: 'CN · Visual quality', unit: 'score', better: 'higher' },
    cn3: { name: 'CN · Reasoning accuracy', unit: 'score', better: 'higher' },
    cn4: { name: 'CN · Overall', unit: 'score', better: 'higher' },
    edit8c1: { name: 'GPT-4.1 · EN · Attribute · Instruction following', unit: 'score', better: 'higher' },
    edit8c2: { name: 'GPT-4.1 · EN · Attribute · Non-edit consistency', unit: 'score', better: 'higher' },
    edit8c3: { name: 'GPT-4.1 · EN · Attribute · Visual quality', unit: 'score', better: 'higher' },
    edit8c5: { name: 'GPT-4.1 · EN · Object · Instruction following', unit: 'score', better: 'higher' },
    edit8c6: { name: 'GPT-4.1 · EN · Object · Non-edit consistency', unit: 'score', better: 'higher' },
    edit8c7: { name: 'GPT-4.1 · EN · Object · Visual quality', unit: 'score', better: 'higher' },
    edit8c9: { name: 'GPT-4.1 · EN · Scene · Instruction following', unit: 'score', better: 'higher' },
    edit8c10: { name: 'GPT-4.1 · EN · Scene · Non-edit consistency', unit: 'score', better: 'higher' },
    edit8c11: { name: 'GPT-4.1 · EN · Scene · Visual quality', unit: 'score', better: 'higher' },
    edit8c13: { name: 'GPT-4.1 · EN · Reasoning · Instruction following', unit: 'score', better: 'higher' },
    edit8c14: { name: 'GPT-4.1 · EN · Reasoning · Non-edit consistency', unit: 'score', better: 'higher' },
    edit8c15: { name: 'GPT-4.1 · EN · Reasoning · Visual quality', unit: 'score', better: 'higher' },
    edit8c16: { name: 'GPT-4.1 · EN · Reasoning · Reasoning accuracy', unit: 'score', better: 'higher' },
    edit10c1: { name: 'Qwen2.5-VL-72B · EN · Attribute · Instruction following', unit: 'score', better: 'higher' },
    edit10c2: { name: 'Qwen2.5-VL-72B · EN · Attribute · Non-edit consistency', unit: 'score', better: 'higher' },
    edit10c3: { name: 'Qwen2.5-VL-72B · EN · Attribute · Visual quality', unit: 'score', better: 'higher' },
    edit10c5: { name: 'Qwen2.5-VL-72B · EN · Object · Instruction following', unit: 'score', better: 'higher' },
    edit10c6: { name: 'Qwen2.5-VL-72B · EN · Object · Non-edit consistency', unit: 'score', better: 'higher' },
    edit10c7: { name: 'Qwen2.5-VL-72B · EN · Object · Visual quality', unit: 'score', better: 'higher' },
    edit10c9: { name: 'Qwen2.5-VL-72B · EN · Scene · Instruction following', unit: 'score', better: 'higher' },
    edit10c10: { name: 'Qwen2.5-VL-72B · EN · Scene · Non-edit consistency', unit: 'score', better: 'higher' },
    edit10c11: { name: 'Qwen2.5-VL-72B · EN · Scene · Visual quality', unit: 'score', better: 'higher' },
    edit10c13: { name: 'Qwen2.5-VL-72B · EN · Reasoning · Instruction following', unit: 'score', better: 'higher' },
    edit10c14: { name: 'Qwen2.5-VL-72B · EN · Reasoning · Non-edit consistency', unit: 'score', better: 'higher' },
    edit10c15: { name: 'Qwen2.5-VL-72B · EN · Reasoning · Visual quality', unit: 'score', better: 'higher' },
    edit10c16: { name: 'Qwen2.5-VL-72B · EN · Reasoning · Reasoning accuracy', unit: 'score', better: 'higher' },
    edit9c1: { name: 'GPT-4.1 · CN · Attribute · Instruction following', unit: 'score', better: 'higher' },
    edit9c2: { name: 'GPT-4.1 · CN · Attribute · Non-edit consistency', unit: 'score', better: 'higher' },
    edit9c3: { name: 'GPT-4.1 · CN · Attribute · Visual quality', unit: 'score', better: 'higher' },
    edit9c5: { name: 'GPT-4.1 · CN · Object · Instruction following', unit: 'score', better: 'higher' },
    edit9c6: { name: 'GPT-4.1 · CN · Object · Non-edit consistency', unit: 'score', better: 'higher' },
    edit9c7: { name: 'GPT-4.1 · CN · Object · Visual quality', unit: 'score', better: 'higher' },
    edit9c9: { name: 'GPT-4.1 · CN · Scene · Instruction following', unit: 'score', better: 'higher' },
    edit9c10: { name: 'GPT-4.1 · CN · Scene · Non-edit consistency', unit: 'score', better: 'higher' },
    edit9c11: { name: 'GPT-4.1 · CN · Scene · Visual quality', unit: 'score', better: 'higher' },
    edit9c13: { name: 'GPT-4.1 · CN · Reasoning · Instruction following', unit: 'score', better: 'higher' },
    edit9c14: { name: 'GPT-4.1 · CN · Reasoning · Non-edit consistency', unit: 'score', better: 'higher' },
    edit9c15: { name: 'GPT-4.1 · CN · Reasoning · Visual quality', unit: 'score', better: 'higher' },
    edit9c16: { name: 'GPT-4.1 · CN · Reasoning · Reasoning accuracy', unit: 'score', better: 'higher' },
    edit11c1: { name: 'Qwen2.5-VL-72B · CN · Attribute · Instruction following', unit: 'score', better: 'higher' },
    edit11c2: { name: 'Qwen2.5-VL-72B · CN · Attribute · Non-edit consistency', unit: 'score', better: 'higher' },
    edit11c3: { name: 'Qwen2.5-VL-72B · CN · Attribute · Visual quality', unit: 'score', better: 'higher' },
    edit11c5: { name: 'Qwen2.5-VL-72B · CN · Object · Instruction following', unit: 'score', better: 'higher' },
    edit11c6: { name: 'Qwen2.5-VL-72B · CN · Object · Non-edit consistency', unit: 'score', better: 'higher' },
    edit11c7: { name: 'Qwen2.5-VL-72B · CN · Object · Visual quality', unit: 'score', better: 'higher' },
    edit11c9: { name: 'Qwen2.5-VL-72B · CN · Scene · Instruction following', unit: 'score', better: 'higher' },
    edit11c10: { name: 'Qwen2.5-VL-72B · CN · Scene · Non-edit consistency', unit: 'score', better: 'higher' },
    edit11c11: { name: 'Qwen2.5-VL-72B · CN · Scene · Visual quality', unit: 'score', better: 'higher' },
    edit11c13: { name: 'Qwen2.5-VL-72B · CN · Reasoning · Instruction following', unit: 'score', better: 'higher' },
    edit11c14: { name: 'Qwen2.5-VL-72B · CN · Reasoning · Non-edit consistency', unit: 'score', better: 'higher' },
    edit11c15: { name: 'Qwen2.5-VL-72B · CN · Reasoning · Visual quality', unit: 'score', better: 'higher' },
    edit11c16: { name: 'Qwen2.5-VL-72B · CN · Reasoning · Reasoning accuracy', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T4',
      digest: 'b5814679fc5186fb94db',
      rows: [3, 4, 5, 6, 7, 8],
      model: 0,
      score: 5,
      figureDigest: '52b9330735ae85aaa286',
      setting: 'English instructions',
      metrics: { en0: 1, en1: 2, en2: 3, en3: 4, cn0: 6, cn1: 7, cn2: 8, cn3: 9, cn4: 10 },
      supplements: [
        {
          anchor: 'A5.T9',
          digest: '3e057dbced9de3ec37e5',
          rows: [3, 4, 5, 6, 7, 8],
          model: 0,
          metrics: {
            edit8c4: 4,
            edit8c8: 8,
            edit8c12: 12,
            edit8c17: 17,
            edit8c1: 1,
            edit8c2: 2,
            edit8c3: 3,
            edit8c5: 5,
            edit8c6: 6,
            edit8c7: 7,
            edit8c9: 9,
            edit8c10: 10,
            edit8c11: 11,
            edit8c13: 13,
            edit8c14: 14,
            edit8c15: 15,
            edit8c16: 16,
          },
          labels: {},
          figureDigest: 'cf65e39d605a610fe25a',
        },
        {
          anchor: 'A7.T11',
          digest: 'af8efb59e0cca919c05f',
          rows: [3, 4, 5, 6, 7, 8],
          model: 0,
          metrics: {
            edit10c4: 4,
            edit10c8: 8,
            edit10c12: 12,
            edit10c17: 17,
            edit10c1: 1,
            edit10c2: 2,
            edit10c3: 3,
            edit10c5: 5,
            edit10c6: 6,
            edit10c7: 7,
            edit10c9: 9,
            edit10c10: 10,
            edit10c11: 11,
            edit10c13: 13,
            edit10c14: 14,
            edit10c15: 15,
            edit10c16: 16,
          },
          labels: { 'SeedEdit 3.0': 'Seededit 3.0' },
          figureDigest: '0c609180fdb76f09b47d',
        },
      ],
    },
    {
      anchor: 'S6.T4',
      digest: 'b5814679fc5186fb94db',
      rows: [9, 10, 11, 13, 14, 15, 16],
      model: 0,
      score: 5,
      figureDigest: '52b9330735ae85aaa286',
      setting: 'English instructions',
      metrics: { en0: 1, en1: 2, en2: 3, en3: 4, cn0: 6, cn1: 7, cn2: 8, cn3: 9, cn4: 10 },
      supplements: [
        {
          anchor: 'A5.T9',
          digest: '3e057dbced9de3ec37e5',
          rows: [9, 10, 11, 13, 14, 15, 16],
          model: 0,
          metrics: {
            edit8c4: 4,
            edit8c8: 8,
            edit8c12: 12,
            edit8c17: 17,
            edit8c1: 1,
            edit8c2: 2,
            edit8c3: 3,
            edit8c5: 5,
            edit8c6: 6,
            edit8c7: 7,
            edit8c9: 9,
            edit8c10: 10,
            edit8c11: 11,
            edit8c13: 13,
            edit8c14: 14,
            edit8c15: 15,
            edit8c16: 16,
          },
          labels: {},
          figureDigest: 'cf65e39d605a610fe25a',
        },
        {
          anchor: 'A6.T10',
          digest: '9c4a544bda426e86db1d',
          rows: [3, 4, 5, 7, 8, 9, 10],
          model: 0,
          metrics: {
            edit9c4: 4,
            edit9c8: 8,
            edit9c12: 12,
            edit9c17: 17,
            edit9c1: 1,
            edit9c2: 2,
            edit9c3: 3,
            edit9c5: 5,
            edit9c6: 6,
            edit9c7: 7,
            edit9c9: 9,
            edit9c10: 10,
            edit9c11: 11,
            edit9c13: 13,
            edit9c14: 14,
            edit9c15: 15,
            edit9c16: 16,
          },
          labels: {},
          figureDigest: '1a84b42db06d63ce3436',
        },
        {
          anchor: 'A7.T11',
          digest: 'af8efb59e0cca919c05f',
          rows: [9, 10, 11, 13, 14, 15, 16],
          model: 0,
          metrics: {
            edit10c4: 4,
            edit10c8: 8,
            edit10c12: 12,
            edit10c17: 17,
            edit10c1: 1,
            edit10c2: 2,
            edit10c3: 3,
            edit10c5: 5,
            edit10c6: 6,
            edit10c7: 7,
            edit10c9: 9,
            edit10c10: 10,
            edit10c11: 11,
            edit10c13: 13,
            edit10c14: 14,
            edit10c15: 15,
            edit10c16: 16,
          },
          labels: { 'SeedEdit 3.0': 'Seededit 3.0' },
          figureDigest: '0c609180fdb76f09b47d',
        },
        {
          anchor: 'A7.T12',
          digest: 'c0f65582658321ed54fe',
          rows: [3, 4, 5, 7, 8, 9, 10],
          model: 0,
          metrics: {
            edit11c4: 4,
            edit11c8: 8,
            edit11c12: 12,
            edit11c17: 17,
            edit11c1: 1,
            edit11c2: 2,
            edit11c3: 3,
            edit11c5: 5,
            edit11c6: 6,
            edit11c7: 7,
            edit11c9: 9,
            edit11c10: 10,
            edit11c11: 11,
            edit11c13: 13,
            edit11c14: 14,
            edit11c15: 15,
            edit11c16: 16,
          },
          labels: { 'SeedEdit 3.0': 'Seededit 3.0' },
          figureDigest: 'e904c742b8505e58699f',
        },
      ],
    },
  ],
});
