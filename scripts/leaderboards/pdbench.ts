import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.18048';

// Per Section 3.1/4, GPT 6 astra and GPT 6.1 sol ran in Codex; the other seven ran in Claude Code.
const CODEX = new Set(['GPT 6 astra', 'GPT 6.1 sol']);

function check(ok: unknown, msg = 'PDBench paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `PDBench unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'pdbench',
  static: 'paper',
  url: `${feed}#A6.T12`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  costPer: 'task',
  headline: 'Model Development Score (MDS) on the PDBench model-development track (Table 12), averaging anchor-normalized scores across eight ProteinMPNN adaptation tasks where 50.00 marks the published specialist reference. Per-session resource usage comes from Table 7.',
  parts: {
    temperature: { name: 'Temperature', unit: 'score' },
    salinity: { name: 'Salinity', unit: 'score' },
    cyclic: { name: 'Cyclic peptides', unit: 'score' },
    membrane: { name: 'Membrane', unit: 'score' },
    antibody: { name: 'Antibody', unit: 'score' },
    protonation: { name: 'Protonation', unit: 'score' },
    multiConf: { name: 'Multi-conformation', unit: 'score' },
    nucleic: { name: 'Nucleic acid', unit: 'score' },
  },
  stats: {
    requests: { name: 'Mean requests per task', unit: 'count', better: 'lower' },
    timeHours: { name: 'Mean wall-clock time', unit: 'hours', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('PDBench') && html.includes('Codex; the other seven ran in Claude Code'));
    const f12 = /<figure\b[^>]*\bid="A6\.T12"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f7 = /<figure\b[^>]*\bid="A5\.T7"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f12 && f7, 'PDBench Table 12 or Table 7 missing');
    const t12 = grid(flatPaperTables(f12[1])[0]);
    const t7 = grid(flatPaperTables(f7[1])[0]);
    check(t12.length === 10 && t12[0].length === 10, `PDBench Table 12 shape ${t12.length}x${t12[0]?.length}`);
    check(t7.length === 10 && t7[0].length === 7, `PDBench Table 7 shape ${t7.length}x${t7[0]?.length}`);
    check(t12[0].join('|') === 'Configuration|Temp.|Salinity|Cyclic|Membrane|Antibody|Protonation|Multi-conf.|Nucleic|MDS');
    check(t7[0][0] === 'Configuration' && t7[0][5] === 'USD / run');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i <= 9; i++) {
      const r = t12[i];
      const u = t7[i];
      const model = r[0].trim();
      check(model === u[0].trim(), `PDBench model mismatch row ${i}: ${model} vs ${u[0]}`);
      check(u[1].trim() === '8/8', `PDBench expected 8/8 valid for ${model}, got ${u[1]}`);
      const [temperature, salinity, cyclic, membrane, antibody, protonation, multiConf, nucleic, score] = r.slice(1).map(num);
      const mean = (temperature + salinity + cyclic + membrane + antibody + protonation + multiConf + nucleic) / 8;
      check(Math.abs(score - mean) <= 0.02, `PDBench MDS mean mismatch for ${model}: ${score} vs ${mean}`);
      const requests = num(u[2]);
      const tokens = Math.round(num(u[3]) * 1000);
      const timeHours = num(u[4]);
      const cost = num(u[5]);
      rows.push({
        model,
        harness: CODEX.has(model) ? 'Codex' : 'Claude Code',
        setting: '1x H100, 24h budget',
        score,
        cost,
        tokens,
        metrics: {
          temperature,
          salinity,
          cyclic,
          membrane,
          antibody,
          protonation,
          multiConf,
          nucleic,
          requests,
          timeHours,
        },
      });
    }
    return checked(rows, 9);
  },
};

export default board;
