import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.02262';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Claude-4.6-Sonnet': 'claude-sonnet-4-6',
  'GPT-5-mini': 'gpt-5-mini',
  'DeepSeek-V3.1': 'deepseek-v3-1',
  'Qwen3-32B': 'qwen3-32b',
};

interface LangScores {
  bf: number;
  tg: number;
  rr: number;
  sf: number;
}

export default {
  benchmark: 'omnicode',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from OmniCode (arXiv:2602.02262v3, Tables 2 and 3), licensed under CC BY-SA 4.0.',
  harnesses: 'system',
  parts: {
    python: { name: 'Python Avg', group: 'Language', unit: '%', better: 'higher' },
    cpp: { name: 'C++ Avg', group: 'Language', unit: '%', better: 'higher' },
    java: { name: 'Java Avg', group: 'Language', unit: '%', better: 'higher' },
    bug_fixing: { name: 'Bug-Fixing Avg', group: 'Task', unit: '%', better: 'higher' },
    test_generation: { name: 'Test-Generation Avg', group: 'Task', unit: '%', better: 'higher' },
    review_response: { name: 'Review-Response Avg', group: 'Task', unit: '%', better: 'higher' },
    style_fixing: { name: 'Style-Fixing Avg', group: 'Task', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean resolution rate (%) across three languages (Python, C++, Java) and four software engineering tasks (Bug-Fixing, Test-Generation, Review-Response, Style-Fixing) on OmniCode from Tables 2 and 3 of arXiv:2602.02262v3. Higher is better. Undated Gemini-2.5-Flash remains unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (t) =>
        /Table 2:\s*SWE-Agent Performance on OmniCode/i.test(t.caption) &&
        t.rows.some((r) => /Claude-4\.6-Sonnet/i.test(r.join(' '))),
    );
    const t3 = tables.find(
      (t) =>
        /Table 3:\s*SWE-Agent vs Aider/i.test(t.caption) &&
        t.rows.some((r) => /Aider/i.test(r.join(' '))),
    );
    if (!t2 || !t3) throw new Error('omnicode: Tables 2 or 3 not found');

    const byKey = new Map<string, { model: string; harness: string; langs: Record<string, LangScores> }>();

    const addLang = (model: string, harness: string, lang: string, s: LangScores) => {
      const k = `${model}\u0000${harness}`;
      let rec = byKey.get(k);
      if (!rec) {
        rec = { model, harness, langs: {} };
        byKey.set(k, rec);
      }
      rec.langs[lang] = s;
    };

    for (const r of t2.rows) {
      const lang = (r[0] ?? '').trim();
      const rawModel = (r[1] ?? '').trim();
      if (!/^(Python|C\+\+|Java)$/i.test(lang) || !rawModel) continue;
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const model = ALIASES[rawModel] ? rawModel : guardSnapshot(rawModel);
      addLang(model, 'SWE-agent', lang, { bf: nums[0], tg: nums[1], rr: nums[2], sf: nums[3] });
    }

    for (const r of t3.rows) {
      const lang = (r[0] ?? '').trim();
      const agent = (r[1] ?? '').trim();
      if (!/^(Python|C\+\+|Java)$/i.test(lang) || !/^Aider$/i.test(agent)) continue;
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      addLang(guardSnapshot('Gemini-2.5-Flash'), 'Aider', lang, {
        bf: nums[0],
        tg: nums[1],
        rr: nums[2],
        sf: nums[3],
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const { model, harness, langs } of byKey.values()) {
      const py = langs.Python;
      const cpp = langs['C++'];
      const java = langs.Java;
      if (!py || !cpp || !java) continue;
      const pyAvg = round((py.bf + py.tg + py.rr + py.sf) / 4, 2);
      const cppAvg = round((cpp.bf + cpp.tg + cpp.rr + cpp.sf) / 4, 2);
      const javaAvg = round((java.bf + java.tg + java.rr + java.sf) / 4, 2);
      const bfAvg = round((py.bf + cpp.bf + java.bf) / 3, 2);
      const tgAvg = round((py.tg + cpp.tg + java.tg) / 3, 2);
      const rrAvg = round((py.rr + cpp.rr + java.rr) / 3, 2);
      const sfAvg = round((py.sf + cpp.sf + java.sf) / 3, 2);
      const overall = round((pyAvg + cppAvg + javaAvg) / 3, 2);
      rows.push({
        model,
        harness,
        score: overall,
        metrics: {
          python: pyAvg,
          cpp: cppAvg,
          java: javaAvg,
          bug_fixing: bfAvg,
          test_generation: tgAvg,
          review_response: rrAvg,
          style_fixing: sfAvg,
        },
      });
    }

    if (rows.length !== 6) {
      throw new Error(`omnicode: expected 6 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
