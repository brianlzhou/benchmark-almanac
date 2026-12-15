import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.08034';

function normModel(raw: string): string {
  if (/^qwen-qwen3-5-27b$/i.test(raw)) return 'Qwen3.5-27B';
  if (/^Llama-4-Scout$/i.test(raw)) return 'Llama-4-Scout-17B-16E-Instruct';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'sci-rho',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 1, 7, 11, and 12 from the Sci-Rho paper (arXiv:2606.08034).',
  headline: 'Average-case accuracy (%) across all 7 languages on Sci-Rho (Table 11).',
  parts: {
    english: { name: 'English', group: 'Language' },
    arabic: { name: 'Arabic', group: 'Language' },
    chinese: { name: 'Chinese', group: 'Language' },
    hindi: { name: 'Hindi', group: 'Language' },
    indonesian: { name: 'Indonesian', group: 'Language' },
    kazakh: { name: 'Kazakh', group: 'Language' },
    swahili: { name: 'Swahili', group: 'Language' },
  },
  stats: {
    temperature: { name: 'Sampling temperature', unit: 'score' },
    outputTokenLimit: { name: 'Output token limit', unit: 'tokens', note: 'Table 7 specifies a generation limit for each model.' },
    thinkingBudget: { name: 'Thinking budget', unit: 'tokens', note: 'Only Gemini rows have explicit numeric budgets.' },
    worstCaseAll: { name: 'Worst-case Accuracy (All)', unit: '%', better: 'higher', note: 'Worst-case accuracy across template variations over all 7 languages (Table 12)' },
    mathEn: { name: 'Mathematics (EN)', unit: '%', better: 'higher', note: 'English average-case accuracy (Table 1)' },
    physicsEn: { name: 'Physics (EN)', unit: '%', better: 'higher', note: 'English average-case accuracy (Table 1)' },
    chemistryEn: { name: 'Chemistry (EN)', unit: '%', better: 'higher', note: 'English average-case accuracy (Table 1)' },
    biologyEn: { name: 'Biology (EN)', unit: '%', better: 'higher', note: 'English average-case accuracy (Table 1)' },
    csEn: { name: 'Computer Science (EN)', unit: '%', better: 'higher', note: 'English average-case accuracy (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t11 = tables.find((t) => /Table\s*11\b/i.test(t.caption) && /Average-case/i.test(t.caption));
    if (!t11) throw new Error('sci-rho: Table 11 not found');

    const t12 = tables.find((t) => /Table\s*12\b/i.test(t.caption) && /Worst-case/i.test(t.caption));
    const wstMap = new Map<string, number>();
    if (t12) {
      for (const r of t12.rows.slice(1)) {
        const m = r[0]?.trim() ?? '';
        const all = firstNum(r[1]);
        if (m && all !== undefined) wstMap.set(normModel(m).toLowerCase(), round(all));
      }
    }

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /English-only/i.test(t.caption));
    const subjMap = new Map<string, Record<string, number>>();
    if (t1) {
      for (const r of t1.rows.slice(2)) {
        const m = r[0]?.trim() ?? '';
        const vals = [firstNum(r[1]), firstNum(r[4]), firstNum(r[7]), firstNum(r[10]), firstNum(r[13])];
        if (m && vals.every((v) => v !== undefined)) {
          const ns = vals as number[];
          subjMap.set(normModel(m).toLowerCase(), {
            mathEn: round(ns[0]),
            physicsEn: round(ns[1]),
            chemistryEn: round(ns[2]),
            biologyEn: round(ns[3]),
            csEn: round(ns[4]),
          });
        }
      }
    }

    const settings = tables.find((t) => /^Table 7\b/.test(t.caption) && t.rows[0][1] === 'Parameters');
    if (!settings) throw new Error('sci-rho: Table 7 missing');
    let open: boolean | undefined;
    const langKeys = ['english', 'arabic', 'chinese', 'hindi', 'indonesian', 'kazakh', 'swahili'] as const;
    const rows: LeaderboardRow[] = [];
    for (const r of t11.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (raw === 'Open-source Models' || raw === 'Closed-source Models') {
        open = raw === 'Open-source Models';
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const all = firstNum(r[1]);
      if (all === undefined) continue;

      const model = normModel(raw);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < langKeys.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[langKeys[i]] = round(v);
      }
      const lk = model.toLowerCase();
      if (wstMap.has(lk)) metrics.worstCaseAll = wstMap.get(lk)!;
      const sm = subjMap.get(lk);
      if (sm) Object.assign(metrics, sm);

      const config = settings.rows.slice(1).filter(([m]) => normModel(m) === model);
      if (config.length !== 1 || open === undefined) throw new Error('sci-rho: check Table 7 entry ' + raw);
      const parameters = config[0][1];
      const temperature = parameters.match(/\btemperature=(\d+(?:\.\d+)?)\b/);
      const limit = parameters.match(/\bmax_(?:completion_|output_)?tokens=(\d+)\b/);
      const thinking = parameters.match(/\bthinkingBudget=(\d+)\b/);
      if (!temperature || !limit) throw new Error('sci-rho: invalid Table 7 parameters for ' + raw);
      metrics.temperature = Number(temperature[1]);
      metrics.outputTokenLimit = Number(limit[1]);
      if (thinking) metrics.thinkingBudget = Number(thinking[1]);
      rows.push({ model, score: round(all), metrics, open });
    }
    return rows;
  },
};

export default board;
