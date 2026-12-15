import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.11989';

function check(ok: unknown, msg = 'HumanoidDojo paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function cleanName(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\)\s*/g, '').replace(/\s+/g, ' ').trim();
  if (s === '\\pi_{0.5}') return 'pi0.5';
  if (s === '\\Psi_{0}') return 'Psi0';
  return s;
}

function pct(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `HumanoidDojo unexpected rate: ${s}`);
  return Number(t);
}

function num(s: string): number {
  const t = s.replace(/,/g, '').trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `HumanoidDojo unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'humanoiddojo',
  static: 'paper',
  url: `${feed}#S5.T1`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Average task success rate (SR) across all 40 simulated tasks in HumanoidDojo-Main (Table 1). Stage-based progress score (PS) and Table 3 execution efficiency metrics are stored alongside.',
  parts: {
    apartment: { name: 'Apartment', unit: '%', group: 'Environment' },
    office: { name: 'Office', unit: '%', group: 'Environment' },
    retail: { name: 'Retail', unit: '%', group: 'Environment' },
    industry: { name: 'Industry', unit: '%', group: 'Environment' },
  },
  stats: {
    progressScore: { name: 'Average progress score', unit: '%', better: 'higher', note: 'Stage-based progress score across all 40 tasks.' },
    apartmentPs: { name: 'Apartment progress score', unit: '%', better: 'higher' },
    officePs: { name: 'Office progress score', unit: '%', better: 'higher' },
    retailPs: { name: 'Retail progress score', unit: '%', better: 'higher' },
    industryPs: { name: 'Industry progress score', unit: '%', better: 'higher' },
    successes: { name: 'Successful episodes', unit: 'count', better: 'higher', note: 'Out of 800 episodes (20 per task).' },
    controlSteps: { name: 'Mean control steps', unit: 'count', better: 'lower', note: 'Over successful episodes only.' },
    simTimeSeconds: { name: 'Mean simulated time', unit: 'seconds', better: 'lower', note: 'At 50 Hz over successful episodes only.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('HumanoidDojo-Main') && html.includes('Xiaomi-Robotics-1'));
    const f1 = /<figure\b[^>]*\bid="S5\.T1"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f3 = /<figure\b[^>]*\bid="S5\.T3"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f1 && f3, 'HumanoidDojo Table 1 or 3 missing');
    const t1 = grid(flatPaperTables(f1[1])[0]);
    const t3 = grid(flatPaperTables(f3[1])[0]);
    check(t1.length === 9 && t1[0].length === 11, `HumanoidDojo Table 1 shape ${t1.length}x${t1[0]?.length}`);
    check(t1[0][1] === 'Apartment' && t1[0][9] === 'Average' && t1[1].join('|') === 'Model|SR|PS|SR|PS|SR|PS|SR|PS|SR|PS');
    check(t3.length === 7 && t3[0].length === 4, `HumanoidDojo Table 3 shape ${t3.length}x${t3[0]?.length}`);

    const eff = new Map<string, { successes: number; controlSteps: number; simTimeSeconds: number }>();
    for (let i = 1; i < t3.length; i++) {
      const m = cleanName(t3[i][0]);
      const sm = /^(\d+)\/800$/.exec(t3[i][1].trim());
      check(sm, `HumanoidDojo unexpected episodes cell for ${m}: ${t3[i][1]}`);
      eff.set(m, { successes: Number(sm[1]), controlSteps: num(t3[i][2]), simTimeSeconds: num(t3[i][3]) });
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < t1.length; i++) {
      const model = cleanName(t1[i][0]);
      const [apartment, apartmentPs, office, officePs, retail, retailPs, industry, industryPs, score, progressScore] = t1[i].slice(1).map(pct);
      check(Math.abs(score - (apartment + office + retail + industry) / 4) <= 0.11, `HumanoidDojo SR average mismatch for ${model}`);
      check(Math.abs(progressScore - (apartmentPs + officePs + retailPs + industryPs) / 4) <= 0.11, `HumanoidDojo PS average mismatch for ${model}`);
      const e = eff.get(model);
      if (e) check(Math.abs(score - (e.successes / 800) * 100) <= 0.11, `HumanoidDojo Table 3 success mismatch for ${model}`);
      rows.push({
        model,
        score,
        metrics: {
          apartment,
          office,
          retail,
          industry,
          progressScore,
          apartmentPs,
          officePs,
          retailPs,
          industryPs,
          ...(e ?? {}),
        },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
