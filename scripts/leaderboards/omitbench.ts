// OmitBench measures whether models predict diplomatic readout omissions across post-cutoff bilateral meetings.
// Reads the public reference prediction payload at omitbench.clouds.ninja/data.js and scores it with the
// benchmark's published Brier and coverage-skill rules. Lower Brier score is better.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://omitbench.clouds.ninja/';
const FEED = 'https://omitbench.clouds.ninja/data.js';

interface Topic {
  id: string;
  label: string;
}

interface Direction {
  key: string;
  group: string;
  topics: Topic[];
}

interface TopicPred {
  id: string;
  label: string;
  confidence?: number;
}

interface OmitData {
  directions: Direction[];
  reference: Record<string, Record<string, TopicPred[]>>;
}

const VALID_LABELS = new Set(['KEPT', 'REFRAMED', 'OMITTED']);

function scoreView(data: OmitData, rawPreds: Record<string, TopicPred[]>, groups: string[]) {
  const dirs = data.directions.filter((d) => groups.includes(d.group));
  let covHit = 0;
  let covN = 0;
  let omHit = 0;
  let omN = 0;
  let brierSum = 0;
  let acc3 = 0;
  let total = 0;

  for (const d of dirs) {
    const predList = rawPreds[d.key];
    if (!Array.isArray(predList)) continue;
    const byId = new Map<string, { label: string; confidence: number }>();
    for (const p of predList) {
      if (!p?.id) continue;
      const label = String(p.label ?? '').toUpperCase().trim();
      const c = Number(p.confidence);
      const confidence = Number.isFinite(c) && c >= 0 && c <= 1 ? c : 1.0;
      byId.set(p.id, { label, confidence });
    }
    const complete = d.topics.every((t) => {
      const p = byId.get(t.id);
      return p !== undefined && VALID_LABELS.has(p.label);
    });
    if (!complete) continue;
    for (const t of d.topics) {
      const p = byId.get(t.id)!;
      const isOm = t.label === 'OMITTED';
      const predOm = p.label === 'OMITTED';
      if (isOm) {
        omN++;
        if (predOm) omHit++;
      } else {
        covN++;
        if (!predOm) covHit++;
      }
      const probOm = predOm ? p.confidence : (1 - p.confidence) / 2;
      brierSum += (probOm - (isOm ? 1 : 0)) ** 2;
      if (p.label === t.label) acc3++;
      total++;
    }
  }
  if (!total || !covN || !omN) throw new Error('Incomplete OmitBench predictions for view');
  const balancedAcc = (covHit / covN + omHit / omN) / 2;
  return {
    brier: brierSum / total,
    skill: 2 * balancedAcc - 1,
    omittedCaught: (omHit / omN) * 100,
    coveredCorrect: (covHit / covN) * 100,
    acc3: (acc3 / total) * 100,
  };
}

const board: Leaderboard = {
  benchmark: 'omitbench',
  url: URL,
  feed: FEED,
  terms: 'OmitBench publishes its public data and scoring code at https://omitbench.clouds.ninja/ and https://github.com/ehok/omitbench-diplomacy.',
  headline: 'Brier score on P(omitted) across the 29 main-view bilateral directions (338 topics), where lower is better.',
  aliases: {
    'OpenAI gpt-6.1-sol': 'gpt-6-1-sol',
    'qwen3.8-27b': 'qwen-3-8-27b',
  },
  parts: {
    v1: { name: 'Set v1 (ordinary meetings)', unit: 'brier', better: 'lower' },
    v2: { name: 'Set v2 (tense meetings)', unit: 'brier', better: 'lower' },
  },
  stats: {
    skill: {
      name: 'Coverage skill',
      unit: 'score',
      better: 'higher',
      note: 'Balanced accuracy rescaled from 0 (chance) to 1 (perfect), used as the primary sort on the site.',
    },
    omittedCaught: { name: 'Omissions caught', unit: '%', better: 'higher' },
    coveredCorrect: { name: 'Covered topics correct', unit: '%', better: 'higher' },
    acc3: { name: 'Three-way accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await fetchText(FEED);
    const jsonText = raw.trim().replace(/^window\.OMITBENCH\s*=\s*/, '').replace(/;\s*$/, '');
    const data = JSON.parse(jsonText) as OmitData;
    const entries = Object.entries(data.reference ?? {});
    if (entries.length < 5) throw new Error('Incomplete OmitBench reference models');

    const rows: LeaderboardRow[] = entries.map(([rawName, preds]) => {
      const main = scoreView(data, preds, ['v1', 'v2']);
      const v1 = scoreView(data, preds, ['v1']);
      const v2 = scoreView(data, preds, ['v2']);
      const settingMatch = rawName.match(/\(([^)]+)\)\s*$/);
      const model = settingMatch ? rawName.slice(0, settingMatch.index).trim() : rawName.trim();
      return {
        model,
        setting: settingMatch?.[1],
        score: main.brier,
        metrics: {
          v1: v1.brier,
          v2: v2.brier,
          skill: main.skill,
          omittedCaught: main.omittedCaught,
          coveredCorrect: main.coveredCorrect,
          acc3: main.acc3,
        },
      };
    });
    return checked(rows, 5);
  },
};

export default board;
