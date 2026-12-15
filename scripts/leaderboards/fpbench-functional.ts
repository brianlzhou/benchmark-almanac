// FPBench evaluates functional programming code generation over 721 tasks in Haskell, OCaml, and Scala paired with
// a Java baseline. Table 1 reports Pass, Fail, Compile Error, and Timeout rates across 7 LLMs; Table 2 reports the
// proportion of clean code among functionally correct solutions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.710.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^GPT-3\.5(?:-turbo)?$/i.test(s)) return guardSnapshot('GPT-3.5-Turbo');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'fpbench-functional',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.710/',
  feed: FEED,
  terms: 'Tables 1 and 2 from the FPBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 1 reports pass rates separately by language, so the headline is the unweighted mean across the three functional languages (Haskell, OCaml, and Scala), with the Java baseline in stats.',
  parts: {
    haskell: { name: 'Haskell', unit: '%' },
    ocaml: { name: 'OCaml', unit: '%' },
    scala: { name: 'Scala', unit: '%' },
  },
  stats: {
    javaPass: {
      name: 'Java pass rate (baseline)',
      unit: '%',
      better: 'higher',
    },
    cleanHaskell: {
      name: 'Clean code rate (Haskell)',
      unit: '%',
      better: 'higher',
      note: 'Share of functionally correct Haskell solutions passing all static-analysis checks (Table 2).',
    },
    cleanOcaml: {
      name: 'Clean code rate (OCaml)',
      unit: '%',
      better: 'higher',
    },
    cleanScala: {
      name: 'Clean code rate (Scala)',
      unit: '%',
      better: 'higher',
    },
    cleanJava: {
      name: 'Clean code rate (Java)',
      unit: '%',
      better: 'higher',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec1 = sliceBetween(
      text,
      /Model\s+Metric\s+Haskell\s+OCaml\s+Scala\s+Java/,
      /Table 1:\s*Effectiveness of studied LLMs/,
      6000,
    );
    const sec2 = sliceBetween(
      text,
      /Haskell\s+OCaml\s+Scala\s+Java/,
      /Table 2:\s*Proportion of clean code/,
      4000,
    );

    const cleanByModel = new Map<string, Record<string, number>>();
    for (const rawLine of sec2.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+)%\s+(\d+)%\s+(\d+)%\s+(\d+)%\s*$/);
      if (!m) continue;
      cleanByModel.set(mapModel(m[1]), {
        cleanHaskell: Number(m[2]),
        cleanOcaml: Number(m[3]),
        cleanScala: Number(m[4]),
        cleanJava: Number(m[5]),
      });
    }

    const lines1 = sec1.split(/\r?\n/).map((l) => l.slice(58));
    const passMatches: number[][] = [];
    const blockNames: string[] = [];
    for (let i = 0; i < lines1.length; i++) {
      const pm = lines1[i].match(/\bPass\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%/);
      if (!pm) continue;
      passMatches.push(pm.slice(1).map(Number));
      // Collect model name text in the left column of the 4-line metric block (Pass, Fail, CE, Timeout).
      const parts: string[] = [];
      for (let j = i; j < Math.min(lines1.length, i + 4); j++) {
        const kw = lines1[j].search(/\b(?:Pass|Fail|CE|Timeout)\b/);
        const prefix = (kw >= 0 ? lines1[j].slice(0, kw) : lines1[j]).trim();
        if (prefix) parts.push(prefix);
      }
      blockNames.push(parts.join(' ').replace(/-\s+/g, '-'));
    }

    if (passMatches.length !== 7) {
      throw new Error(`fpbench-functional: expected 7 Pass rows in Table 1, got ${passMatches.length}`);
    }

    const rows: LeaderboardRow[] = passMatches.map((vals, idx) => {
      const model = mapModel(blockNames[idx]);
      const [haskell, ocaml, scala, javaPass] = vals;
      return {
        model,
        score: round((haskell + ocaml + scala) / 3, 2),
        metrics: {
          haskell,
          ocaml,
          scala,
          javaPass,
          ...(cleanByModel.get(model) ?? {}),
        },
      };
    });
    return rows;
  },
};

export default board;
