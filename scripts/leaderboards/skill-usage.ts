import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2604.04323';

const MODEL_COLS: Array<{ model: string; harness: string; passIdx: number; loadIdx: number }> = [
  { model: 'Claude Opus 4.6', harness: 'Claude Code', passIdx: 1, loadIdx: 2 },
  { model: 'Kimi K2.5', harness: 'Terminus 2', passIdx: 3, loadIdx: 4 },
  { model: 'Qwen3.5-397B-A17B', harness: 'Qwen Code', passIdx: 5, loadIdx: 6 },
];

const board: Leaderboard = {
  benchmark: 'skill-usage',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2604.04323)',
  headline: 'SkillsBench task pass rate (%) under realistic agentic skill retrieval with curated skills in the 34k pool (Table 2)',
  parts: {
    sbCurated: { name: 'SkillsBench Curated Skills', group: 'SkillsBench', unit: '%', better: 'higher' },
    sbNoSkills: { name: 'SkillsBench No Skills', group: 'SkillsBench', unit: '%', better: 'higher' },
    sbRetCurQuerySpec: { name: 'SkillsBench Retrieved (w/ Curated) + Query-Specific', group: 'SkillsBench', unit: '%', better: 'higher' },
    sbRetCurQueryAgn: { name: 'SkillsBench Retrieved (w/ Curated) + Query-Agnostic', group: 'SkillsBench', unit: '%', better: 'higher' },
    sbRetNoCur: { name: 'SkillsBench Retrieved (w/o Curated)', group: 'SkillsBench', unit: '%', better: 'higher' },
    sbRetNoCurQuerySpec: { name: 'SkillsBench Retrieved (w/o Curated) + Query-Specific', group: 'SkillsBench', unit: '%', better: 'higher' },
    sbRetNoCurQueryAgn: { name: 'SkillsBench Retrieved (w/o Curated) + Query-Agnostic', group: 'SkillsBench', unit: '%', better: 'higher' },
    tb2NoSkills: { name: 'Terminal-Bench 2.0 No Skills', group: 'Terminal-Bench 2.0', unit: '%', better: 'higher' },
    tb2Ret: { name: 'Terminal-Bench 2.0 Retrieved', group: 'Terminal-Bench 2.0', unit: '%', better: 'higher' },
    tb2RetQuerySpec: { name: 'Terminal-Bench 2.0 Retrieved + Query-Specific', group: 'Terminal-Bench 2.0', unit: '%', better: 'higher' },
    tb2RetQueryAgn: { name: 'Terminal-Bench 2.0 Retrieved + Query-Agnostic', group: 'Terminal-Bench 2.0', unit: '%', better: 'higher' },
  },
  stats: {
    sbRetCurLoad: { name: 'SkillsBench Retrieved (w/ Curated) Load Rate', unit: '%', better: 'higher' },
    sbRetNoCurLoad: { name: 'SkillsBench Retrieved (w/o Curated) Load Rate', unit: '%', better: 'higher' },
    tb2RetLoad: { name: 'Terminal-Bench 2.0 Retrieved Load Rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Kimi K2.5': 'kimi-k2-5',
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2:/i.test(t.caption) && /skill refinement/i.test(t.caption));
    if (!tbl) throw new Error('Skill-Usage Table 2 not found');

    const perModel = MODEL_COLS.map(() => ({ score: undefined as number | undefined, metrics: {} as Record<string, number> }));

    let bench = '';
    let parent = '';
    for (const r of tbl.rows) {
      const label = (r[0] ?? '').trim();
      if (!label) continue;
      if (/^SkillsBench$/i.test(label)) { bench = 'sb'; parent = ''; continue; }
      if (/^Terminal-Bench 2\.0$/i.test(label)) { bench = 'tb2'; parent = ''; continue; }
      if (!bench) continue;

      let key: string | undefined;
      let loadKey: string | undefined;
      let isHeadline = false;

      if (bench === 'sb') {
        if (/^Curated skills$/i.test(label)) { key = 'sbCurated'; parent = ''; }
        else if (/^No skills$/i.test(label)) { key = 'sbNoSkills'; parent = ''; }
        else if (/^Retrieved \(w\/ curated\)$/i.test(label)) { isHeadline = true; loadKey = 'sbRetCurLoad'; parent = 'cur'; }
        else if (/^Retrieved \(w\/o curated\)$/i.test(label)) { key = 'sbRetNoCur'; loadKey = 'sbRetNoCurLoad'; parent = 'nocur'; }
        else if (/^\+\s*Query-specific$/i.test(label)) { key = parent === 'cur' ? 'sbRetCurQuerySpec' : 'sbRetNoCurQuerySpec'; }
        else if (/^\+\s*Query-agnostic$/i.test(label)) { key = parent === 'cur' ? 'sbRetCurQueryAgn' : 'sbRetNoCurQueryAgn'; }
      } else if (bench === 'tb2') {
        if (/^No skills$/i.test(label)) key = 'tb2NoSkills';
        else if (/^Retrieved$/i.test(label)) { key = 'tb2Ret'; loadKey = 'tb2RetLoad'; }
        else if (/^\+\s*Query-specific$/i.test(label)) key = 'tb2RetQuerySpec';
        else if (/^\+\s*Query-agnostic$/i.test(label)) key = 'tb2RetQueryAgn';
      }

      if (!key && !isHeadline) continue;
      for (let i = 0; i < MODEL_COLS.length; i++) {
        const passVal = firstNum(r[MODEL_COLS[i].passIdx]);
        const loadVal = firstNum(r[MODEL_COLS[i].loadIdx]);
        if (passVal !== undefined) {
          if (isHeadline) perModel[i].score = passVal;
          else if (key) perModel[i].metrics[key] = passVal;
        }
        if (loadKey && loadVal !== undefined) {
          perModel[i].metrics[loadKey] = loadVal;
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODEL_COLS.length; i++) {
      const score = perModel[i].score;
      if (score === undefined) continue;
      rows.push({
        model: MODEL_COLS[i].model,
        harness: MODEL_COLS[i].harness,
        score,
        metrics: perModel[i].metrics,
      });
    }
    return rows;
  },
};

export default board;
